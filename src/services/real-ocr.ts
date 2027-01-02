import type { MedicalRecord } from '@/data/canonical-dataset';
import type { Language } from '@/i18n/translations';
import { parseVeterinaryOcrText, type ParsedOcrDocument } from '@/domain/ocr-parser';

export type OcrScanSource = 'camera' | 'gallery' | 'pdf' | 'offline';

export type OcrScanStatus =
  | 'extracted'
  | 'no_text_found'
  | 'pdf_attached'
  | 'unsupported_runtime'
  | 'error';

export interface OcrScanResult {
  status: OcrScanStatus;
  source: OcrScanSource;
  hintMode: MedicalRecord['type'];
  imageUri?: string;
  documentUri?: string;
  documentName?: string;
  rawText: string;
  rawLines: string[];
  parsed?: ParsedOcrDocument;
  errorMessage?: string;
  scannedAt: number;
}

export interface OfflineQueuedScan {
  uri: string;
  mode: MedicalRecord['type'];
  petId: string;
  capturedAt: number;
}

export interface NativeTextExtractorAdapter {
  isSupported: boolean;
  extractTextFromImage: (uri: string) => Promise<string[]>;
}

export interface RunOcrOptions {
  source?: OcrScanSource;
  documentName?: string;
  platformOS?: string;
  extractor?: NativeTextExtractorAdapter | null;
}

const MAX_OFFLINE_QUEUE_ITEMS = 25;

// In-memory session handoff & offline queue so image URIs and full OCR text
// never bloat router URL params or leak into browser/navigation history.
let pendingOcrScan: OcrScanResult | null = null;
const offlineOcrQueue: OfflineQueuedScan[] = [];

function detectRuntimePlatformOS(): string {
  if (typeof process !== 'undefined' && process.env?.EXPO_OS) {
    return process.env.EXPO_OS;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const rn = require('react-native') as { Platform?: { OS?: string } };
    if (rn?.Platform?.OS) return rn.Platform.OS;
  } catch {
    // Running inside Node/Vitest without react-native runtime
  }
  return 'web';
}

function loadNativeTextExtractor(): NativeTextExtractorAdapter | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-text-extractor') as Partial<NativeTextExtractorAdapter>;
    if (typeof mod?.extractTextFromImage === 'function') {
      return {
        isSupported: Boolean(mod.isSupported),
        extractTextFromImage: mod.extractTextFromImage,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function isAllowedLocalImageUri(uri: string, platformOS: string): boolean {
  const trimmed = uri.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (
    trimmed.startsWith('file://') ||
    trimmed.startsWith('content://') ||
    trimmed.startsWith('ph://') ||
    trimmed.startsWith('assets-library://') ||
    trimmed.startsWith('/')
  ) {
    return true;
  }
  if (
    platformOS === 'web' &&
    (trimmed.startsWith('blob:') || trimmed.startsWith('data:image/'))
  ) {
    return true;
  }
  return false;
}

/**
 * Fixes `expo-text-extractor@2.0.0` Android Kotlin URI bug:
 * `ExpoTextExtractorModule.kt` checks `uriString.startsWith("content://")`
 * and otherwise passes `uriString` directly to `java.io.File(uriString)`.
 * Passing a `file://` prefix or percent-encoded path causes `File not found`.
 */
export function normalizeAndroidOcrUri(
  uri: string,
  platformOS: string = detectRuntimePlatformOS(),
): string {
  const trimmed = typeof uri === 'string' ? uri.trim() : '';
  if (!trimmed) return '';

  if (platformOS === 'android') {
    if (trimmed.startsWith('content://')) {
      return trimmed;
    }
    if (trimmed.startsWith('file://')) {
      const withoutScheme = trimmed.replace(/^file:\/\//, '');
      try {
        return decodeURIComponent(withoutScheme);
      } catch {
        return withoutScheme;
      }
    }
  }

  return trimmed;
}

export async function runOnDeviceOcr(
  imageUri: string,
  mode: MedicalRecord['type'],
  lang: Language,
  options: RunOcrOptions = {},
): Promise<OcrScanResult> {
  const source: OcrScanSource = options.source ?? 'camera';
  const platformOS = options.platformOS ?? detectRuntimePlatformOS();
  const safeUri = typeof imageUri === 'string' ? imageUri.trim() : '';
  const scannedAt = Date.now();

  if (!isAllowedLocalImageUri(safeUri, platformOS)) {
    return {
      status: 'error',
      source,
      hintMode: mode,
      rawText: '',
      rawLines: [],
      errorMessage:
        lang === 'ar'
          ? 'مسار الصورة غير صالح للقراءة الفورية. التقط صورة جديدة أو اختر صورة من المعرض.'
          : 'Selected image path is not readable on this device. Capture a new photo or choose one from your gallery.',
      scannedAt,
    };
  }

  if (platformOS === 'web') {
    return {
      status: 'unsupported_runtime',
      source,
      hintMode: mode,
      imageUri: safeUri,
      documentName: options.documentName,
      rawText: '',
      rawLines: [],
      scannedAt,
    };
  }

  const extractor =
    options.extractor !== undefined ? options.extractor : loadNativeTextExtractor();

  if (!extractor || !extractor.isSupported) {
    return {
      status: 'unsupported_runtime',
      source,
      hintMode: mode,
      imageUri: safeUri,
      documentName: options.documentName,
      rawText: '',
      rawLines: [],
      scannedAt,
    };
  }

  try {
    const normalizedUri = normalizeAndroidOcrUri(safeUri, platformOS);
    const extracted = await extractor.extractTextFromImage(normalizedUri);
    const rawLines = Array.isArray(extracted)
      ? extracted.filter((line): line is string => typeof line === 'string')
      : [];

    const parsed = parseVeterinaryOcrText(rawLines, mode, lang);

    if (!parsed.rawText || parsed.recognizedTokenCount === 0) {
      return {
        status: 'no_text_found',
        source,
        hintMode: mode,
        imageUri: safeUri,
        documentName: options.documentName,
        rawText: '',
        rawLines,
        parsed,
        scannedAt,
      };
    }

    return {
      status: 'extracted',
      source,
      hintMode: mode,
      imageUri: safeUri,
      documentName: options.documentName,
      rawText: parsed.rawText,
      rawLines,
      parsed,
      scannedAt,
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err ?? '');
    const isModelDownloading = /waiting for|download|module/i.test(rawMsg);
    return {
      status: 'error',
      source,
      hintMode: mode,
      imageUri: safeUri,
      documentName: options.documentName,
      rawText: '',
      rawLines: [],
      errorMessage: isModelDownloading
        ? lang === 'ar'
          ? 'جاري تجهيز وحدة قراءة النصوص (ML Kit) لأول مرة على الجهاز. أبقِ الإنترنت متصلاً لحظة ثم أعد المحاولة.'
          : 'Google ML Kit is downloading the on-device OCR model for the first scan. Keep Wi-Fi connected for a moment and retry.'
        : lang === 'ar'
          ? 'تعذرت قراءة النص من هذه الصورة الآن. جرّب التصوير بإضاءة أوضح (يدعم المسح التلقائي النصوص الإنجليزية والأرقام، ويمكنك التعديل بالعربية بالأسفل).'
          : 'Could not read text from this image right now. Try capturing in brighter light or fill the fields manually.',
      scannedAt,
    };
  }
}

export function setPendingOcrScan(scan: OcrScanResult): void {
  pendingOcrScan = scan;
}

export function peekPendingOcrScan(): OcrScanResult | null {
  return pendingOcrScan;
}

export function clearPendingOcrScan(expectedScannedAt?: number): void {
  if (
    expectedScannedAt !== undefined &&
    pendingOcrScan &&
    pendingOcrScan.scannedAt !== expectedScannedAt
  ) {
    return;
  }
  pendingOcrScan = null;
}

export function consumePendingOcrScan(): OcrScanResult | null {
  const current = pendingOcrScan;
  pendingOcrScan = null;
  return current;
}

export function enqueueOfflineOcrPhoto(item: OfflineQueuedScan): number {
  if (offlineOcrQueue.length >= MAX_OFFLINE_QUEUE_ITEMS) {
    offlineOcrQueue.shift();
  }
  offlineOcrQueue.push(item);
  return offlineOcrQueue.length;
}

export function getOfflineOcrQueue(): readonly OfflineQueuedScan[] {
  return offlineOcrQueue;
}

export function shiftOfflineOcrPhoto(): OfflineQueuedScan | null {
  return offlineOcrQueue.shift() ?? null;
}

export function clearOfflineOcrQueue(): void {
  offlineOcrQueue.length = 0;
}

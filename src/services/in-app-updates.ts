import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Updates from 'expo-updates';
import type { Language } from '@/i18n/translations';
import appConfig from '../../app.json';

export type InAppUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'ready'
  | 'up_to_date'
  | 'error';

export type UpdateErrorCode =
  | 'unsupported'
  | 'no_new_package'
  | 'download_failed';

export interface LocalizedUpdateNotification {
  title: string;
  body: string;
  ctaLabel: string;
}

export interface NativeUpgradeInfo {
  version: string;
  tag: string;
  releaseUrl: string;
  requiresNativeInstall: true;
}

export interface OtaCodeSigningStatus {
  otaEnabled: boolean;
  codeSigningConfigured: boolean;
  autoRollbackEnabled: boolean;
  fallbackToCacheTimeout: number | null;
  runtimeVersion: string | null;
  updateUrlConfigured: boolean;
  isEmergencyLaunch: boolean;
}

const UPDATE_CHANNEL_ID = 'vetly-updates';
const STRICT_SEMVER_TAG_RE = /^v?(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
export const NATIVE_RELEASES_API_URL =
  'https://api.github.com/repos/Eli-Mira/Vetly/releases/latest';
export const CANONICAL_RELEASES_TAG_PREFIX =
  'https://github.com/Eli-Mira/Vetly/releases/tag/';

let foregroundHandlerConfigured = false;

export function getLocalizedUpdateNotification(
  lang: Language,
): LocalizedUpdateNotification {
  if (lang === 'ar') {
    return {
      title: 'تحديث جديد متاح لـ VETLY',
      body: 'اضغط لتثبيت أحدث التحسينات مباشرة داخل التطبيق بدون تحميل ملف جديد.',
      ctaLabel: 'تحديث الآن',
    };
  }
  return {
    title: 'New VETLY Update Ready',
    body: 'Tap to install the latest improvements directly inside VETLY—no external download needed.',
    ctaLabel: 'Update Now',
  };
}

export function getLocalizedUpdateError(
  code: UpdateErrorCode,
  lang: Language,
): string {
  if (lang === 'ar') {
    switch (code) {
      case 'unsupported':
        return 'التحديثات داخل التطبيق متاحة فقط على نسخة VETLY المثبتة. ثبّت الإصدار الرسمي لنظام أندرويد لتصلك التحديثات مباشرة.';
      case 'no_new_package':
        return 'لا توجد حزمة تحديث أحدث جاهزة للتثبيت الآن. أنت تستخدم أحدث إصدار بالفعل — يمكنك إعادة التحقق لاحقاً من الإعدادات.';
      case 'download_failed':
      default:
        return 'تعذر تحميل التحديث الآن. تحقق من اتصالك بالإنترنت واضغط تحديث الآن للمحاولة مرة أخرى.';
    }
  }

  switch (code) {
    case 'unsupported':
      return 'In-app updates only work on installed VETLY builds. Install the official VETLY Android build to receive updates directly.';
    case 'no_new_package':
      return 'No newer update package is ready right now. You are on the latest build—check again later from Settings.';
    case 'download_failed':
    default:
      return 'Could not download the update right now. Check your internet connection and tap Update Now to try again.';
  }
}

export function getLocalizedNativeUpgradeCopy(
  info: NativeUpgradeInfo,
  lang: Language,
): {
  title: string;
  body: string;
  integrityNote: string;
  ctaLabel: string;
} {
  if (lang === 'ar') {
    return {
      title: `يتطلب إصدار VETLY v${info.version} تثبيتاً جديداً`,
      body: 'يتضمن هذا التحديث ترقيات في الإضافات الأساسية للتطبيق لا يمكن تطبيقها عبر التحديث التلقائي داخل التطبيق.',
      integrityNote:
        'قم بالتنزيل فقط من صفحة الإصدارات الرسمية لـ VETLY وتحقق من توقيع التطبيق قبل التثبيت.',
      ctaLabel: 'فتح صفحة الإصدار الرسمي',
    };
  }
  return {
    title: `VETLY v${info.version} Needs an App Upgrade`,
    body: 'This release updates native plugins, so an in-app patch cannot apply it automatically.',
    integrityNote:
      'Download only from the official VETLY releases page and confirm the app signature before installing.',
    ctaLabel: 'Open Official Release',
  };
}

export function parseNativeUpgradeRelease(
  data: { tag_name?: unknown } | null,
  currentRuntimeVersion: string,
): NativeUpgradeInfo | null {
  if (!data || typeof data.tag_name !== 'string') return null;
  if (typeof currentRuntimeVersion !== 'string') return null;

  const rawTag = data.tag_name.trim();
  const remoteMatch = STRICT_SEMVER_TAG_RE.exec(rawTag);
  const currentMatch = STRICT_SEMVER_TAG_RE.exec(currentRuntimeVersion.trim());
  if (!remoteMatch || !currentMatch) return null;

  const remoteMajor = Number(remoteMatch[1]);
  const remoteMinor = Number(remoteMatch[2]);
  const remotePatch = Number(remoteMatch[3]);
  const currentMajor = Number(currentMatch[1]);
  const currentMinor = Number(currentMatch[2]);

  const requiresNativeBump =
    remoteMajor > currentMajor ||
    (remoteMajor === currentMajor && remoteMinor > currentMinor);

  if (!requiresNativeBump) return null;

  return {
    version: `${remoteMajor}.${remoteMinor}.${remotePatch}`,
    tag: rawTag,
    releaseUrl: `${CANONICAL_RELEASES_TAG_PREFIX}${encodeURIComponent(rawTag)}`,
    requiresNativeInstall: true,
  };
}

export async function checkNativeUpgradeFallback(
  currentRuntimeVersion: string,
  timeoutMs = 4000,
): Promise<NativeUpgradeInfo | null> {
  const safeTimeoutMs =
    Number.isFinite(timeoutMs) && timeoutMs > 0 && timeoutMs <= 15_000
      ? timeoutMs
      : 4000;
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, safeTimeoutMs);

  try {
    const response = await fetch(NATIVE_RELEASES_API_URL, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { tag_name?: unknown } | null;
    return parseNativeUpgradeRelease(payload, currentRuntimeVersion);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function getOtaCodeSigningStatus(): OtaCodeSigningStatus {
  const expoCfg = (appConfig as {
    expo?: {
      runtimeVersion?: unknown;
      updates?: {
        enabled?: unknown;
        url?: unknown;
        fallbackToCacheTimeout?: unknown;
        codeSigningCertificate?: unknown;
        codeSigningMetadata?: unknown;
      };
    };
  })?.expo;
  const updatesCfg = expoCfg?.updates;
  const fallbackToCacheTimeout =
    typeof updatesCfg?.fallbackToCacheTimeout === 'number'
      ? updatesCfg.fallbackToCacheTimeout
      : null;
  const runtimeFromUpdates =
    typeof Updates.runtimeVersion === 'string' && Updates.runtimeVersion.length > 0
      ? Updates.runtimeVersion
      : null;
  const runtimeFromConfig =
    typeof expoCfg?.runtimeVersion === 'string' && expoCfg.runtimeVersion.length > 0
      ? expoCfg.runtimeVersion
      : null;

  return {
    otaEnabled: Boolean(updatesCfg?.enabled),
    codeSigningConfigured: Boolean(
      typeof updatesCfg?.codeSigningCertificate === 'string' &&
        updatesCfg.codeSigningCertificate.length > 0 &&
        updatesCfg?.codeSigningMetadata,
    ),
    autoRollbackEnabled: fallbackToCacheTimeout === 0,
    fallbackToCacheTimeout,
    runtimeVersion: runtimeFromUpdates ?? runtimeFromConfig,
    updateUrlConfigured:
      typeof updatesCfg?.url === 'string' && updatesCfg.url.startsWith('https://'),
    isEmergencyLaunch: Boolean(Updates.isEmergencyLaunch),
  };
}

export function isNativeOtaSupported(): boolean {
  const isDev = typeof __DEV__ !== 'undefined' && __DEV__;
  return Platform.OS !== 'web' && !isDev && Boolean(Updates.isEnabled);
}

export async function checkForInAppUpdate(): Promise<{
  isAvailable: boolean;
  supported: boolean;
  error?: boolean;
}> {
  if (!isNativeOtaSupported()) {
    return { isAvailable: false, supported: false };
  }
  try {
    const result = await Updates.checkForUpdateAsync();
    return { isAvailable: Boolean(result?.isAvailable), supported: true };
  } catch {
    return { isAvailable: false, supported: true, error: true };
  }
}

export async function downloadAndApplyInAppUpdate(
  lang: Language = 'en',
): Promise<{
  applied: boolean;
  error?: string;
  errorCode?: UpdateErrorCode;
}> {
  if (!isNativeOtaSupported()) {
    return {
      applied: false,
      errorCode: 'unsupported',
      error: getLocalizedUpdateError('unsupported', lang),
    };
  }
  try {
    const result = await Updates.fetchUpdateAsync();
    if (!result?.isNew) {
      return {
        applied: false,
        errorCode: 'no_new_package',
        error: getLocalizedUpdateError('no_new_package', lang),
      };
    }
    await Updates.reloadAsync();
    return { applied: true };
  } catch {
    return {
      applied: false,
      errorCode: 'download_failed',
      error: getLocalizedUpdateError('download_failed', lang),
    };
  }
}

export async function scheduleLocalizedUpdateNotification(
  lang: Language,
): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    if (!foregroundHandlerConfigured) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      foregroundHandlerConfigured = true;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(UPDATE_CHANNEL_ID, {
        name: lang === 'ar' ? 'تحديثات VETLY' : 'VETLY Updates',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    const current = await Notifications.getPermissionsAsync();
    let granted =
      current.granted ||
      current.status === 'granted' ||
      current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

    if (!granted && current.canAskAgain !== false) {
      const requested = await Notifications.requestPermissionsAsync();
      granted =
        requested.granted ||
        requested.status === 'granted' ||
        requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
    }

    if (!granted) return false;

    const { title, body } = getLocalizedUpdateNotification(lang);
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { route: '/account/settings', kind: 'in_app_update' },
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}

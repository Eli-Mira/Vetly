import { describe, expect, it } from 'vitest';
import { parseVeterinaryOcrText } from '../src/domain/ocr-parser';
import {
  clearOfflineOcrQueue,
  clearPendingOcrScan,
  enqueueOfflineOcrPhoto,
  getOfflineOcrQueue,
  normalizeAndroidOcrUri,
  peekPendingOcrScan,
  runOnDeviceOcr,
  setPendingOcrScan,
  shiftOfflineOcrPhoto,
} from '../src/services/real-ocr';

describe('parseVeterinaryOcrText', () => {
  it('parses a real English veterinary handwritten prescription with dosage, doctor, clinic, and dates', () => {
    const rawLines = [
      'Sheikh Zayed Vet Specialists',
      'Dr. Omar Abdelrahman',
      'Date: 20/12/2026',
      'Rx No: RX-EG-3318',
      'Rx: Amoxicillin-Clavulanate 250mg Tabs',
      'Sig: 1/2 tablet twice daily for 7 days',
      'Give with meals. Revisit if symptoms persist.',
      'Follow-up: 27/12/2026',
    ];

    const parsed = parseVeterinaryOcrText(rawLines, 'Vaccine Sticker', 'en');

    expect(parsed.detectedType).toBe('Handwritten Rx');
    expect(parsed.title).toContain('Amoxicillin-Clavulanate 250mg');
    expect(parsed.dosage).toContain('1/2 tablet twice daily for 7 days');
    expect(parsed.batchNumber).toBe('RX-EG-3318');
    expect(parsed.vetName).toBe('Dr. Omar Abdelrahman');
    expect(parsed.clinicName).toBe('Sheikh Zayed Vet Specialists');
    expect(parsed.dateAdministered).toBe('2026-12-20');
    expect(parsed.nextDueDate).toBe('2026-12-27');
    expect(parsed.notes).toContain('Give with meals');
    expect(parsed.confidenceScore).toBeGreaterThanOrEqual(80);
    expect(parsed.confidence).toMatch(/^\d+%$/);
    expect(parsed.lowLegibility).toBe(false);
  });

  it('parses a vaccine sticker delivered as multi-line Android ML Kit text blocks', () => {
    const mlKitBlocks = [
      'PetCare Veterinary Clinic\nDr. Ahmed Hassan',
      'Nobivac DHPPi + L4\nBatch: NB-88412\nDose: 1.0 ml SC',
      'Administered: 2026-12-10\nNext Due: 2027-12-10',
    ];

    const parsed = parseVeterinaryOcrText(mlKitBlocks, 'Handwritten Rx', 'en');

    expect(parsed.detectedType).toBe('Vaccine Sticker');
    expect(parsed.title).toContain('Nobivac DHPPi + L4');
    expect(parsed.batchNumber).toBe('NB-88412');
    expect(parsed.dosage).toContain('1.0 ml SC');
    expect(parsed.vetName).toBe('Dr. Ahmed Hassan');
    expect(parsed.clinicName).toBe('PetCare Veterinary Clinic');
    expect(parsed.dateAdministered).toBe('2026-12-10');
    expect(parsed.nextDueDate).toBe('2027-12-10');
    expect(parsed.lowLegibility).toBe(false);
  });

  it('parses a veterinary lab report with key analytes and named month dates', () => {
    const rawLines = [
      'Cairo Vet Diagnostics — Maadi',
      'Dr. Mariam El-Sayed',
      'Complete Blood Count (CBC) & Chemistry',
      'Lab Ref: LAB-GZ-4092',
      'WBC: 9.2 K/uL',
      'HGB: 15.1 g/dL',
      'ALT: 42 U/L',
      'Date: Dec 18, 2026',
      'Next Due: Jun 18, 2027',
    ];

    const parsed = parseVeterinaryOcrText(rawLines, 'Vaccine Sticker', 'en');

    expect(parsed.detectedType).toBe('Lab Report');
    expect(parsed.title).toContain('Complete Blood Count');
    expect(parsed.batchNumber).toBe('LAB-GZ-4092');
    expect(parsed.dosage).toContain('WBC 9.2');
    expect(parsed.dosage).toContain('HGB 15.1');
    expect(parsed.vetName).toBe('Dr. Mariam El-Sayed');
    expect(parsed.clinicName).toBe('Cairo Vet Diagnostics — Maadi');
    expect(parsed.dateAdministered).toBe('2026-12-18');
    expect(parsed.nextDueDate).toBe('2027-06-18');
    expect(parsed.lowLegibility).toBe(false);
  });

  it('parses an Egyptian clinic receipt in EGP cleanly', () => {
    const rawLines = [
      'Zamalek Animal Care Clinic',
      'Dr. Karim Mansour',
      'Invoice: INV-2026-7184',
      'Annual Wellness Exam & Deworming',
      'Consultation 350 EGP + Dewormer 300 EGP',
      'Total Paid: 650 EGP',
      'Date: 19-12-2026',
    ];

    const parsed = parseVeterinaryOcrText(rawLines, 'Vaccine Sticker', 'en');

    expect(parsed.detectedType).toBe('Clinic Receipt');
    expect(parsed.title).toContain('Annual Wellness Exam');
    expect(parsed.batchNumber).toBe('INV-2026-7184');
    expect(parsed.dosage).toBe('650 EGP');
    expect(parsed.vetName).toBe('Dr. Karim Mansour');
    expect(parsed.clinicName).toBe('Zamalek Animal Care Clinic');
    expect(parsed.dateAdministered).toBe('2026-12-19');
    expect(parsed.lowLegibility).toBe(false);
  });

  it('parses mixed Arabic and English clinic text with Arabic-Indic numerals', () => {
    const rawLines = [
      'عيادة بيت كير البيطرية',
      'د. أحمد حسن',
      'روشتة: أموكسيسيلين 250 ملجم',
      'نصف قرص مرتين يومياً لمدة 7 أيام',
      'تاريخ: ٢٠٢٦/١٢/٢٠',
      'الموعد القادم: ٢٠٢٦/١٢/٢٧',
    ];

    const parsed = parseVeterinaryOcrText(rawLines, 'Handwritten Rx', 'ar');

    expect(parsed.detectedType).toBe('Handwritten Rx');
    expect(parsed.clinicName).toBe('عيادة بيت كير البيطرية');
    expect(parsed.vetName).toBe('د. أحمد حسن');
    expect(parsed.title).toContain('أموكسيسيلين 250 ملجم');
    expect(parsed.dosage).toContain('نصف قرص مرتين يومياً');
    expect(parsed.dateAdministered).toBe('2026-12-20');
    expect(parsed.nextDueDate).toBe('2026-12-27');
    expect(parsed.lowLegibility).toBe(false);
  });

  it('flags empty or noisy gibberish input honestly as low legibility', () => {
    const empty = parseVeterinaryOcrText([], 'Vaccine Sticker', 'en');
    expect(empty.confidence).toBe('0%');
    expect(empty.confidenceScore).toBe(0);
    expect(empty.lowLegibility).toBe(true);
    expect(empty.title).toBe('');
    expect(empty.rawText).toBe('');

    const noisy = parseVeterinaryOcrText(['### @@ !! ???', 'x1 ~~ ^^'], 'Handwritten Rx', 'en');
    expect(noisy.lowLegibility).toBe(true);
    expect(noisy.confidenceScore).toBeLessThan(75);
  });

  it('strips control and bidi override characters and enforces strict length ceilings', () => {
    const hugeTitle = `Rx: Amoxicillin ${'A'.repeat(400)} 500mg`;
    const hugeNotes = `Notes: ${'Instruction '.repeat(200)}`;
    const maliciousLines = [
      `\u0000\u001B[31m\u202EPetCare Veterinary Clinic ${'X'.repeat(200)}`,
      `Dr. \u202EOmar ${'Y'.repeat(200)}`,
      `Batch: NB-${'9'.repeat(120)}`,
      hugeTitle,
      `Dose: 1 tablet twice daily ${'Z'.repeat(200)}`,
      hugeNotes,
    ];

    const parsed = parseVeterinaryOcrText(maliciousLines, 'Handwritten Rx', 'en');

    expect(parsed.rawText).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E]/);
    expect(parsed.rawText.length).toBeLessThanOrEqual(2000);
    expect(parsed.title.length).toBeLessThanOrEqual(120);
    expect(parsed.dosage.length).toBeLessThanOrEqual(120);
    expect(parsed.batchNumber.length).toBeLessThanOrEqual(64);
    expect(parsed.vetName.length).toBeLessThanOrEqual(120);
    expect(parsed.clinicName.length).toBeLessThanOrEqual(120);
    expect(parsed.notes.length).toBeLessThanOrEqual(500);
  });
});

describe('real-ocr service helpers', () => {
  it('normalizes Android file:// URIs and preserves content:// and iOS URIs', () => {
    expect(
      normalizeAndroidOcrUri('file:///data/user/0/com.vetly.app/cache/scan.jpg', 'android'),
    ).toBe('/data/user/0/com.vetly.app/cache/scan.jpg');

    expect(
      normalizeAndroidOcrUri('file:///data/user/0/com.vetly.app/cache/My%20Rx%201.jpg', 'android'),
    ).toBe('/data/user/0/com.vetly.app/cache/My Rx 1.jpg');

    expect(
      normalizeAndroidOcrUri('file:///data/user/0/bad%ZZname.jpg', 'android'),
    ).toBe('/data/user/0/bad%ZZname.jpg');

    expect(
      normalizeAndroidOcrUri('content://media/external/images/media/42', 'android'),
    ).toBe('content://media/external/images/media/42');

    expect(
      normalizeAndroidOcrUri('file:///var/mobile/Containers/Data/scan.jpg', 'ios'),
    ).toBe('file:///var/mobile/Containers/Data/scan.jpg');
  });

  it('returns unsupported_runtime cleanly on web', async () => {
    const res = await runOnDeviceOcr('blob:https://vetly.app/preview-1', 'Vaccine Sticker', 'en', {
      platformOS: 'web',
      source: 'gallery',
    });

    expect(res.status).toBe('unsupported_runtime');
    expect(res.imageUri).toBe('blob:https://vetly.app/preview-1');
  });

  it('runs injected native extractor with normalized Android URI and parses fields', async () => {
    let seenUri = '';
    const res = await runOnDeviceOcr(
      'file:///data/user/0/com.vetly/cache/Rx%20Photo.jpg',
      'Vaccine Sticker',
      'en',
      {
        platformOS: 'android',
        source: 'camera',
        extractor: {
          isSupported: true,
          extractTextFromImage: async (uri: string) => {
            seenUri = uri;
            return [
              'PetCare Veterinary Clinic',
              'Dr. Ahmed Hassan',
              'Apoquel 16mg',
              '1 tablet once daily for 14 days',
              'Date: 2026-12-20',
            ];
          },
        },
      },
    );

    expect(seenUri).toBe('/data/user/0/com.vetly/cache/Rx Photo.jpg');
    expect(res.status).toBe('extracted');
    expect(res.parsed?.detectedType).toBe('Handwritten Rx');
    expect(res.parsed?.title).toContain('Apoquel 16mg');
    expect(res.parsed?.vetName).toBe('Dr. Ahmed Hassan');
  });

  it('returns no_text_found honestly when native OCR finds zero readable text', async () => {
    const res = await runOnDeviceOcr(
      'file:///data/user/0/com.vetly/cache/dark.jpg',
      'Handwritten Rx',
      'en',
      {
        platformOS: 'android',
        source: 'camera',
        extractor: {
          isSupported: true,
          extractTextFromImage: async () => ['   ', '\n'],
        },
      },
    );

    expect(res.status).toBe('no_text_found');
    expect(res.rawText).toBe('');
  });

  it('rejects unsafe image URI schemes before calling native OCR', async () => {
    let called = false;
    const res = await runOnDeviceOcr('https://untrusted.example/rx.jpg', 'Handwritten Rx', 'en', {
      platformOS: 'android',
      source: 'camera',
      extractor: {
        isSupported: true,
        extractTextFromImage: async () => {
          called = true;
          return ['Should not run'];
        },
      },
    });

    expect(called).toBe(false);
    expect(res.status).toBe('error');
  });

  it('manages pending OCR session handoff and offline queue cleanly', () => {
    clearPendingOcrScan();
    clearOfflineOcrQueue();

    setPendingOcrScan({
      status: 'pdf_attached',
      source: 'pdf',
      hintMode: 'Lab Report',
      documentUri: 'file:///cache/report.pdf',
      documentName: 'report.pdf',
      rawText: '',
      rawLines: [],
      scannedAt: 123456,
    });

    expect(peekPendingOcrScan()?.documentName).toBe('report.pdf');
    clearPendingOcrScan(999999); // different timestamp must not wipe newer scan
    expect(peekPendingOcrScan()?.documentName).toBe('report.pdf');
    clearPendingOcrScan(123456);
    expect(peekPendingOcrScan()).toBeNull();

    const count = enqueueOfflineOcrPhoto({
      uri: 'file:///cache/q1.jpg',
      mode: 'Vaccine Sticker',
      petId: 'pet-1',
      capturedAt: 1000,
    });
    expect(count).toBe(1);
    expect(getOfflineOcrQueue()).toHaveLength(1);
    expect(shiftOfflineOcrPhoto()?.uri).toBe('file:///cache/q1.jpg');
    expect(getOfflineOcrQueue()).toHaveLength(0);
  });
});

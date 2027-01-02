import type { MedicalRecord } from '@/data/canonical-dataset';
import type { Language } from '@/i18n/translations';

export interface ParsedOcrDocument {
  detectedType: MedicalRecord['type'];
  title: string;
  dosage: string;
  batchNumber: string;
  vetName: string;
  clinicName: string;
  dateAdministered: string;
  nextDueDate: string;
  notes: string;
  confidence: string;
  confidenceScore: number;
  lowLegibility: boolean;
  rawText: string;
  recognizedTokenCount: number;
}

const MAX_INPUT_LINES = 250;
const MAX_LINE_CHARS = 300;
const MAX_TITLE_CHARS = 120;
const MAX_DOSAGE_CHARS = 120;
const MAX_BATCH_CHARS = 64;
const MAX_VET_CHARS = 120;
const MAX_CLINIC_CHARS = 120;
const MAX_NOTES_CHARS = 500;
const MAX_RAW_TEXT_CHARS = 2000;

const ANSI_ESCAPE_RE = /\u001B\[[0-9;]*[A-Za-z]/g;
const UNSAFE_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;

const MONTH_MAP: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

const TYPE_SIGNALS: Record<MedicalRecord['type'], { re: RegExp; weight: number }[]> = {
  'Vaccine Sticker': [
    { re: /\b(?:nobivac|vanguard|felocell|eurican|biocan|purevax|tricat|versican)\b/i, weight: 4 },
    { re: /\b(?:rabies|dhppi|dhpp|l4|fvrcp)\b/i, weight: 3 },
    { re: /\b(?:vaccine|vaccination|booster|subcutaneous|\bsc\b)\b/i, weight: 2 },
    { re: /\b(?:batch|lot)\b/i, weight: 2 },
    { re: /\b(?:exp|expiry)\b/i, weight: 1 },
    { re: /تطعيم|لقاح|تشغيلة|جرعة تنشيطية/, weight: 3 },
  ],
  'Lab Report': [
    { re: /\b(?:cbc|complete blood count|hematology|biochemistry|chemistry|urinalysis)\b/i, weight: 4 },
    { re: /\b(?:wbc|rbc|hgb|hct|plt|alt|ast|alp|creatinine|bun|urea|bilirubin)\b/i, weight: 2 },
    { re: /\b(?:g\/dl|u\/l|k\/ul|mg\/dl|mmol\/l)\b/i, weight: 2 },
    { re: /\b(?:diagnostics|lab\s*ref|laboratory|reference range)\b/i, weight: 2 },
    { re: /تحليل|صورة دم|معمل|مختبر/, weight: 3 },
  ],
  'Clinic Receipt': [
    { re: /\b(?:invoice|receipt|subtotal|total\s*paid|paid\s*at\s*clinic|cash|card)\b/i, weight: 3 },
    { re: /\b(?:egp|l\.e\.?)\b/i, weight: 3 },
    { re: /\b(?:total|consultation|dewormer)\b/i, weight: 1 },
    { re: /فاتورة|إيصال|ايصال|الإجمالي|الاجمالي|المدفوع|جنيه|ج\.م/, weight: 3 },
  ],
  'Handwritten Rx': [
    { re: /\b(?:amoxicillin|clavulanate|augmentin|doxycycline|meloxicam|apoquel|prednisolone|metronidazole|enrofloxacin|marbofloxacin|cefadroxil|cephalexin|omeprazole|famotidine|gabapentin|cerenia|nexgard|bravecto|simparica|drontal)\b/i, weight: 4 },
    { re: /\b(?:rx|sig|bid|tid|qid|sid|po)\b/i, weight: 2 },
    { re: /\b(?:tablet|tablets|tabs|tab|capsule|caps|drops|syrup|suspension|ointment|cream)\b/i, weight: 2 },
    { re: /\b(?:twice daily|once daily|three times|every\s+\d+\s*h|for\s+\d+\s*days)\b/i, weight: 2 },
    { re: /\b\d+(?:\.\d+)?\s*mg\b/i, weight: 2 },
    { re: /روشتة|أموكسيسيلين|اموكسيسيلين|أقراص|اقراص|قرص|شراب|نقط|مرتين يومياً|مرتين يوميا|جرعة|ملجم/, weight: 3 },
  ],
  Exam: [
    { re: /\b(?:physical exam|wellness exam|dental checkup|auscultation|heart rate|temperature)\b/i, weight: 3 },
    { re: /فحص بدني|كشف دوري|فحص أسنان/, weight: 3 },
  ],
};

const CLINIC_KEYWORD_RE =
  /(?:\b(?:clinic|hospital|veterinary|vet\b|animal care|diagnostics|laboratory|lab\b|medical center|specialists|pharmacy)\b|عيادة|مستشفى|معمل|مختبر|مركز|بيطرية|البيطري|صيدلية)/i;

const VET_NAME_EN_RE =
  /(?:^|[\s,;])((?:Dr\.?|Doctor)\s+[A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*){0,3})/i;

const VET_NAME_AR_RE =
  /(?:^|\s)((?:أ\.?\s*د\.?|د\.|د\/|دكتور)\s*[\u0600-\u06FF]+(?:\s+[\u0600-\u06FF]+){0,3})/;

const LABELED_BATCH_RE =
  /(?:batch(?:\s*no\.?)?|lot(?:\s*no\.?)?|b\.?\s*no\.?|ref(?:erence)?(?:\s*(?:no\.?|id))?|inv(?:oice)?(?:\s*(?:no\.?|#))?|receipt(?:\s*(?:no\.?|#))?|rx\s*(?:no\.?|#)|lab\s*(?:ref|id)|serial(?:\s*no\.?)?|رقم\s*التشغيلة|تشغيلة|رقم\s*الفاتورة|رقم\s*الروشتة)\s*[:#-]?\s*([A-Za-z0-9][A-Za-z0-9._/-]{2,31})/i;

const STANDALONE_CODE_RE = /\b((?:NB|INV|LAB|RX|LOT|VTL|EX)-[A-Za-z0-9-]{3,24})\b/i;

const ANALYTE_RE =
  /\b(WBC|RBC|HGB|HCT|PLT|ALT|AST|ALP|Creatinine|BUN|Urea|Glucose|TP)\s*[:=]?\s*(\d+(?:\.\d+)?(?:\s*(?:g\/dL|mg\/dL|U\/L|K\/uL|mmol\/L|%))?)/gi;

const DOSAGE_LINE_RE =
  /(?:^(?:sig|dose|dosage|directions|الجرعة)\s*[:=-]|(?:\b(?:tablet|tablets|tabs|tab|capsule|caps|drops|syrup|twice daily|once daily|three times|every\s+\d+|bid|tid|qid|sid|\bsc\b|\bim\b|\biv\b|\bpo\b)\b|\d+(?:\.\d+)?\s*ml\b|قرص|نصف قرص|مرتين|يومياً|يوميا|تحت الجلد|كل\s*\d+\s*ساع))/i;

const MED_TITLE_RE =
  /(?:\b(?:amoxicillin|clavulanate|augmentin|doxycycline|meloxicam|apoquel|prednisolone|metronidazole|enrofloxacin|marbofloxacin|cefadroxil|cephalexin|omeprazole|famotidine|gabapentin|cerenia|nexgard|bravecto|simparica|drontal)\b|[A-Za-z][A-Za-z-]{2,}\s+\d+(?:\.\d+)?\s*(?:mg|ml|mcg|iu|%)|(?:ملجم|مل)\s*$|(?:أموكسيسيلين|اموكسيسيلين|مضاد|أقراص|شراب))/i;

const VACCINE_TITLE_RE =
  /(?:\b(?:nobivac|vanguard|felocell|eurican|biocan|purevax|tricat|versican|rabies|dhppi|dhpp|fvrcp|vaccine|vaccination)\b|تطعيم|لقاح)/i;

const LAB_TITLE_RE =
  /(?:\b(?:complete blood count|cbc|chemistry|biochemistry|hematology|urinalysis|liver|renal|panel|profile|blood test)\b|صورة دم|تحليل|وظائف)/i;

const RECEIPT_TITLE_RE =
  /(?:\b(?:exam|consultation|wellness|deworming|vaccination|grooming|surgery|dental|x-ray|ultrasound|checkup)\b|كشف|تطعيم|تجريع|فحص|جراحة)/i;

const DUE_CONTEXT_RE =
  /(?:\b(?:next|due|booster|exp|expiry|expires|follow[\s-]*up|revisit|valid until)\b|القادم|الموعد القادم|انتهاء|صلاحية|متابعة|تنشيطية)/i;

const ADMIN_CONTEXT_RE =
  /(?:\b(?:date|visit|administered|given|issued|collected)\b|تاريخ|الزيارة|التطعيم)/i;

const TOTAL_CONTEXT_RE =
  /(?:\b(?:total|paid|grand|net|amount due)\b|الإجمالي|الاجمالي|المدفوع|المبلغ)/i;

function stripUnsafeChars(input: string): string {
  return input
    .replace(ANSI_ESCAPE_RE, '')
    .replace(UNSAFE_CONTROL_RE, '')
    .replace(/[\t\f\v]+/g, ' ')
    .replace(/ {2,}/g, ' ')
    .trim();
}

function normalizeArabicDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

function clamp(text: string, maxLen: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen).trim();
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function buildIsoDate(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2099) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

interface FoundDate {
  iso: string;
  isDueContext: boolean;
  isAdminContext: boolean;
  lineIndex: number;
}

function extractDates(lines: string[]): {
  dateAdministered: string;
  nextDueDate: string;
  dateOnlyLineIndices: Set<number>;
} {
  const found: FoundDate[] = [];
  const dateOnlyLineIndices = new Set<number>();

  lines.forEach((rawLine, lineIndex) => {
    const line = normalizeArabicDigits(rawLine);
    const isDueContext = DUE_CONTEXT_RE.test(line);
    const isAdminContext = ADMIN_CONTEXT_RE.test(line);
    let matchedInLine = false;

    const ymdRe = /\b(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/g;
    let m: RegExpExecArray | null;
    while ((m = ymdRe.exec(line)) !== null) {
      const iso = buildIsoDate(Number(m[1]), Number(m[2]), Number(m[3]));
      if (iso) {
        found.push({ iso, isDueContext, isAdminContext, lineIndex });
        matchedInLine = true;
      }
    }

    const dmyRe = /\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](20\d{2})\b/g;
    while ((m = dmyRe.exec(line)) !== null) {
      const first = Number(m[1]);
      const second = Number(m[2]);
      const year = Number(m[3]);
      // Egypt defaults to DD/MM/YYYY; fall back to MM/DD/YYYY only if middle > 12
      const iso =
        second > 12
          ? buildIsoDate(year, first, second)
          : buildIsoDate(year, second, first);
      if (iso) {
        found.push({ iso, isDueContext, isAdminContext, lineIndex });
        matchedInLine = true;
      }
    }

    const namedMonthFirstRe =
      /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2}),?\s+(20\d{2})\b/gi;
    while ((m = namedMonthFirstRe.exec(line)) !== null) {
      const month = Number(MONTH_MAP[m[1].toLowerCase()] ?? 0);
      const iso = buildIsoDate(Number(m[3]), month, Number(m[2]));
      if (iso) {
        found.push({ iso, isDueContext, isAdminContext, lineIndex });
        matchedInLine = true;
      }
    }

    const namedDayFirstRe =
      /\b(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?),?\s+(20\d{2})\b/gi;
    while ((m = namedDayFirstRe.exec(line)) !== null) {
      const month = Number(MONTH_MAP[m[2].toLowerCase()] ?? 0);
      const iso = buildIsoDate(Number(m[3]), month, Number(m[1]));
      if (iso) {
        found.push({ iso, isDueContext, isAdminContext, lineIndex });
        matchedInLine = true;
      }
    }

    if (!matchedInLine && isDueContext) {
      const expMonthYearRe = /\b(\d{1,2})[\/\-.](20\d{2})\b/;
      const expMatch = expMonthYearRe.exec(line);
      if (expMatch) {
        const iso = buildIsoDate(Number(expMatch[2]), Number(expMatch[1]), 1);
        if (iso) {
          found.push({ iso, isDueContext: true, isAdminContext: false, lineIndex });
          matchedInLine = true;
        }
      }
    }

    if (matchedInLine) {
      const stripped = line
        .replace(
          /(?:date|visit|administered|next\s*due|due|follow[\s-]*up|exp(?:iry)?|تاريخ|الموعد\s*القادم|الزيارة|انتهاء)\s*[:=-]?/gi,
          '',
        )
        .replace(/\b20\d{2}[\/\-.]\d{1,2}[\/\-.]\d{1,2}\b/g, '')
        .replace(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]20\d{2}\b/g, '')
        .replace(
          /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+20\d{2}\b/gi,
          '',
        )
        .replace(/[^\p{L}\p{N}]+/gu, '');
      if (stripped.length <= 3) {
        dateOnlyLineIndices.add(lineIndex);
      }
    }
  });

  let dateAdministered = '';
  let nextDueDate = '';

  const adminCandidates = found.filter((d) => d.isAdminContext && !d.isDueContext);
  const dueCandidates = found.filter((d) => d.isDueContext);

  if (adminCandidates.length > 0) {
    dateAdministered = adminCandidates[0].iso;
  }
  if (dueCandidates.length > 0) {
    nextDueDate = dueCandidates[0].iso;
  }

  const uniqueDates = Array.from(new Set(found.map((d) => d.iso))).sort();
  if (!dateAdministered && uniqueDates.length > 0) {
    const nonDue = uniqueDates.find((d) => d !== nextDueDate);
    if (nonDue) {
      dateAdministered = nonDue;
    } else if (!nextDueDate) {
      dateAdministered = uniqueDates[0];
    }
  }
  if (!nextDueDate && uniqueDates.length >= 2) {
    const later = uniqueDates.find((d) => d > dateAdministered);
    if (later) nextDueDate = later;
  }

  return { dateAdministered, nextDueDate, dateOnlyLineIndices };
}

function detectDocumentType(
  joinedNormalized: string,
  hintMode: MedicalRecord['type'],
): MedicalRecord['type'] {
  const scores: Record<MedicalRecord['type'], number> = {
    'Vaccine Sticker': 0,
    'Lab Report': 0,
    'Clinic Receipt': 0,
    'Handwritten Rx': 0,
    Exam: 0,
  };

  (Object.keys(TYPE_SIGNALS) as MedicalRecord['type'][]).forEach((type) => {
    for (const signal of TYPE_SIGNALS[type]) {
      if (signal.re.test(joinedNormalized)) {
        scores[type] += signal.weight;
      }
    }
  });

  let bestType: MedicalRecord['type'] = hintMode;
  let bestScore = scores[hintMode];

  (Object.keys(scores) as MedicalRecord['type'][]).forEach((type) => {
    if (scores[type] > bestScore) {
      bestScore = scores[type];
      bestType = type;
    }
  });

  if (bestType !== hintMode) {
    const hintScore = scores[hintMode];
    if (bestScore >= 3 && (hintScore === 0 || bestScore >= hintScore + 2)) {
      return bestType;
    }
  }

  return hintMode;
}

function extractVetName(lines: string[]): { value: string; lineIndex: number } {
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const enMatch = VET_NAME_EN_RE.exec(line);
    if (enMatch) {
      const cleaned = enMatch[1]
        .replace(/\b(?:Clinic|Hospital|Vet|Veterinary|Center|Lab)\b.*$/i, '')
        .replace(/[.,;:-]+$/, '')
        .trim();
      if (cleaned.length >= 4) {
        return { value: clamp(cleaned, MAX_VET_CHARS), lineIndex: i };
      }
    }

    const arMatch = VET_NAME_AR_RE.exec(line);
    if (arMatch) {
      const cleaned = arMatch[1].replace(/[.,;:-]+$/, '').trim();
      if (cleaned.length >= 4) {
        return { value: clamp(cleaned, MAX_VET_CHARS), lineIndex: i };
      }
    }
  }
  return { value: '', lineIndex: -1 };
}

function extractClinicName(lines: string[], vetLineIndex: number): { value: string; lineIndex: number } {
  let fallback: { value: string; lineIndex: number } | null = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!CLINIC_KEYWORD_RE.test(line)) continue;
    const cleaned = line
      .replace(/^(?:clinic|hospital|lab|facility|العيادة|المستشفى|المعمل)\s*[:=-]\s*/i, '')
      .trim();
    if (cleaned.length < 3) continue;
    // Skip receipt lines like "Paid at Clinic" or "Revisit clinic if symptoms persist"
    if (/\b(?:paid at clinic|revisit|if symptoms|follow[\s-]*up)\b/i.test(cleaned)) continue;
    if (i === vetLineIndex || /^(?:dr\.?|doctor|د\.|د\/|دكتور)/i.test(cleaned)) {
      if (!fallback) fallback = { value: clamp(cleaned, MAX_CLINIC_CHARS), lineIndex: i };
      continue;
    }
    return { value: clamp(cleaned, MAX_CLINIC_CHARS), lineIndex: i };
  }
  return fallback ?? { value: '', lineIndex: -1 };
}

function extractBatchNumber(lines: string[]): { value: string; lineIndex: number } {
  for (let i = 0; i < lines.length; i += 1) {
    const line = normalizeArabicDigits(lines[i]);
    const labeled = LABELED_BATCH_RE.exec(line);
    if (labeled && /\d/.test(labeled[1])) {
      return { value: clamp(labeled[1].toUpperCase(), MAX_BATCH_CHARS), lineIndex: i };
    }
  }
  for (let i = 0; i < lines.length; i += 1) {
    const line = normalizeArabicDigits(lines[i]);
    const standalone = STANDALONE_CODE_RE.exec(line);
    if (standalone && /\d/.test(standalone[1])) {
      return { value: clamp(standalone[1].toUpperCase(), MAX_BATCH_CHARS), lineIndex: i };
    }
  }
  return { value: '', lineIndex: -1 };
}

function extractReceiptTotal(lines: string[]): { value: string; lineIndex: number } {
  const egpAmountRe = /(\d[\d,]*(?:\.\d{1,2})?)\s*(?:EGP|L\.?E\.?|ج\.?م\.?|جنيه)/i;
  let bestFallbackAmount = 0;
  let bestFallbackIndex = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const line = normalizeArabicDigits(lines[i]);
    const hasTotalWord = TOTAL_CONTEXT_RE.test(line);
    const amountMatch = egpAmountRe.exec(line);
    if (hasTotalWord && amountMatch) {
      return { value: clamp(`${amountMatch[1]} EGP`, MAX_DOSAGE_CHARS), lineIndex: i };
    }
    if (hasTotalWord) {
      const bareNum = /(?:total|paid|amount|الإجمالي|الاجمالي|المدفوع)\s*[:=-]?\s*(\d[\d,]*(?:\.\d{1,2})?)/i.exec(
        line,
      );
      if (bareNum) {
        return { value: clamp(`${bareNum[1]} EGP`, MAX_DOSAGE_CHARS), lineIndex: i };
      }
    }
    if (amountMatch) {
      const numeric = Number(amountMatch[1].replace(/,/g, ''));
      if (Number.isFinite(numeric) && numeric >= bestFallbackAmount) {
        bestFallbackAmount = numeric;
        bestFallbackIndex = i;
      }
    }
  }

  if (bestFallbackIndex >= 0 && bestFallbackAmount > 0) {
    return { value: clamp(`${bestFallbackAmount} EGP`, MAX_DOSAGE_CHARS), lineIndex: bestFallbackIndex };
  }
  return { value: '', lineIndex: -1 };
}

function extractLabResults(lines: string[]): { value: string; lineIndices: Set<number> } {
  const seen = new Set<string>();
  const parts: string[] = [];
  const lineIndices = new Set<number>();

  lines.forEach((rawLine, idx) => {
    const line = normalizeArabicDigits(rawLine);
    ANALYTE_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = ANALYTE_RE.exec(line)) !== null) {
      const key = m[1].toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const reading = `${m[1]} ${m[2].trim()}`.replace(/\s+/g, ' ');
      parts.push(reading);
      lineIndices.add(idx);
      if (parts.length >= 3) break;
    }
  });

  return { value: clamp(parts.join(' · '), MAX_DOSAGE_CHARS), lineIndices };
}

function extractDosage(
  lines: string[],
  detectedType: MedicalRecord['type'],
): { value: string; lineIndices: Set<number> } {
  if (detectedType === 'Clinic Receipt') {
    const receipt = extractReceiptTotal(lines);
    return {
      value: receipt.value,
      lineIndices: receipt.lineIndex >= 0 ? new Set([receipt.lineIndex]) : new Set(),
    };
  }

  if (detectedType === 'Lab Report') {
    const lab = extractLabResults(lines);
    if (lab.value) return lab;
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = normalizeArabicDigits(lines[i]);
    if (/^(?:rx\s*:|روشتة\s*:)/i.test(line)) continue;
    if (DOSAGE_LINE_RE.test(line)) {
      const cleaned = line
        .replace(/^(?:sig|dose|dosage|directions|الجرعة)\s*[:=-]\s*/i, '')
        .trim();
      if (cleaned.length >= 3) {
        return { value: clamp(cleaned, MAX_DOSAGE_CHARS), lineIndices: new Set([i]) };
      }
    }
  }

  return { value: '', lineIndices: new Set() };
}

function cleanTitlePrefix(line: string): string {
  return line
    .replace(/^(?:rx|r\/|medication|med|drug|vaccine|test|service|item|روشتة|الدواء|التطعيم|التحليل)\s*[:=-]\s*/i, '')
    .trim();
}

function extractTitle(
  lines: string[],
  detectedType: MedicalRecord['type'],
  usedMetadataIndices: Set<number>,
): { value: string; lineIndex: number } {
  const matcher =
    detectedType === 'Vaccine Sticker'
      ? VACCINE_TITLE_RE
      : detectedType === 'Handwritten Rx'
        ? MED_TITLE_RE
        : detectedType === 'Lab Report'
          ? LAB_TITLE_RE
          : RECEIPT_TITLE_RE;

  for (let i = 0; i < lines.length; i += 1) {
    if (usedMetadataIndices.has(i)) continue;
    const cleaned = cleanTitlePrefix(lines[i]);
    if (cleaned.length < 3) continue;
    if (matcher.test(cleaned)) {
      return { value: clamp(cleaned, MAX_TITLE_CHARS), lineIndex: i };
    }
  }

  // Fallback: first substantive non-metadata line with at least 3 letters
  for (let i = 0; i < lines.length; i += 1) {
    if (usedMetadataIndices.has(i)) continue;
    const cleaned = cleanTitlePrefix(lines[i]);
    const letterCount = (cleaned.match(/[\p{L}]/gu) ?? []).length;
    if (letterCount >= 3) {
      return { value: clamp(cleaned, MAX_TITLE_CHARS), lineIndex: i };
    }
  }

  return { value: '', lineIndex: -1 };
}

function computeConfidence(params: {
  rawText: string;
  recognizedTokenCount: number;
  title: string;
  dosage: string;
  batchNumber: string;
  vetName: string;
  clinicName: string;
  dateAdministered: string;
  nextDueDate: string;
}): { confidenceScore: number; confidence: string; lowLegibility: boolean } {
  const { rawText, recognizedTokenCount } = params;
  const alnumChars = (rawText.match(/[\p{L}\p{N}]/gu) ?? []).length;

  if (!rawText || alnumChars < 3 || recognizedTokenCount === 0) {
    return { confidenceScore: 0, confidence: '0%', lowLegibility: true };
  }

  let score = 0;
  let populatedFields = 0;

  if (params.title) {
    score += 28;
    populatedFields += 1;
  }
  if (params.dosage) {
    score += 20;
    populatedFields += 1;
  }
  if (params.dateAdministered) {
    score += 14;
    populatedFields += 1;
  }
  if (params.clinicName) {
    score += 12;
    populatedFields += 1;
  }
  if (params.vetName) {
    score += 10;
    populatedFields += 1;
  }
  if (params.batchNumber) {
    score += 10;
    populatedFields += 1;
  }
  if (params.nextDueDate) {
    score += 6;
    populatedFields += 1;
  }

  if (recognizedTokenCount >= 8 && populatedFields >= 3) {
    score += 4;
  }

  // Penalize high garbage symbol ratio (blurry/noisy OCR)
  const nonSpaceChars = rawText.replace(/\s+/g, '').length;
  const symbolChars = Math.max(0, nonSpaceChars - alnumChars);
  const symbolRatio = nonSpaceChars > 0 ? symbolChars / nonSpaceChars : 1;
  if (symbolRatio > 0.35) {
    score -= 25;
  } else if (symbolRatio > 0.25) {
    score -= 10;
  }

  if (recognizedTokenCount < 4) {
    score = Math.min(score, 55);
  }

  const clamped = Math.max(0, Math.min(97, Math.round(score)));
  const lowLegibility = clamped < 75 || recognizedTokenCount < 4;

  return {
    confidenceScore: clamped,
    confidence: `${clamped}%`,
    lowLegibility,
  };
}

export function parseVeterinaryOcrText(
  rawLines: readonly string[],
  hintMode: MedicalRecord['type'],
  _lang: Language,
): ParsedOcrDocument {
  const safeLines: string[] = [];

  if (Array.isArray(rawLines)) {
    for (const entry of rawLines) {
      if (typeof entry !== 'string') continue;
      const splitLines = entry.split(/\r?\n/);
      for (const piece of splitLines) {
        const cleaned = stripUnsafeChars(piece);
        if (!cleaned) continue;
        safeLines.push(cleaned.slice(0, MAX_LINE_CHARS));
        if (safeLines.length >= MAX_INPUT_LINES) break;
      }
      if (safeLines.length >= MAX_INPUT_LINES) break;
    }
  }

  const rawText = clamp(safeLines.join('\n'), MAX_RAW_TEXT_CHARS);
  const tokenMatches = rawText.match(/[\p{L}\p{N}][\p{L}\p{N}._-]*/gu) ?? [];
  const recognizedTokenCount = tokenMatches.length;

  if (safeLines.length === 0 || recognizedTokenCount === 0) {
    return {
      detectedType: hintMode,
      title: '',
      dosage: '',
      batchNumber: '',
      vetName: '',
      clinicName: '',
      dateAdministered: '',
      nextDueDate: '',
      notes: '',
      confidence: '0%',
      confidenceScore: 0,
      lowLegibility: true,
      rawText: '',
      recognizedTokenCount: 0,
    };
  }

  const joinedNormalized = normalizeArabicDigits(safeLines.join('\n'));
  const detectedType = detectDocumentType(joinedNormalized, hintMode);

  const dates = extractDates(safeLines);
  const vet = extractVetName(safeLines);
  const clinic = extractClinicName(safeLines, vet.lineIndex);
  const batch = extractBatchNumber(safeLines);
  const dosage = extractDosage(safeLines, detectedType);

  const metadataIndices = new Set<number>();
  if (vet.lineIndex >= 0) metadataIndices.add(vet.lineIndex);
  if (clinic.lineIndex >= 0) metadataIndices.add(clinic.lineIndex);
  if (batch.lineIndex >= 0) metadataIndices.add(batch.lineIndex);
  dates.dateOnlyLineIndices.forEach((idx) => metadataIndices.add(idx));
  dosage.lineIndices.forEach((idx) => metadataIndices.add(idx));

  const title = extractTitle(safeLines, detectedType, metadataIndices);

  const consumedForNotes = new Set<number>(metadataIndices);
  if (title.lineIndex >= 0) consumedForNotes.add(title.lineIndex);

  const noteLines: string[] = [];
  for (let i = 0; i < safeLines.length; i += 1) {
    if (consumedForNotes.has(i)) continue;
    const candidate = safeLines[i]
      .replace(/^(?:notes?|instructions?|remarks?|ملاحظات)\s*[:=-]\s*/i, '')
      .trim();
    if (candidate.length < 3) continue;
    if (!noteLines.includes(candidate)) {
      noteLines.push(candidate);
    }
  }
  const notes = clamp(noteLines.join(' · '), MAX_NOTES_CHARS);

  const { confidenceScore, confidence, lowLegibility } = computeConfidence({
    rawText,
    recognizedTokenCount,
    title: title.value,
    dosage: dosage.value,
    batchNumber: batch.value,
    vetName: vet.value,
    clinicName: clinic.value,
    dateAdministered: dates.dateAdministered,
    nextDueDate: dates.nextDueDate,
  });

  return {
    detectedType,
    title: title.value,
    dosage: dosage.value,
    batchNumber: batch.value,
    vetName: vet.value,
    clinicName: clinic.value,
    dateAdministered: dates.dateAdministered,
    nextDueDate: dates.nextDueDate,
    notes,
    confidence,
    confidenceScore,
    lowLegibility,
    rawText,
    recognizedTokenCount,
  };
}

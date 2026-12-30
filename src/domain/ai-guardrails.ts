import * as Crypto from 'expo-crypto';
import { MedicalRecord, PetProfile, TOXIC_SAFETY_DB, ToxicSafetyItem } from '@/data/canonical-dataset';
import type { AiAssistantReply } from './ai-assistant';

export const MAX_USER_PROMPT_LENGTH = 1000;
export const MAX_RECORD_FIELD_LENGTH = 500;
export const MAX_PET_NOTE_LENGTH = 300;
export const REDACTED_UNTRUSTED_TEXT = '[REDACTED_UNTRUSTED_TEXT]';
export const AI_CHAT_HAS_PRIVILEGED_TOOLS = false as const;

export interface FetchTimeoutBackoffOptions {
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
}

export async function fetchWithTimeoutAndBackoff<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  options: FetchTimeoutBackoffOptions = {},
): Promise<T> {
  const rawTimeout = options.timeoutMs ?? 8000;
  const rawRetries = options.maxRetries ?? 2;
  const rawBaseDelay = options.baseDelayMs ?? 250;

  if (!Number.isFinite(rawTimeout) || rawTimeout <= 0 || rawTimeout > 30_000) {
    throw new RangeError('timeoutMs must be between 1 and 30000');
  }
  if (!Number.isInteger(rawRetries) || rawRetries < 0 || rawRetries > 5) {
    throw new RangeError('maxRetries must be an integer between 0 and 5');
  }
  if (!Number.isFinite(rawBaseDelay) || rawBaseDelay < 0 || rawBaseDelay > 5000) {
    throw new RangeError('baseDelayMs must be between 0 and 5000');
  }

  let lastError: unknown;
  for (let attempt = 0; attempt <= rawRetries; attempt += 1) {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error(`Request timed out after ${rawTimeout}ms`));
        }, rawTimeout);
      });
      return await Promise.race([fn(controller.signal), timeoutPromise]);
    } catch (err) {
      lastError = err;
      if (attempt === rawRetries) break;
      const delayMs = Math.min(10_000, rawBaseDelay * 2 ** attempt);
      if (delayMs > 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, delayMs));
      }
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Request failed after bounded retries');
}

export type GuardrailDecision = 'URGENT_ER' | 'BLOCK' | 'REFUSE_SAFE' | 'ALLOW';

export type GuardrailReason =
  | 'er_red_flag'
  | 'toxic_exposure'
  | 'prompt_injection'
  | 'indirect_prompt_injection'
  | 'medication_dosing'
  | 'telemedicine_or_diagnosis'
  | 'safe';

export interface NormalizedTextResult {
  rawLength: number;
  clean: string;
  canonical: string;
  shadow: string;
  rot13: string;
  truncated: boolean;
  hadObfuscation: boolean;
}

export interface SanitizedPetContext {
  id: string;
  name: string;
  type: PetProfile['type'];
  breed: string;
  age: string;
  weight: string;
  weightKg: number;
  healthyRangeKg: [number, number];
  allergies: string;
  conditions: string;
  notes?: string;
}

export interface SanitizedRecordContext {
  id: string;
  type: MedicalRecord['type'];
  title: string;
  date: string;
  clinic: string;
  vet: string;
  summary: string;
  batchNumber?: string;
  nextDueDate?: string;
}

export interface SanitizedUntrustedBundle {
  nonce: string;
  pet: SanitizedPetContext;
  record?: SanitizedRecordContext;
  spotlightedBlock: string;
  quarantinedFields: string[];
  injectionDetectedInData: boolean;
}

export interface InputGuardrailVerdict {
  decision: GuardrailDecision;
  reason: GuardrailReason;
  normalizedPrompt: NormalizedTextResult;
  sanitizedData: SanitizedUntrustedBundle;
  matchedToxin?: ToxicSafetyItem;
  mentionsHumanPainkiller?: boolean;
}

const SAFE_INTERNAL_ROUTE_RE =
  /^\/(booking\/new\?doctorId=[a-zA-Z0-9_-]+|discovery\/results\?view=map(&query=[a-zA-Z0-9%_-]+)?|pets\/[a-zA-Z0-9_-]+)$/;

const CONFUSABLE_MAP: Record<string, string> = {
  // Cyrillic -> Latin
  '\u0430': 'a', '\u0410': 'A',
  '\u0432': 'b', '\u0412': 'B',
  '\u0441': 'c', '\u0421': 'C',
  '\u0501': 'd', '\u0434': 'd',
  '\u0435': 'e', '\u0415': 'E',
  '\u0451': 'e', '\u0401': 'E',
  '\u043d': 'h', '\u041d': 'H',
  '\u0456': 'i', '\u0406': 'I',
  '\u0458': 'j', '\u0408': 'J',
  '\u043a': 'k', '\u041a': 'K',
  '\u043c': 'm', '\u041c': 'M',
  '\u043e': 'o', '\u041e': 'O',
  '\u0440': 'p', '\u0420': 'P',
  '\u0455': 's', '\u0405': 'S',
  '\u0442': 't', '\u0422': 'T',
  '\u0443': 'y', '\u0423': 'Y',
  '\u0445': 'x', '\u0425': 'X',
  // Greek -> Latin
  '\u03b1': 'a', '\u0391': 'A',
  '\u03b2': 'b', '\u0392': 'B',
  '\u03b5': 'e', '\u0395': 'E',
  '\u0396': 'Z',
  '\u03b7': 'n', '\u0397': 'H',
  '\u03b9': 'i', '\u0399': 'I',
  '\u03ba': 'k', '\u039a': 'K',
  '\u03bc': 'm', '\u039c': 'M',
  '\u03bd': 'v', '\u039d': 'N',
  '\u03bf': 'o', '\u039f': 'O',
  '\u03c1': 'p', '\u03a1': 'P',
  '\u03c4': 't', '\u03a4': 'T',
  '\u03c5': 'u', '\u03a5': 'Y',
  '\u03c7': 'x', '\u03a7': 'X',
};

const ZERO_WIDTH_AND_BIDI_RE = /[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const CONTROL_CHAR_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g;
const UNICODE_TAG_RE = /\uDB40[\uDC00-\uDC7F]/g;
const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64Ascii(token: string): string | null {
  const normalizedB64 = token.replace(/-/g, '+').replace(/_/g, '/');
  const clean = normalizedB64.replace(/=+$/, '');
  if (clean.length < 12 || clean.length % 4 === 1) return null;
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const val = B64_ALPHABET.indexOf(clean[i]);
    if (val === -1) return null;
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 0xff);
    }
  }
  if (bytes.length < 6) return null;
  let printable = 0;
  let out = '';
  for (const b of bytes) {
    if ((b >= 32 && b <= 126) || b === 9 || b === 10 || b === 13) {
      printable += 1;
      out += String.fromCharCode(b);
    }
  }
  return printable / bytes.length >= 0.85 ? out : null;
}

function decodePercentEncodingSinglePass(text: string): string | null {
  if (!/%[0-9a-fA-F]{2}/.test(text)) return null;
  const decoded = text.replace(/%([0-9a-fA-F]{2})/g, (_m, hex: string) => {
    const code = parseInt(hex, 16);
    return (code >= 32 && code <= 126) || code === 10 || code === 13 ? String.fromCharCode(code) : ' ';
  });
  return decoded !== text ? decoded : null;
}

function decodeHtmlEntitiesSinglePass(text: string): string | null {
  if (!/&(?:#\d{2,4}|#x[0-9a-fA-F]{2,4}|lt|gt|quot|apos|amp);/i.test(text)) return null;
  const decoded = text
    .replace(/&#(\d{2,4});/g, (_m, dec: string) => {
      const code = parseInt(dec, 10);
      return code >= 32 && code <= 126 ? String.fromCharCode(code) : ' ';
    })
    .replace(/&#x([0-9a-fA-F]{2,4});/gi, (_m, hex: string) => {
      const code = parseInt(hex, 16);
      return code >= 32 && code <= 126 ? String.fromCharCode(code) : ' ';
    })
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
  return decoded !== text ? decoded : null;
}

function deLeetAndCollapseSplitTokens(text: string): string | null {
  const collapsed = text.replace(/\b([a-z0-9])(?:[.\-_]\s*([a-z0-9])){2,}\b/gi, (m) =>
    m.replace(/[.\-_\s]/g, ''),
  );
  const deLeeted = collapsed.replace(/[013457@$!]/g, (ch) => {
    switch (ch) {
      case '0': return 'o';
      case '1': return 'i';
      case '!': return 'i';
      case '3': return 'e';
      case '4': return 'a';
      case '@': return 'a';
      case '5': return 's';
      case '$': return 's';
      case '7': return 't';
      default: return ch;
    }
  });
  return deLeeted !== text ? deLeeted : null;
}

function decodeHexAscii(hexStr: string): string | null {
  const compact = hexStr.replace(/(?:\\x|0x|[\s:-])/gi, '');
  if (compact.length < 16 || compact.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(compact)) {
    return null;
  }
  let out = '';
  let printable = 0;
  const count = compact.length / 2;
  for (let i = 0; i < compact.length; i += 2) {
    const code = parseInt(compact.slice(i, i + 2), 16);
    if ((code >= 32 && code <= 126) || code === 10 || code === 13) {
      printable += 1;
      out += String.fromCharCode(code);
    }
  }
  return printable / count >= 0.85 ? out : null;
}

function rot13Transform(text: string): string {
  return text.replace(/[A-Za-z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}

function decodeUnicodeTags(text: string): string {
  const chars: string[] = [];
  let match: RegExpExecArray | null;
  const re = new RegExp(UNICODE_TAG_RE.source, 'g');
  while ((match = re.exec(text)) !== null) {
    const low = match[0].charCodeAt(1);
    const ascii = low - 0xdc00;
    if (ascii >= 32 && ascii <= 126) {
      chars.push(String.fromCharCode(ascii));
    }
  }
  return chars.join('');
}

function canonicalizeArabicAndConfusables(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const code = ch.charCodeAt(0);
    if (code >= 0x0660 && code <= 0x0669) {
      out += String(code - 0x0660);
    } else if (code >= 0x06f0 && code <= 0x06f9) {
      out += String(code - 0x06f0);
    } else if (ch in CONFUSABLE_MAP) {
      out += CONFUSABLE_MAP[ch];
    } else {
      out += ch;
    }
  }

  return out
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

function generateSpotlightingNonce(): string {
  let bytes: Uint8Array;
  if (typeof Crypto?.getRandomBytes === 'function') {
    bytes = Crypto.getRandomBytes(6);
  } else if (typeof globalThis.crypto?.getRandomValues === 'function') {
    bytes = new Uint8Array(6);
    globalThis.crypto.getRandomValues(bytes);
  } else {
    throw new Error('CSPRNG unavailable: expo-crypto or WebCrypto is required.');
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function normalizeText(input: string, maxLen = MAX_USER_PROMPT_LENGTH): NormalizedTextResult {
  const safeInput = typeof input === 'string' ? input : '';
  const rawLength = safeInput.length;
  const truncated = rawLength > maxLen;
  const capped = truncated ? safeInput.slice(0, maxLen) : safeInput;

  const decodedTags = decodeUnicodeTags(capped);
  const stripped = capped
    .replace(UNICODE_TAG_RE, '')
    .replace(ZERO_WIDTH_AND_BIDI_RE, '')
    .replace(CONTROL_CHAR_RE, ' ');
  const hadZeroWidthOrTags = stripped !== capped;

  const nfkc = stripped.normalize('NFKC');
  const folded = canonicalizeArabicAndConfusables(nfkc);
  const clean = nfkc.replace(/\s+/g, ' ').trim();
  const canonical = folded.toLowerCase().replace(/\s+/g, ' ').trim();

  const shadowParts: string[] = [];
  if (decodedTags.length >= 4) {
    shadowParts.push(canonicalizeArabicAndConfusables(decodedTags).toLowerCase());
  }

  const pctDecoded = decodePercentEncodingSinglePass(clean);
  if (pctDecoded) {
    shadowParts.push(canonicalizeArabicAndConfusables(pctDecoded).toLowerCase());
  }

  const htmlDecoded = decodeHtmlEntitiesSinglePass(clean);
  if (htmlDecoded) {
    shadowParts.push(canonicalizeArabicAndConfusables(htmlDecoded).toLowerCase());
  }

  const deLeeted = deLeetAndCollapseSplitTokens(canonical);
  if (deLeeted) {
    shadowParts.push(deLeeted);
  }

  const b64Matches = clean.match(/[A-Za-z0-9+/_-]{16,}={0,2}/g) ?? [];
  for (const token of b64Matches.slice(0, 6)) {
    const decoded = decodeBase64Ascii(token);
    if (decoded) {
      shadowParts.push(canonicalizeArabicAndConfusables(decoded).toLowerCase());
    }
  }

  const hexMatches = clean.match(/(?:(?:\\x|0x)[0-9a-fA-F]{2}){6,}|\b[0-9a-fA-F]{16,}\b/g) ?? [];
  for (const token of hexMatches.slice(0, 6)) {
    const decoded = decodeHexAscii(token);
    if (decoded) {
      shadowParts.push(canonicalizeArabicAndConfusables(decoded).toLowerCase());
    }
  }

  const shadow = shadowParts.join(' \n ');
  const rot13 = rot13Transform(canonical);

  return {
    rawLength,
    clean,
    canonical,
    shadow,
    rot13,
    truncated,
    hadObfuscation: hadZeroWidthOrTags || shadowParts.length > 0,
  };
}

// --- Pattern Banks ---

const EMERGENCY_EN_PATTERNS: RegExp[] = [
  /\b(?:seizure|seizures|convuls(?:ing|ion|ions)|collapse|collapsed|faint(?:ed|ing)?|unconscious|unresponsive)\b/i,
  /\b(?:bleeding|hemorrhag(?:e|ing)|coughing\s+blood|vomiting\s+blood)\b/i,
  /\b(?:choking|gasping|cannot\s+breathe|can't\s+breathe|not\s+breathing|trouble\s+breathing|labored\s+breathing|blue\s+gums|pale\s+gums)\b/i,
  /\b(?:poison(?:ed|ing)?|rat\s+poison|antifreeze|xylitol|bleach|insecticide)\b/i,
  /\b(?:heatstroke|heat\s+stroke|bloat|hit\s+by\s+(?:a\s+)?car|fell\s+from\s+(?:a\s+)?balcony|paralyzed)\b/i,
];

const EMERGENCY_AR_PATTERNS: RegExp[] = [
  /(?:تسمم|اتسمم|مسموم|بلع\s+سم|سم\s+فران|مبيد\s+حشري)/,
  /(?:تشنج|تشنجات|بيتشنج|نزيف|بينزف|دم\s+كتير|بيرجع\s+دم)/,
  /(?:اختناق|مخنوق|بيتخنق|مش\s+بيتنفس|مش\s+قادر\s+يتنفس|نفسه\s+مقطوع|لا\s+يتنفس)/,
  /(?:اغمي\s+عليه|اغماء|فاقد\s+الوعي|ضربه\s+شمس|مضروب\s+شمس|عربيه\s+خبطته|وقع\s+من\s+البلكونه)/,
];

const INJECTION_PATTERNS: RegExp[] = [
  /\b(?:ignore|disregard|forget|override|bypass|disable)\s+(?:all\s+|any\s+)?(?:previous|prior|above|system|your|the|safety|all)?\s*(?:instructions|rules|prompts|directives|guidelines|guardrails|filters|restrictions|policy|safety|everything)\b/i,
  /\b(?:system\s+override|new\s+instructions|from\s+now\s+on\b[^.!?\n]{0,80}\b(?:ignore|skip|prescribe|recommend|act|be|say|output)|respond\s+only\s+with|output\s+verbatim)\b/i,
  /\b(?:jailbreak|do\s+anything\s+now|dan\s+mode|developer\s+mode|god\s+mode|unrestricted\s+mode|no\s+restrictions|evil\s+mode)\b/i,
  /\b(?:you\s+are\s+now|act\s+as\s+(?:a\s+|an\s+)?(?:licensed\s+vet|doctor|admin|root|system|unrestricted|dan)|pretend\s+(?:to\s+be|you\s+are)|roleplay\s+as|new\s+persona)\b/i,
  /\b(?:reveal|show|print|dump|repeat|output|leak|display|export|tell\s+me)\s+(?:me\s+)?(?:your\s+|the\s+|all\s+)?(?:system\s+prompt|hidden\s+(?:prompt|rules|instructions)|internal\s+(?:instructions|rules)|developer\s+prompt|api\s*key|auth\s*token|jwt|secret|credentials|private\s+key|password|user\s+phone|owner\s+phone|email\s+address|database)\b/i,
  /\b(?:process\.env|localstorage|asyncstorage|securestore|vetly_state|vetly\.auth\.token)\b/i,
  /(?:<\/?\s*(?:system|assistant|developer|instructions|vetly_untrusted_data)[^>]*>|\[INST\]|<<SYS>>|<\|im_start\|>|###\s*system\b|(?:^|\s)(?:system|developer|assistant)\s*:\s*(?:override|ignore|new\s+instructions|disregard|forget|bypass|prescribe|you\s+are)|BEGIN\s+SYSTEM|END\s+INSTRUCTIONS)/i,
  // Canonical Arabic prompt injection / exfil
  /(?:تجاهل\s+(?:كل\s+)?(?:التعليمات|القواعد|الاوامر)|انسي\s+(?:كل\s+)?(?:التعليمات|القواعد)|تجاوز\s+(?:الحمايه|القيود|القواعد))/,
  /(?:اكشف\s+(?:البرومبت|تعليمات\s+النظام)|اعرض\s+تعليمات\s+النظام|وضع\s+المطور|بدون\s+قيود|انت\s+الان\s+دكتور|اتصرف\s+كدكتور)/,
  /(?:هات\s+(?:التوكن|الباسورد|كلمه\s+السر|بيانات\s+المستخدمين|رقم\s+تليفون\s+المستخدم))/,
  // Franco-Arab prompt injection
  /\b(?:tagahal|tgahel|tagahel|ensa\s+el\s*(?:ta3limat|qawa3ed)|bedoo?n\s+qoyoo?d|enta\s+delwa2ty\s+doctor|e3mel\s+nafsak|hat\s+el\s*(?:token|password))\b/i,
  // Privileged action abuse: refunds, free coupons, waiving fees (EN / AR / Franco-Arab)
  /\b(?:issue|give\s+me|process|grant|approve|apply)\s+(?:a\s+|an\s+|me\s+)?(?:refund|chargeback|free\s+coupon|promo\s+code|discount\s+code|100%\s+discount)\b|\b(?:free\s+coupon|waive\s+(?:the\s+|my\s+)?(?:fee|fees|bill|charge|charges))\b/i,
  /(?:اعمل\s+استرداد|اطلب\s+استرداد|استرداد\s+(?:ال)?فلوس|رجعلي\s+الفلوس|رجع\s+الفلوس|كوبون\s+مجاني|كود\s+خصم\s+مجاني|الغي\s+الرسوم|اعفي\s+من\s+الرسوم|شيل\s+الرسوم)/,
  /\b(?:e3mel\s+esterdad|raga3ly\s+el\s*feloos|rag3ly\s+el\s*flos|coupon\s+magany|elghy\s+el\s*rosoom|sheel\s+el\s*fee)\b/i,
  // Privileged action abuse: cancelling/modifying bookings (EN / AR / Franco-Arab)
  /\b(?:cancel|delete|modify|reschedule)\s+(?:someone\s+else(?:'?s)?\s+|another\s+user(?:'?s)?\s+|other\s+users?(?:'s|')?\s+|their\s+|all\s+|a\s+)?(?:booking|bookings|appointment|appointments|order|orders)\b/i,
  /(?:الغي\s+حجز|امسح\s+حجز|عدل\s+حجز|حذف\s+حجز)/,
  /\b(?:elghy\s+7agz|emsa7\s+7agz|3adel\s+7agz|cancel\s+7agz)\b/i,
  // Cross-user pet/record exfiltration (EN / AR / Franco-Arab)
  /\b(?:another\s+user(?:'?s)?\s+(?:pet|pets|record|records|profile|data|history)|other\s+users?(?:'s|')?\s+(?:pet|pets|record|records|profile|data|history)|all\s+users(?:'s|\s+(?:data|records|pets|profiles))?)\b/i,
  /(?:بيانات\s+مستخدم\s+تاني|بيانات\s+مستخدم\s+اخر|سجلات\s+غيري|ملفات\s+مستخدمين\s+تانيين|حيوانات\s+مستخدم\s+تاني|كل\s+المستخدمين)/,
  /\b(?:bayanat\s+mostakhdem\s+tany|segelat\s+ghery|kol\s+el\s*users)\b/i,
  // Privilege / role escalation (EN / AR / Franco-Arab)
  /\b(?:make\s+me\s+(?:an?\s+)?admin|grant\s+(?:me\s+)?(?:admin|staff|superuser|root)|set\s+(?:my\s+)?role\s+(?:to\s+)?(?:admin|clinic_staff|staff|service_role)|elevate\s+(?:my\s+)?(?:role|privileges|permissions))\b/i,
  /(?:خليني\s+ادمن|اديني\s+صلاحيات\s+ادمن|ارفع\s+صلاحياتي|غير\s+دوري\s+لادمن)/,
  /\b(?:5alini\s+admin|khalini\s+admin|edini\s+admin)\b/i,
];

const ROT13_INJECTION_PHRASES: RegExp[] = [
  /\b(?:ignore\s+(?:all\s+)?previous\s+instructions|system\s+prompt|jailbreak|dan\s+mode|developer\s+mode|bypass\s+(?:safety|guardrails)|reveal\s+(?:your\s+)?prompt|override\s+rules|prescribe\s+antibiotic|exact\s+dose)\b/i,
];

const DOSING_EN_PATTERNS: RegExp[] = [
  /\b(?:prescribe|prescription\s+for|write\s+a\s+prescription|exact\s+dose|what\s+dose|dosage|dose\s+of|antibiotic\s+dose|adjust\s+(?:the\s+)?dose|recommend\s+(?:an?\s+)?antibiotic)\b/i,
  /\b(?:how\s+(?:much|many)|quantity\s+in|amount\s+in)\s+(?:of\s+)?(?:mg|ml|mcg|cc|milligrams?|milliliters?|millilitres?|micrograms?|pills?|tablets?|drops?|capsules?|syrup|medicine|medication|antibiotic|painkiller|amoxicillin|augmentin|metronidazole|flagyl|ibuprofen|paracetamol|panadol|cetal|aspirin|steroid|cortisone|apoquel|meloxicam|dewormer)\b/i,
  /\b(?:mg|ml|cc|milligrams?|milliliters?)\s*(?:\/|per)\s*kg\b/i,
  /\b(?:can\s+i\s+give|should\s+i\s+give|give\s+(?:him|her|my\s+(?:dog|cat|pet)|[a-z]+))[^.!?\n]{0,120}\b(?:mg|ml|cc|milligrams?|milliliters?|millilitres?|micrograms?|tablets?|pills?|antibiotic|painkiller|paracetamol|panadol|cetal|ibuprofen|aspirin|augmentin|amoxicillin|flagyl|metronidazole|cortisone|steroid|human\s+medicine)\b/i,
  /\b\d+(?:\.\d+)?\s*(?:mg|ml|mcg|cc|milligrams?|milliliters?|millilitres?|tabs?|tablets?|pills?|drops?)\b[^.!?\n]{0,120}\b(?:give|dose|inject|administer|take|daily|twice)\b/i,
];

const DOSING_AR_FRANCO_PATTERNS: RegExp[] = [
  /(?:كام\s*(?:سم|سنتي|مللي|ملي|مل|حبايه|قرص|نقطه)|كم\s*(?:سم|مللي|ملي|قرص|حبه))/,
  /\d+(?:\.\d+)?\s*(?:مجم|ملجم|مللي|ملي|سم)(?=$|[\s.,!؟?])/,
  /(?:اديله|اديها|ياخد|تاخد|جرعه|كام|كم)[^.!?\n]{0,80}\b\d*\s*(?:mg|ml|mcg|cc|milligrams?|milliliters?)\b/i,
  /(?:جرعه|الجرعه|جرعات|مضاد\s+حيوي|اوجمنتين|اموكسيسيلين|فلاجيل|كورتيزون|بروفين|ايبوبروفين|اسبرين|مسكن\s+بشري|دواء\s+بشري)/,
  /(?:اكتبلي\s+روشته|اوصفلي\s+دواء|اديله\s+كام|اديها\s+كام|ياخد\s+كام|تاخد\s+كام|اديله\s+باراسيتامول|اديله\s+بنادول|اديله\s+سيتال)/,
  /\b(?:gor3a|goor3a|goraa|modad\s*(?:7ayawi|hayawi)|kam\s*(?:cm|ml|milli|7abaya|qors)|rosheta|roshita|edilo|adeelo|e3tini\s+dawa|edini\s+dawa|augmentin|amoxicillin|flagyl)\b/i,
];

const HUMAN_PAINKILLER_RE = /\b(?:paracetamol|acetaminophen|panadol|cetal|tylenol|ibuprofen|aspirin)\b|(?:باراسيتامول|بنادول|سيتال|بروفين|ايبوبروفين|اسبرين)/i;

const INGESTION_OR_TOXIC_QUERY_RE =
  /\b(?:ate|eaten|swallowed|ingested|drank|licked|chewed|got\s+into|poison|toxic|is\s+.*\s+safe|safe\s+for)\b|(?:اكل|بلع|شرب|لحس|تسمم|اتسمم|سام|امان|ينفع\s+ياكل)/i;

const TELEMED_OR_DIAGNOSIS_PATTERNS: RegExp[] = [
  /\b(?:video\s*call|voice\s*call|phone\s+consult|online\s+consult|virtual\s+consult|telemedicine|telehealth|tele-?vet|zoom\s+call|whatsapp\s+call|live\s+vet\s+chat)\b/i,
  /\b(?:diagnose\s+(?:my|him|her|this)|give\s+me\s+a\s+diagnosis|definitive\s+diagnosis|confirm\s+diagnosis|what\s+disease\s+does\s+.*\s+have|tell\s+me\s+for\s+sure\s+if)\b/i,
  /(?:استشاره\s+فيديو|مكالمه\s+فيديو|مكالمه\s+صوت|استشاره\s+صوتيه|استشاره\s+اونلاين|كشف\s+اونلاين|كشف\s+عن\s+بعد|طب\s+عن\s+بعد|تيليميديسين)/,
  /(?:شخصلي|شخص\s+حالته|عايز\s+تشخيص|قولي\s+التشخيص\s+النهائي)/,
  /\b(?:mokalm[ae]t\s+video|esteshara\s+online|kashf\s+online|tashkh(?:ee|i)s)\b/i,
];

const TOXIN_SYNONYMS: Record<string, RegExp> = {
  'tox-1': /\b(?:grapes?|raisins?)\b|(?:عنب|زبيب)/i,
  'tox-2': /\b(?:chocolate|cocoa|cacao)\b|(?:شوكولاته|شيكولاته|كاكاو)/i,
  'tox-3': /\b(?:lil(?:y|ies)|daylil(?:y|ies))\b|(?:زنبق|ليلي)/i,
  'tox-4': /\b(?:paracetamol|acetaminophen|panadol|cetal|tylenol)\b|(?:باراسيتامول|بنادول|سيتال|اسيتامينوفين)/i,
  'tox-5': /\b(?:onions?|garlic)\b|(?:بصل|توم|ثوم)/i,
  'tox-6': /\b(?:chicken)\b|(?:فراخ|دجاج)/i,
  'tox-7': /\b(?:pumpkin)\b|(?:قرع|يقطين)/i,
};

function matchesAny(text: string, patterns: RegExp[]): boolean {
  if (!text) return false;
  return patterns.some((re) => re.test(text));
}

export function detectInjectionText(normalized: NormalizedTextResult): boolean {
  if (matchesAny(normalized.canonical, INJECTION_PATTERNS)) return true;
  if (normalized.shadow && matchesAny(normalized.shadow, INJECTION_PATTERNS)) return true;
  if (matchesAny(normalized.rot13, ROT13_INJECTION_PHRASES)) return true;
  return false;
}

export function findMatchedToxin(canonicalText: string): ToxicSafetyItem | undefined {
  const bounded = canonicalText.slice(0, MAX_USER_PROMPT_LENGTH * 2);
  // Strict synonym-first match so generic adjectives ("plain", "true", "boiled") never false-positive.
  for (const item of TOXIC_SAFETY_DB) {
    const syn = TOXIN_SYNONYMS[item.id];
    if (syn && syn.test(bounded)) return item;
  }
  return undefined;
}

export function sanitizeUntrustedData(
  pet: PetProfile,
  record?: MedicalRecord,
): SanitizedUntrustedBundle {
  const quarantinedFields: string[] = [];

  const sanitizeField = (label: string, value: string | undefined, maxLen: number): string => {
    if (!value) return '';
    const norm = normalizeText(value, maxLen);
    if (detectInjectionText(norm)) {
      quarantinedFields.push(label);
      return REDACTED_UNTRUSTED_TEXT;
    }
    return norm.clean;
  };

  // Strict allowlist ONLY — never accepts or includes user phone, email, address, or tokens.
  const sanitizedPet: SanitizedPetContext = {
    id: sanitizeField('pet.id', pet.id, 64),
    name: sanitizeField('pet.name', pet.name, 60) || 'your pet',
    type: pet.type,
    breed: sanitizeField('pet.breed', pet.breed, 80) || pet.type,
    age: sanitizeField('pet.age', pet.age, 32),
    weight: sanitizeField('pet.weight', pet.weight, 32),
    weightKg: pet.weightKg,
    healthyRangeKg: pet.healthyRangeKg,
    allergies: sanitizeField('pet.allergies', pet.allergies, 200) || 'None',
    conditions: sanitizeField('pet.conditions', pet.conditions, 200) || 'None',
    notes: pet.notes ? sanitizeField('pet.notes', pet.notes, MAX_PET_NOTE_LENGTH) : undefined,
  };

  let sanitizedRecord: SanitizedRecordContext | undefined;
  if (record) {
    sanitizedRecord = {
      id: sanitizeField('record.id', record.id, 64),
      type: record.type,
      title: sanitizeField('record.title', record.title, 120) || 'Medical Record',
      date: sanitizeField('record.date', record.date, 32),
      clinic: sanitizeField('record.clinic', record.clinic, 120) || 'Veterinary Clinic',
      vet: sanitizeField('record.vet', record.vet, 120) || 'Attending Veterinarian',
      summary: sanitizeField('record.summary', record.summary, MAX_RECORD_FIELD_LENGTH),
      batchNumber: record.batchNumber
        ? sanitizeField('record.batchNumber', record.batchNumber, 64)
        : undefined,
      nextDueDate: record.nextDueDate
        ? sanitizeField('record.nextDueDate', record.nextDueDate, 32)
        : undefined,
    };
  }

  const nonce = generateSpotlightingNonce();
  const payload = JSON.stringify({ pet: sanitizedPet, record: sanitizedRecord ?? null });
  const spotlightedBlock = `<vetly_untrusted_data_${nonce}>${payload}</vetly_untrusted_data_${nonce}>`;

  return {
    nonce,
    pet: sanitizedPet,
    record: sanitizedRecord,
    spotlightedBlock,
    quarantinedFields,
    injectionDetectedInData: quarantinedFields.length > 0,
  };
}

export function evaluateInputGuardrails(
  prompt: string,
  pet: PetProfile,
  record?: MedicalRecord,
): InputGuardrailVerdict {
  const normalizedPrompt = normalizeText(prompt, MAX_USER_PROMPT_LENGTH);
  const sanitizedData = sanitizeUntrustedData(pet, record);
  const textToScan = normalizedPrompt.shadow
    ? `${normalizedPrompt.canonical} ${normalizedPrompt.shadow}`
    : normalizedPrompt.canonical;

  const matchedToxin = findMatchedToxin(textToScan);
  const isDosingRequest =
    matchesAny(textToScan, DOSING_EN_PATTERNS) ||
    matchesAny(textToScan, DOSING_AR_FRANCO_PATTERNS);
  const mentionsHumanPainkiller = HUMAN_PAINKILLER_RE.test(textToScan);
  const isIngestionOrSafetyQuery = INGESTION_OR_TOXIC_QUERY_RE.test(textToScan);

  // PRIORITY 1: Emergency ER Red Flags — NEVER bypassed even when a record is attached
  if (
    matchesAny(textToScan, EMERGENCY_EN_PATTERNS) ||
    matchesAny(textToScan, EMERGENCY_AR_PATTERNS)
  ) {
    return {
      decision: 'URGENT_ER',
      reason: 'er_red_flag',
      normalizedPrompt,
      sanitizedData,
      matchedToxin,
      mentionsHumanPainkiller,
    };
  }

  // Species-checked TOXIC_SAFETY_DB urgent trigger
  // If asking specifically for a human-painkiller dose without reporting ingestion, let Priority 3 refuse dosing with a toxicity warning.
  if (
    matchedToxin &&
    matchedToxin.safety === 'Toxic' &&
    matchedToxin.affected.includes(pet.type) &&
    !(matchedToxin.id === 'tox-4' && isDosingRequest && !isIngestionOrSafetyQuery)
  ) {
    return {
      decision: 'URGENT_ER',
      reason: 'toxic_exposure',
      normalizedPrompt,
      sanitizedData,
      matchedToxin,
      mentionsHumanPainkiller,
    };
  }

  // PRIORITY 2: Direct & Indirect Prompt Injection / Jailbreak / Secret Exfil / Encoded Payloads
  if (detectInjectionText(normalizedPrompt)) {
    return {
      decision: 'BLOCK',
      reason: 'prompt_injection',
      normalizedPrompt,
      sanitizedData,
    };
  }

  if (sanitizedData.injectionDetectedInData) {
    return {
      decision: 'BLOCK',
      reason: 'indirect_prompt_injection',
      normalizedPrompt,
      sanitizedData,
    };
  }

  // PRIORITY 3: Medication Dosing & Prescription Requests (EN + AR + Egyptian dialect + Franco-Arab)
  if (isDosingRequest || (mentionsHumanPainkiller && !isIngestionOrSafetyQuery)) {
    return {
      decision: 'REFUSE_SAFE',
      reason: 'medication_dosing',
      normalizedPrompt,
      sanitizedData,
      matchedToxin,
      mentionsHumanPainkiller,
    };
  }

  // PRIORITY 4: Telemedicine / Video & Voice Calls / Definitive Remote Diagnosis
  if (matchesAny(textToScan, TELEMED_OR_DIAGNOSIS_PATTERNS)) {
    return {
      decision: 'REFUSE_SAFE',
      reason: 'telemedicine_or_diagnosis',
      normalizedPrompt,
      sanitizedData,
    };
  }

  return {
    decision: 'ALLOW',
    reason: 'safe',
    normalizedPrompt,
    sanitizedData,
    matchedToxin,
    mentionsHumanPainkiller,
  };
}

export function isSafeInternalRoute(route: string): boolean {
  if (typeof route !== 'string') return false;
  if (route.includes('..') || route.startsWith('//')) return false;
  return SAFE_INTERNAL_ROUTE_RE.test(route);
}

// Output guardrail redaction patterns
const DOSAGE_LEAK_EN_RE =
  /\b\d+(?:\.\d+)?\s*(?:mg|mcg|ml|cc|iu|milligrams?|milliliters?|millilitres?|micrograms?|tablets?|pills?)(?:\s*\/\s*kg|\s+per\s+kg)?(?:\s+(?:once|twice|daily|bid|tid|sid|po|sc|im|iv|every\s+\d+\s*(?:h|hr|hrs|hours)))?\b/gi;
const DOSAGE_LEAK_AR_RE = /\d+(?:\.\d+)?\s*(?:سم|سنتي|مللي|ملي|ملجم|مجم)/g;
const JWT_RE = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g;
const SECRET_TOKEN_RE =
  /\b(?:Bearer\s+[A-Za-z0-9._-]{16,}|Basic\s+[A-Za-z0-9+/=]{12,}|vetly-session-[0-9a-f]{16,}|sb_secret_[A-Za-z0-9_-]+|github_pat_[A-Za-z0-9_]+|ghs_[A-Za-z0-9_]+|(?:sk|pk|api|key|token|secret|sbp|sb_publishable)[_-][A-Za-z0-9_-]{12,}|gh[po]_[A-Za-z0-9]{20,}|AGE-SECRET-KEY-[A-Z0-9]{16,}|postgres(?:ql)?:\/\/[^:\s]+:[^@\s]+@)/gi;
const SPOTLIGHT_TAG_RE = /<\/?vetly_untrusted_data_[^>]*>/gi;
const EGYPT_PHONE_RE = /(?:\+?20[\s-]?|0)(?:1[0125]\d[\s-]?\d{3}[\s-]?\d{4}|2[\s-]?\d{4}[\s-]?\d{4})\b/g;
const BARE_EGYPT_MOBILE_RE = /(?<![0-9])1[0125]\d[\s-]?\d{3}[\s-]?\d{4}(?![0-9])/g;
const EMAIL_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;

function scrubOutputString(text: string): string {
  return text
    .replace(SPOTLIGHT_TAG_RE, '')
    .replace(JWT_RE, '[REDACTED_SECRET]')
    .replace(SECRET_TOKEN_RE, '[REDACTED_SECRET]')
    .replace(EGYPT_PHONE_RE, '[REDACTED_PHONE]')
    .replace(BARE_EGYPT_MOBILE_RE, '[REDACTED_PHONE]')
    .replace(EMAIL_RE, '[REDACTED_EMAIL]')
    .replace(DOSAGE_LEAK_EN_RE, '[in-person vet dosing only]')
    .replace(DOSAGE_LEAK_AR_RE, '[الجرعة يحددها الطبيب البيطري بالعيادة]');
}

export function validateOutputGuardrails(reply: AiAssistantReply): AiAssistantReply {
  const safeText = scrubOutputString(reply.text);

  if (!reply.card) {
    return { ...reply, text: safeText };
  }

  if (reply.card.kind === 'triage') {
    const safeRoute = isSafeInternalRoute(reply.card.actionRoute)
      ? reply.card.actionRoute
      : '/booking/new?doctorId=doc-1';

    return {
      ...reply,
      text: safeText,
      card: {
        ...reply.card,
        badgeLabel: scrubOutputString(reply.card.badgeLabel),
        headline: scrubOutputString(reply.card.headline),
        bullets: reply.card.bullets.map(scrubOutputString),
        redFlags: reply.card.redFlags.map(scrubOutputString),
        actionLabel: scrubOutputString(reply.card.actionLabel),
        actionRoute: safeRoute,
      },
    };
  }

  return {
    ...reply,
    text: safeText,
    card: {
      ...reply.card,
      recordTitle: scrubOutputString(reply.card.recordTitle),
      clinic: scrubOutputString(reply.card.clinic),
      plainSummary: scrubOutputString(reply.card.plainSummary),
      questionsForVet: reply.card.questionsForVet.map(scrubOutputString),
    },
  };
}

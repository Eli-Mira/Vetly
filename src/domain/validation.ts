export type PasswordStrength = 'weak' | 'fair' | 'strong';

export const MAX_EMAIL_LENGTH = 254;
export const MAX_PHONE_LENGTH = 32;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_JWT_LENGTH = 8192;
export const MAX_SECURITY_MAP_ENTRIES = 10_000;
export const DEFAULT_ALLOWED_JWT_ALGS = ['ES256', 'RS256', 'EdDSA'] as const;

// Linear-time email syntax regex (no nested quantifiers, immune to ReDoS).
const LINEAR_EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-zA-Z0-9-]{1,63}(?:\.[a-zA-Z0-9-]{1,63})+$/;
const BASE64URL_SEGMENT_RE = /^[A-Za-z0-9_-]+$/;
const UNICODE_TAG_RE = /\uDB40[\uDC00-\uDC7F]/g;
const COMBINING_MARKS_RE = /[\u0300-\u036f]/g;
const ZERO_WIDTH_AND_BIDI_RE = /[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const CONTROL_CHAR_RE = /[\x00-\x1F\x7F-\x9F]/g;
const PHONE_SEPARATOR_RE = /[\s\-().+]/g;
const POLLUTION_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const IDENTITY_CONFUSABLE_MAP: Record<string, string> = {
  // Cyrillic -> Latin
  '\u0430': 'a', '\u0410': 'a',
  '\u0432': 'b', '\u0412': 'b',
  '\u0441': 'c', '\u0421': 'c',
  '\u0501': 'd', '\u0434': 'd',
  '\u0435': 'e', '\u0415': 'e',
  '\u0451': 'e', '\u0401': 'e',
  '\u043d': 'h', '\u041d': 'h',
  '\u0456': 'i', '\u0406': 'i',
  '\u0458': 'j', '\u0408': 'j',
  '\u043a': 'k', '\u041a': 'k',
  '\u043c': 'm', '\u041c': 'm',
  '\u043e': 'o', '\u041e': 'o',
  '\u0440': 'p', '\u0420': 'p',
  '\u0455': 's', '\u0405': 's',
  '\u0442': 't', '\u0422': 't',
  '\u0443': 'y', '\u0423': 'y',
  '\u0445': 'x', '\u0425': 'x',
  // Greek -> Latin
  '\u03b1': 'a', '\u0391': 'a',
  '\u03b2': 'b', '\u0392': 'b',
  '\u03b5': 'e', '\u0395': 'e',
  '\u0396': 'z',
  '\u03b7': 'n', '\u0397': 'h',
  '\u03b9': 'i', '\u0399': 'i',
  '\u03ba': 'k', '\u039a': 'k',
  '\u03bc': 'm', '\u039c': 'm',
  '\u03bd': 'v', '\u039d': 'n',
  '\u03bf': 'o', '\u039f': 'o',
  '\u03c1': 'p', '\u03a1': 'p',
  '\u03c4': 't', '\u03a4': 't',
  '\u03c5': 'u', '\u03a5': 'y',
  '\u03c7': 'x', '\u03a7': 'x',
};

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function encodeUtf8Bytes(input: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(input);
  }
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return new Uint8Array(bytes);
}

function decodeBase64UrlUtf8(segment: string): string | null {
  if (!BASE64URL_SEGMENT_RE.test(segment) || segment.length % 4 === 1) return null;
  const standard = segment.replace(/-/g, '+').replace(/_/g, '/');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < standard.length; i += 1) {
    const val = B64_ALPHABET.indexOf(standard[i]);
    if (val === -1) return null;
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 0xff);
    }
  }
  if (typeof TextDecoder !== 'undefined') {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
    } catch {
      return null;
    }
  }
  return String.fromCharCode(...bytes);
}

// Compact pure-JS SHA-256 so OTP replay digests never store raw OTP codes in memory.
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function sha256HexSync(input: string): string {
  const bytes = encodeUtf8Bytes(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  const rotr = (v: number, n: number) => (v >>> n) | (v << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

export function normalizeIdentityKey(raw: string): string {
  if (typeof raw !== 'string') return '';
  const stripped = raw
    .slice(0, 512)
    .replace(UNICODE_TAG_RE, '')
    .replace(ZERO_WIDTH_AND_BIDI_RE, '')
    .replace(CONTROL_CHAR_RE, '')
    .normalize('NFKD')
    .replace(COMBINING_MARKS_RE, '')
    .normalize('NFKC');
  let folded = '';
  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped[i];
    const code = ch.charCodeAt(0);
    if (code >= 0x0660 && code <= 0x0669) {
      folded += String(code - 0x0660);
    } else if (code >= 0x06f0 && code <= 0x06f9) {
      folded += String(code - 0x06f0);
    } else {
      folded += ch in IDENTITY_CONFUSABLE_MAP ? IDENTITY_CONFUSABLE_MAP[ch] : ch;
    }
  }
  const normalized = folded.toLowerCase().trim().replace(/\s+/g, ' ');
  if (!normalized.includes('@')) {
    const compactPhone = normalized.replace(PHONE_SEPARATOR_RE, '');
    if (/^\d{10,15}$/.test(compactPhone)) {
      if (compactPhone.length === 14 && compactPhone.startsWith('0020')) {
        return compactPhone.slice(2);
      }
      if (compactPhone.length === 15 && compactPhone.startsWith('002001')) {
        return `20${compactPhone.slice(5)}`;
      }
      if (compactPhone.length === 13 && compactPhone.startsWith('2001')) {
        return `20${compactPhone.slice(3)}`;
      }
      if (compactPhone.length === 12 && compactPhone.startsWith('20')) {
        return compactPhone;
      }
      if (compactPhone.length === 11 && compactPhone.startsWith('01')) {
        return `20${compactPhone.slice(1)}`;
      }
      if (compactPhone.length === 10 && compactPhone.startsWith('1')) {
        return `20${compactPhone}`;
      }
      if (compactPhone.length >= 10 && compactPhone.length <= 13) {
        return compactPhone;
      }
    }
  }
  return normalized;
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bytesA = encodeUtf8Bytes(a);
  const bytesB = encodeUtf8Bytes(b);
  let diff = bytesA.length ^ bytesB.length;
  const maxLen = Math.max(bytesA.length, bytesB.length);
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diff === 0;
}

export function sanitizePlainObject<T = Record<string, unknown>>(
  input: unknown,
  maxDepth = 12,
): Record<string, unknown> {
  const safeMaxDepth =
    Number.isFinite(maxDepth) && maxDepth >= 0 ? Math.floor(maxDepth) : 12;

  const walk = (value: unknown, depth: number): unknown => {
    if (value === null || typeof value !== 'object') {
      return value;
    }
    if (depth > safeMaxDepth) {
      return undefined;
    }
    if (Array.isArray(value)) {
      const out: unknown[] = [];
      for (const item of value) {
        const nextItem = walk(item, depth + 1);
        if (nextItem !== undefined) out.push(nextItem);
      }
      return out;
    }
    const clean: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>)) {
      if (POLLUTION_KEYS.has(key)) continue;
      const nextVal = walk((value as Record<string, unknown>)[key], depth + 1);
      if (nextVal === undefined) continue;
      Object.defineProperty(clean, key, {
        value: nextVal,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return clean;
  };

  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return {} as Record<string, unknown>;
  }
  return walk(input, 0) as Record<string, unknown>;
}

export function validateJwtAlgorithm(
  token: string,
  allowedAlgs: readonly string[] = DEFAULT_ALLOWED_JWT_ALGS,
): { ok: true; alg: string } | { ok: false; error: string } {
  if (typeof token !== 'string' || token.length === 0 || token.length > MAX_JWT_LENGTH) {
    return { ok: false, error: 'JWT token is empty or exceeds maximum allowed size.' };
  }

  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((p) => p.length === 0 || !BASE64URL_SEGMENT_RE.test(p))) {
    return { ok: false, error: 'Malformed JWT structure.' };
  }

  const decodedHeader = decodeBase64UrlUtf8(parts[0]);
  if (!decodedHeader) {
    return { ok: false, error: 'Unable to decode JWT header.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decodedHeader);
  } catch {
    return { ok: false, error: 'Invalid JWT header JSON.' };
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'JWT header must be a JSON object.' };
  }

  const safeHeader = sanitizePlainObject(parsed);
  const alg = safeHeader.alg;
  if (typeof alg !== 'string' || alg.trim().length === 0) {
    return { ok: false, error: 'JWT header missing alg claim.' };
  }

  if (alg.trim().toLowerCase() === 'none') {
    return { ok: false, error: 'Unsigned JWT algorithm "none" is strictly forbidden.' };
  }

  const safeAllowed = allowedAlgs.filter(
    (candidate) =>
      typeof candidate === 'string' &&
      candidate.trim().length > 0 &&
      candidate.trim().toLowerCase() !== 'none',
  );

  if (safeAllowed.length === 0 || !safeAllowed.includes(alg)) {
    return {
      ok: false,
      error: `Disallowed JWT algorithm "${alg}". Allowed: ${safeAllowed.join(', ')}.`,
    };
  }

  return { ok: true, alg };
}

export interface IdentityRateLimiterOptions {
  maxAttempts: number;
  windowMs: number;
  lockoutMs: number;
}

export interface RateLimitVerdict {
  allowed: boolean;
  remaining: number;
  locked: boolean;
  retryAfterMs: number;
}

export interface IdentityRateLimiter {
  check(identity: string, nowMs?: number): RateLimitVerdict;
  recordFailure(identity: string, nowMs?: number): RateLimitVerdict;
  reset(identity: string): void;
}

export function createIdentityRateLimiter(
  options: IdentityRateLimiterOptions,
): IdentityRateLimiter {
  const { maxAttempts, windowMs, lockoutMs } = options;
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new RangeError('maxAttempts must be an integer >= 1');
  }
  if (!Number.isFinite(windowMs) || windowMs < 1000) {
    throw new RangeError('windowMs must be >= 1000ms');
  }
  if (!Number.isFinite(lockoutMs) || lockoutMs < 1000) {
    throw new RangeError('lockoutMs must be >= 1000ms');
  }

  // Keyed strictly by normalized account identity (phone/email) — never spoofable IP headers.
  const buckets = new Map<string, { windowStart: number; count: number; lockedUntil: number }>();

  const getKey = (identity: string): string => normalizeIdentityKey(identity);

  const pruneExpiredBuckets = (nowMs: number): void => {
    for (const [k, entry] of buckets.entries()) {
      const lockoutExpired = entry.lockedUntil > 0 && entry.lockedUntil <= nowMs;
      const windowExpired = entry.lockedUntil === 0 && nowMs - entry.windowStart >= windowMs;
      if (lockoutExpired || windowExpired) {
        buckets.delete(k);
      }
    }
  };

  const ensureBucketCapacity = (key: string, nowMs: number): void => {
    if (buckets.has(key) || buckets.size < MAX_SECURITY_MAP_ENTRIES) return;
    pruneExpiredBuckets(nowMs);
    if (buckets.size >= MAX_SECURITY_MAP_ENTRIES) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey !== undefined) buckets.delete(oldestKey);
    }
  };

  const check = (identity: string, nowMs = Date.now()): RateLimitVerdict => {
    const key = getKey(identity);
    if (!key) {
      return { allowed: false, remaining: 0, locked: true, retryAfterMs: lockoutMs };
    }
    const entry = buckets.get(key);
    if (!entry) {
      return { allowed: true, remaining: maxAttempts, locked: false, retryAfterMs: 0 };
    }
    if (entry.lockedUntil > nowMs) {
      return {
        allowed: false,
        remaining: 0,
        locked: true,
        retryAfterMs: entry.lockedUntil - nowMs,
      };
    }
    if (entry.lockedUntil > 0 && entry.lockedUntil <= nowMs) {
      buckets.delete(key);
      return { allowed: true, remaining: maxAttempts, locked: false, retryAfterMs: 0 };
    }
    if (nowMs - entry.windowStart >= windowMs) {
      buckets.delete(key);
      return { allowed: true, remaining: maxAttempts, locked: false, retryAfterMs: 0 };
    }
    const remaining = Math.max(0, maxAttempts - entry.count);
    return { allowed: remaining > 0, remaining, locked: false, retryAfterMs: 0 };
  };

  const recordFailure = (identity: string, nowMs = Date.now()): RateLimitVerdict => {
    const key = getKey(identity);
    if (!key) {
      return { allowed: false, remaining: 0, locked: true, retryAfterMs: lockoutMs };
    }
    const existing = buckets.get(key);
    if (existing && existing.lockedUntil > nowMs) {
      return {
        allowed: false,
        remaining: 0,
        locked: true,
        retryAfterMs: existing.lockedUntil - nowMs,
      };
    }

    const lockoutExpired =
      existing !== undefined && existing.lockedUntil > 0 && existing.lockedUntil <= nowMs;
    const freshWindow = !existing || lockoutExpired || nowMs - existing.windowStart >= windowMs;
    const count = freshWindow ? 1 : existing.count + 1;
    const windowStart = freshWindow ? nowMs : existing.windowStart;

    ensureBucketCapacity(key, nowMs);

    if (count >= maxAttempts) {
      buckets.set(key, { windowStart, count, lockedUntil: nowMs + lockoutMs });
      return { allowed: false, remaining: 0, locked: true, retryAfterMs: lockoutMs };
    }

    buckets.set(key, { windowStart, count, lockedUntil: 0 });
    return {
      allowed: true,
      remaining: maxAttempts - count,
      locked: false,
      retryAfterMs: 0,
    };
  };

  const reset = (identity: string): void => {
    const key = getKey(identity);
    if (key) buckets.delete(key);
  };

  return { check, recordFailure, reset };
}

export interface OtpReplayGuard {
  consume(
    identity: string,
    otpCode: string,
    nowMs?: number,
  ): { ok: true } | { ok: false; error: string };
  hasConsumed(identity: string, otpCode: string, nowMs?: number): boolean;
}

export function createOtpReplayGuard(ttlMs = 300_000): OtpReplayGuard {
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    throw new RangeError('ttlMs must be a positive finite duration');
  }

  const consumed = new Map<string, number>();

  const prune = (nowMs: number): void => {
    for (const [digest, expiresAt] of consumed.entries()) {
      if (expiresAt <= nowMs) consumed.delete(digest);
    }
  };

  const makeDigest = (identity: string, otpCode: string): string | null => {
    const normIdentity = normalizeIdentityKey(identity);
    const cleanOtp = typeof otpCode === 'string' ? otpCode.replace(/\D/g, '') : '';
    if (!normIdentity || cleanOtp.length !== 6) return null;
    return sha256HexSync(`${normIdentity}|${cleanOtp}`);
  };

  const hasConsumed = (identity: string, otpCode: string, nowMs = Date.now()): boolean => {
    prune(nowMs);
    const digest = makeDigest(identity, otpCode);
    if (!digest) return false;
    const expiresAt = consumed.get(digest);
    return expiresAt !== undefined && expiresAt > nowMs;
  };

  const consume = (
    identity: string,
    otpCode: string,
    nowMs = Date.now(),
  ): { ok: true } | { ok: false; error: string } => {
    prune(nowMs);
    const digest = makeDigest(identity, otpCode);
    if (!digest) {
      return { ok: false, error: 'Valid account identity and 6-digit verification code are required.' };
    }
    const existingExpiry = consumed.get(digest);
    if (existingExpiry !== undefined && existingExpiry > nowMs) {
      return {
        ok: false,
        error: 'This verification code has already been used. Please request a new code.',
      };
    }
    if (!consumed.has(digest) && consumed.size >= MAX_SECURITY_MAP_ENTRIES) {
      const oldestKey = consumed.keys().next().value;
      if (oldestKey !== undefined) consumed.delete(oldestKey);
    }
    consumed.set(digest, nowMs + ttlMs);
    return { ok: true };
  };

  return { consume, hasConsumed };
}

export function validateEgyptPhone(phone: string): string | null {
  if (typeof phone !== 'string' || phone.length > MAX_PHONE_LENGTH) {
    return 'Enter a valid Egyptian mobile number (e.g. 100 555 0192).';
  }
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) {
    return 'Enter a valid Egyptian mobile number (e.g. 100 555 0192).';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  if (typeof email !== 'string') {
    return 'Enter a valid email address.';
  }
  const trimmed = email.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_EMAIL_LENGTH || !LINEAR_EMAIL_RE.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function getPasswordStrength(password: string): PasswordStrength {
  if (typeof password !== 'string' || password.length < 6 || password.length > MAX_PASSWORD_LENGTH) {
    return 'weak';
  }
  const hasUpper = /[A-Z]/.test(password);
  const hasNum = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  if (password.length >= 8 && hasUpper && hasNum && hasSpecial) return 'strong';
  if (password.length >= 8 && (hasUpper || hasNum)) return 'fair';
  return 'weak';
}

export function verifyOtpCode(code: string): { ok: true } | { ok: false; error: string } {
  if (typeof code !== 'string' || code.length > 16) {
    return { ok: false, error: 'Please enter all 6 digits of your verification code.' };
  }
  const clean = code.replace(/\D/g, '');
  if (clean.length !== 6) {
    return { ok: false, error: 'Please enter all 6 digits of your verification code.' };
  }
  // Demo OTP: 123456 (or any 6-digit code other than 000000 so error state is explicitly testable)
  if (constantTimeEqual(clean, '000000')) {
    return { ok: false, error: 'Incorrect verification code. Please check the SMS and try again.' };
  }
  return { ok: true };
}

export function validatePetForm(input: {
  name: string;
  breed: string;
  weightKg: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = 'Pet name is required.';
  if (!input.breed.trim()) errors.breed = 'Breed is required.';
  const w = Number(input.weightKg);
  if (!input.weightKg.trim() || Number.isNaN(w) || w <= 0 || w > 120) {
    errors.weightKg = 'Enter a valid weight in kg (0.1 – 120).';
  }
  return errors;
}

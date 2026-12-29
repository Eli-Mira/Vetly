export type MonitoringLogLevel = 'error' | 'warn' | 'security';

export interface StructuredLogEvent {
  timestamp: string;
  level: MonitoringLogLevel;
  code: string;
  message: string;
  context: Record<string, unknown>;
}

export interface LogErrorInput {
  level?: MonitoringLogLevel;
  code: string;
  message: string;
  error?: unknown;
  context?: Record<string, unknown>;
  sink?: (event: StructuredLogEvent) => void;
}

export interface ErrorSpikeAlert {
  count: number;
  windowMs: number;
  threshold: number;
  triggeredAt: string;
  latestCode: string;
}

export interface SpikeCheckInput {
  code: string;
  nowMs?: number;
  windowMs?: number;
  threshold?: number;
  onSpike?: (alert: ErrorSpikeAlert) => void;
}

export interface SpikeCheckResult {
  countInWindow: number;
  spikeTriggered: boolean;
  alert?: ErrorSpikeAlert;
}

export const DEFAULT_SPIKE_THRESHOLD = 5;
export const DEFAULT_SPIKE_WINDOW_MS = 60_000;

const JWT_RE = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g;
const SECRET_RE =
  /\b(?:Bearer\s+[A-Za-z0-9._-]{16,}|Basic\s+[A-Za-z0-9+/=]{12,}|vetly-session-[0-9a-f]{16,}|sb_secret_[A-Za-z0-9_-]+|github_pat_[A-Za-z0-9_]+|ghs_[A-Za-z0-9_]+|(?:sk|pk|api|key|token|secret|sbp|sb_publishable)[_-][A-Za-z0-9_-]{12,}|gh[po]_[A-Za-z0-9]{20,}|AGE-SECRET-KEY-[A-Z0-9]{16,}|postgres(?:ql)?:\/\/[^:\s]+:[^@\s]+@)/gi;
const EGYPT_PHONE_RE =
  /(?:\+?20[\s-]?|0)(?:1[0125]\d[\s-]?\d{3}[\s-]?\d{4}|2[\s-]?\d{4}[\s-]?\d{4})\b/g;
const BARE_EGYPT_MOBILE_RE = /(?<![0-9])1[0125]\d[\s-]?\d{3}[\s-]?\d{4}(?![0-9])/g;
const INTL_PHONE_RE = /\+\d{1,3}[\s-]?\d{3,4}[\s-]?\d{3,4}[\s-]?\d{2,4}\b/g;
const EMAIL_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;

const SENSITIVE_KEY_RE =
  /(?:password|passwd|secret|token|jwt|auth|cookie|session|apikey|api_key|phone|mobile|email|otp|pin|credit|card|address)/i;
const POLLUTION_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function scrubTelemetryText(input: string): string {
  if (typeof input !== 'string') return '';
  return input
    .slice(0, 1000)
    .replace(JWT_RE, '[REDACTED_SECRET]')
    .replace(SECRET_RE, '[REDACTED_SECRET]')
    .replace(EMAIL_RE, '[REDACTED_EMAIL]')
    .replace(EGYPT_PHONE_RE, '[REDACTED_PHONE]')
    .replace(BARE_EGYPT_MOBILE_RE, '[REDACTED_PHONE]')
    .replace(INTL_PHONE_RE, '[REDACTED_PHONE]');
}

export function scrubTelemetryMetadata(
  meta?: Record<string, unknown>,
  maxDepth = 5,
): Record<string, unknown> {
  const walk = (value: unknown, depth: number): unknown => {
    if (depth > maxDepth) return '[TRUNCATED]';
    if (typeof value === 'string') return scrubTelemetryText(value);
    if (value === null || typeof value === 'number' || typeof value === 'boolean') return value;
    if (Array.isArray(value)) return value.slice(0, 20).map((item) => walk(item, depth + 1));
    if (typeof value === 'object') {
      const clean: Record<string, unknown> = {};
      for (const key of Object.keys(value as Record<string, unknown>)) {
        if (POLLUTION_KEYS.has(key)) continue;
        if (SENSITIVE_KEY_RE.test(key)) {
          clean[key] = '[REDACTED]';
        } else {
          clean[key] = walk((value as Record<string, unknown>)[key], depth + 1);
        }
      }
      return clean;
    }
    return undefined;
  };

  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return {};
  return walk(meta, 0) as Record<string, unknown>;
}

export function logSecurityOrAppError(input: LogErrorInput): StructuredLogEvent {
  const errorDetail =
    input.error instanceof Error
      ? scrubTelemetryText(input.error.message)
      : typeof input.error === 'string'
        ? scrubTelemetryText(input.error)
        : undefined;

  const context = scrubTelemetryMetadata({
    ...(input.context ?? {}),
    ...(errorDetail ? { errorMessage: errorDetail } : {}),
  });

  const event: StructuredLogEvent = {
    timestamp: new Date().toISOString(),
    level: input.level ?? 'error',
    code: scrubTelemetryText(input.code).slice(0, 80) || 'UNKNOWN_ERROR',
    message: scrubTelemetryText(input.message),
    context,
  };

  if (typeof input.sink === 'function') {
    input.sink(event);
  }

  return event;
}

export function createErrorSpikeMonitor(options?: {
  threshold?: number;
  windowMs?: number;
  onSpike?: (alert: ErrorSpikeAlert) => void;
}) {
  const threshold = options?.threshold ?? DEFAULT_SPIKE_THRESHOLD;
  const windowMs = options?.windowMs ?? DEFAULT_SPIKE_WINDOW_MS;
  if (!Number.isInteger(threshold) || threshold < 1) {
    throw new RangeError('threshold must be an integer >= 1');
  }
  if (!Number.isFinite(windowMs) || windowMs < 1000) {
    throw new RangeError('windowMs must be >= 1000ms');
  }

  const timestamps: number[] = [];

  const record = (
    code: string,
    nowMs = Date.now(),
    onSpikeOverride?: (alert: ErrorSpikeAlert) => void,
  ): SpikeCheckResult => {
    const cutoff = nowMs - windowMs;
    while (timestamps.length > 0 && timestamps[0] <= cutoff) {
      timestamps.shift();
    }
    timestamps.push(nowMs);

    const countInWindow = timestamps.length;
    if (countInWindow >= threshold) {
      const alert: ErrorSpikeAlert = {
        count: countInWindow,
        windowMs,
        threshold,
        triggeredAt: new Date(nowMs).toISOString(),
        latestCode: scrubTelemetryText(code).slice(0, 80) || 'UNKNOWN_ERROR',
      };
      const cb = onSpikeOverride ?? options?.onSpike;
      if (typeof cb === 'function') cb(alert);
      return { countInWindow, spikeTriggered: true, alert };
    }

    return { countInWindow, spikeTriggered: false };
  };

  const reset = (): void => {
    timestamps.length = 0;
  };

  return { record, reset };
}

const defaultSpikeWindowTimestamps: number[] = [];

export function resetErrorSpikeWindow(): void {
  defaultSpikeWindowTimestamps.length = 0;
}

export function recordErrorAndCheckSpike(input: SpikeCheckInput): SpikeCheckResult {
  const nowMs = input.nowMs ?? Date.now();
  const windowMs = input.windowMs ?? DEFAULT_SPIKE_WINDOW_MS;
  const threshold = input.threshold ?? DEFAULT_SPIKE_THRESHOLD;

  if (!Number.isInteger(threshold) || threshold < 1) {
    throw new RangeError('threshold must be an integer >= 1');
  }
  if (!Number.isFinite(windowMs) || windowMs < 1000) {
    throw new RangeError('windowMs must be >= 1000ms');
  }

  const cutoff = nowMs - windowMs;
  while (
    defaultSpikeWindowTimestamps.length > 0 &&
    defaultSpikeWindowTimestamps[0] <= cutoff
  ) {
    defaultSpikeWindowTimestamps.shift();
  }
  defaultSpikeWindowTimestamps.push(nowMs);

  const countInWindow = defaultSpikeWindowTimestamps.length;
  if (countInWindow >= threshold) {
    const alert: ErrorSpikeAlert = {
      count: countInWindow,
      windowMs,
      threshold,
      triggeredAt: new Date(nowMs).toISOString(),
      latestCode: scrubTelemetryText(input.code).slice(0, 80) || 'UNKNOWN_ERROR',
    };
    if (typeof input.onSpike === 'function') {
      input.onSpike(alert);
    }
    return { countInWindow, spikeTriggered: true, alert };
  }

  return { countInWindow, spikeTriggered: false };
}

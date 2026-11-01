/**
 * Purpose: Deterministic KSA (Asia/Riyadh, UTC+03:00, zero DST) datetime conversion and formatting helpers independent of client OS timezone.
 * Reused In: DrawForm.tsx, admin/draws/page.tsx, lib/admin/format.ts, CmsFormLayout.tsx, admin/analytics/page.tsx, admin/broadcasts/page.tsx, DrawsArena.tsx, ConcludedDrawsList.tsx.
 * Key Inputs: ISO-8601 UTC/offset timestamps, HTML datetime-local strings (YYYY-MM-DDTHH:mm), Date instances, and active UI locale ('ar' | 'en').
 */

export const KSA_TIMEZONE = 'Asia/Riyadh' as const;
export const KSA_UTC_OFFSET = '+03:00' as const;
export const KSA_UTC_OFFSET_MS = 3 * 60 * 60 * 1000;

const EXPLICIT_TZ_SUFFIX_RE = /(?:Z|[+-]\d{2}:?\d{2})$/i;
const NAIVE_DATETIME_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/;

/**
 * Parse either an ISO-8601 timestamp (with Z / offset) OR a naive KSA wall-clock string
 * (such as HTML <input type="datetime-local"> "YYYY-MM-DDTHH:mm") into epoch milliseconds.
 * Never depends on the browser or server OS local timezone.
 */
export function parseKsaDateTimeToMs(
  input?: string | Date | number | null,
  fallbackMs?: number
): number {
  const safeFallback =
    typeof fallbackMs === 'number' && Number.isFinite(fallbackMs) ? fallbackMs : Date.now();

  if (input === null || input === undefined || input === '') {
    return safeFallback;
  }

  if (input instanceof Date) {
    const ms = input.getTime();
    return Number.isNaN(ms) ? safeFallback : ms;
  }

  if (typeof input === 'number') {
    return Number.isFinite(input) ? input : safeFallback;
  }

  const trimmed = String(input).trim();
  if (!trimmed) {
    return safeFallback;
  }

  if (!EXPLICIT_TZ_SUFFIX_RE.test(trimmed)) {
    const match = NAIVE_DATETIME_RE.exec(trimmed);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const hour = match[4] !== undefined ? Number(match[4]) : 0;
      const minute = match[5] !== undefined ? Number(match[5]) : 0;
      const second = match[6] !== undefined ? Number(match[6]) : 0;
      const millisecond = match[7] !== undefined ? Number(match[7].padEnd(3, '0')) : 0;

      const ksaAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, second, millisecond);
      if (!Number.isNaN(ksaAsUtcMs)) {
        return ksaAsUtcMs - KSA_UTC_OFFSET_MS;
      }
    }
  }

  const parsedMs = Date.parse(trimmed);
  return Number.isNaN(parsedMs) ? safeFallback : parsedMs;
}

/**
 * Format any timestamp/Date/naive-KSA string into an HTML <input type="datetime-local"> value
 * ("YYYY-MM-DDTHH:mm") strictly in KSA time (Asia/Riyadh, UTC+03:00).
 */
export function toKsaDateTimeInputValue(input?: string | Date | number | null): string {
  const utcMs = parseKsaDateTimeToMs(input);
  return new Date(utcMs + KSA_UTC_OFFSET_MS).toISOString().slice(0, 16);
}

/**
 * Convert an HTML <input type="datetime-local"> value interpreted as KSA wall-clock time
 * (Asia/Riyadh, UTC+03:00) into a canonical UTC ISO-8601 string ("YYYY-MM-DDTHH:mm:ss.sssZ").
 */
export function ksaDateTimeInputToIso(
  input?: string | Date | number | null,
  fallbackMs?: number
): string {
  const utcMs = parseKsaDateTimeToMs(input, fallbackMs);
  return new Date(utcMs).toISOString();
}

/**
 * Return "YYYY-MM-DD" in KSA time (Asia/Riyadh, UTC+03:00) for filenames and daily keys.
 */
export function formatKsaDateYmd(input?: string | Date | number | null): string {
  const utcMs = parseKsaDateTimeToMs(input);
  return new Date(utcMs + KSA_UTC_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Format a short localized date (e.g. "01 Nov 2026" or "01 Nov") in KSA time (Asia/Riyadh)
 * with zero country-name output (safe for public concluded draw cards under MASTER.md Law 4).
 */
export function formatKsaConcludedDate(
  isoString: string | null | undefined,
  includeYear = true
): string {
  if (!isoString) return '—';
  const ms = parseKsaDateTimeToMs(isoString, NaN);
  if (Number.isNaN(ms)) return isoString;

  return new Intl.DateTimeFormat('en-GB', {
    timeZone: KSA_TIMEZONE,
    calendar: 'gregory',
    numberingSystem: 'latn',
    day: '2-digit',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
  }).format(new Date(ms));
}

/**
 * Purpose: Admin currency (USD) and KSA-locked (Asia/Riyadh, UTC+03:00) Gregorian date/time formatting helpers.
 * Reused In: All Admin Dashboard tables, drawers, audit logs, payout queues, and draw schedule columns.
 * Key Inputs: Integer USD cents, ISO-8601 timestamps, and active UI locale ('ar' | 'en').
 */

import { KSA_TIMEZONE, parseKsaDateTimeToMs } from '../timezone';

export function formatUsd(cents: number): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

export function formatDate(isoString: string | null | undefined, locale = 'ar'): string {
  if (!isoString) return '—';
  try {
    const ms = parseKsaDateTimeToMs(isoString, NaN);
    if (Number.isNaN(ms)) return isoString;

    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en-US', {
      timeZone: KSA_TIMEZONE,
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return isoString;
  }
}

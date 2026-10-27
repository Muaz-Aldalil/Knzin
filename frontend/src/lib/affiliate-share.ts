'use client';

import { getReferralData } from '@/lib/referral-cookie';

/**
 * Resolve the current user's learner_code from localStorage (knzin_user) or fallback to active cookie.
 */
export function resolveActiveSharerReferralCode(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const rawUser = window.localStorage.getItem('knzin_user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      const code = (parsed?.learnerCode || parsed?.learner_code || '').trim();
      if (code) return code;
    }
  } catch {
    // Ignore storage read errors
  }

  return getReferralData().referralCode;
}

/**
 * Build a shareable URL for any course or course part that automatically embeds `?ref=<learner_code>`
 * so any purchase made through a shared course/part link credits the sharer's 40% affiliate commission.
 */
export function buildAffiliateShareUrl(
  pathOrUrl: string,
  explicitLearnerCode?: string | null,
  extraParams?: Record<string, string | number | null | undefined>
): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://knzin.com';

  const base = pathOrUrl.startsWith('http')
    ? pathOrUrl
    : `${origin}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;

  try {
    const url = new URL(base);
    const refCode = (explicitLearnerCode || resolveActiveSharerReferralCode() || '').trim();
    if (refCode) {
      url.searchParams.set('ref', refCode);
    }
    if (extraParams) {
      for (const [k, v] of Object.entries(extraParams)) {
        if (v !== undefined && v !== null && String(v).trim() !== '') {
          url.searchParams.set(k, String(v));
        }
      }
    }
    return url.toString();
  } catch {
    const refCode = (explicitLearnerCode || resolveActiveSharerReferralCode() || '').trim();
    if (!refCode) return base;
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}ref=${encodeURIComponent(refCode)}`;
  }
}

export async function shareOrCopyAffiliateUrl(options: {
  pathOrUrl: string;
  title?: string;
  text?: string;
  user?: { learnerCode?: string | null; learner_code?: string | null } | null;
  locale?: string;
}): Promise<string> {
  const explicitCode = options.user?.learnerCode || options.user?.learner_code || null;
  const fullUrl = buildAffiliateShareUrl(options.pathOrUrl, explicitCode);

  if (typeof navigator !== 'undefined') {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
      }
    } catch {
      // Ignore clipboard write errors
    }

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: options.title || 'KNZiN',
          text: options.text || options.title || '',
          url: fullUrl,
        });
      }
    } catch {
      // Ignore user cancellation of native share sheet
    }
  }

  return fullUrl;
}


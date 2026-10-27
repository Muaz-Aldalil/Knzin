/**
 * Referral Cookie & LocalStorage Capture Utility (Feature 006, 018, 022 & 032)
 * Preserves referral intent across a permanent 10-year window (315,360,000s)
 * in both first-party cookies and localStorage with automatic self-healing.
 */

export const REFERRAL_COOKIE_NAME = 'knzin_ref';
export const CAMPAIGN_COOKIE_NAME = 'knzin_campaign';
export const REFERRAL_STORAGE_KEY = 'knzin_ref_backup';
export const CAMPAIGN_STORAGE_KEY = 'knzin_campaign_backup';
export const REFERRAL_COOKIE_MAX_AGE_DAYS = 3650; // 10 years
export const REFERRAL_COOKIE_MAX_AGE_SECONDS = REFERRAL_COOKIE_MAX_AGE_DAYS * 24 * 60 * 60; // 10 years = 315,360,000s

export interface ReferralContext {
  referralCode: string | null;
  campaignTag: string | null;
}

export function getStoredReferralCode(): string | null {
  return getReferralData().referralCode;
}

/**
 * Read active referral code from browser cookies with automatic fallback to localStorage.
 */
export function getReferralData(): ReferralContext {
  if (typeof document === 'undefined') {
    return { referralCode: null, campaignTag: null };
  }

  const cookies = document.cookie.split(';').reduce<Record<string, string>>((acc, pair) => {
    const [key, value] = pair.trim().split('=');
    if (key && value) {
      acc[key] = decodeURIComponent(value);
    }
    return acc;
  }, {});

  let referralCode = cookies[REFERRAL_COOKIE_NAME] || null;
  let campaignTag = cookies[CAMPAIGN_COOKIE_NAME] || null;

  if (typeof window !== 'undefined') {
    try {
      if (!referralCode) {
        referralCode = localStorage.getItem(REFERRAL_STORAGE_KEY) || null;
        if (referralCode) {
          const cookieBase = `max-age=${REFERRAL_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax`;
          document.cookie = `${REFERRAL_COOKIE_NAME}=${encodeURIComponent(referralCode)}; ${cookieBase}`;
        }
      }
      if (!campaignTag) {
        campaignTag = localStorage.getItem(CAMPAIGN_STORAGE_KEY) || null;
        if (campaignTag) {
          const cookieBase = `max-age=${REFERRAL_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax`;
          document.cookie = `${CAMPAIGN_COOKIE_NAME}=${encodeURIComponent(campaignTag)}; ${cookieBase}`;
        }
      }
    } catch {
      // Ignore storage access errors in restricted webviews
    }
  }

  return {
    referralCode,
    campaignTag,
  };
}

/**
 * Set referral cookies and localStorage backup in browser client (last-click override).
 */
export function setReferralCookies(referralCode: string, campaignTag?: string | null): void {
  if (typeof document === 'undefined') return;

  const trimmedCode = referralCode.trim();
  if (!trimmedCode) return;

  const cookieBase = `max-age=${REFERRAL_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax`;
  document.cookie = `${REFERRAL_COOKIE_NAME}=${encodeURIComponent(trimmedCode)}; ${cookieBase}`;

  if (campaignTag && campaignTag.trim()) {
    document.cookie = `${CAMPAIGN_COOKIE_NAME}=${encodeURIComponent(campaignTag.trim())}; ${cookieBase}`;
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(REFERRAL_STORAGE_KEY, trimmedCode);
      if (campaignTag && campaignTag.trim()) {
        localStorage.setItem(CAMPAIGN_STORAGE_KEY, campaignTag.trim());
      }
    } catch {
      // Ignore storage errors
    }
  }
}

/**
 * Permanent 10-year renewal: re-stamps active cookie and localStorage backup on each visit.
 */
export function refreshReferralCookiePersistence(): void {
  if (typeof document === 'undefined') return;

  const { referralCode, campaignTag } = getReferralData();
  if (referralCode) {
    setReferralCookies(referralCode, campaignTag);
  }
}

/**
 * Automatically inspect window location query parameters and capture referral cookies + localStorage.
 * If no new referral query parameter is present, refreshes permanent 10-year persistence.
 */
export function captureReferralFromUrl(): void {
  if (typeof window === 'undefined') return;

  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref') || params.get('referral') || params.get('referral_code');
  const campaign = params.get('campaign') || params.get('utm_campaign');

  if (ref && ref.trim()) {
    setReferralCookies(ref, campaign);
  } else {
    refreshReferralCookiePersistence();
  }
}

/**
 * Permanent First-Click Referral Cookie & LocalStorage Utility (Features 006, 018, 022, 032 & DEC-030)
 *
 * Enforces First-Click Permanent Lock across a 10-year persistence window (315,360,000s)
 * in both first-party cookies and localStorage with bidirectional self-healing and
 * rolling renewal on every visit. Once a visitor captures Partner A's code, later
 * clicks on another partner's link never overwrite Partner A.
 */

export const REFERRAL_COOKIE_NAME = 'knzin_ref';
export const CAMPAIGN_COOKIE_NAME = 'knzin_campaign';
export const REFERRAL_STORAGE_KEY = 'knzin_ref_backup';
export const CAMPAIGN_STORAGE_KEY = 'knzin_campaign_backup';
export const REFERRAL_COOKIE_MAX_AGE_DAYS = 3650; // 10 years (permanent browser ceiling + rolling renewal)
export const REFERRAL_COOKIE_MAX_AGE_SECONDS = REFERRAL_COOKIE_MAX_AGE_DAYS * 24 * 60 * 60; // 315,360,000s

export interface ReferralContext {
  referralCode: string | null;
  campaignTag: string | null;
}

export interface SetReferralOptions {
  /** Override an existing first-click code only when explicitly forced (e.g. tests/admin tools). */
  force?: boolean;
}

function buildCookieAttributes(): string {
  const isHttps =
    typeof window !== 'undefined' && window.location?.protocol === 'https:';
  return `max-age=${REFERRAL_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax${isHttps ? '; secure' : ''}`;
}

function parseDocumentCookies(): Record<string, string> {
  if (typeof document === 'undefined' || !document.cookie) {
    return {};
  }

  return document.cookie.split(';').reduce<Record<string, string>>((acc, pair) => {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) return acc;
    const key = pair.slice(0, eqIndex).trim();
    const rawValue = pair.slice(eqIndex + 1).trim();
    if (key && rawValue) {
      try {
        acc[key] = decodeURIComponent(rawValue);
      } catch {
        acc[key] = rawValue;
      }
    }
    return acc;
  }, {});
}

function writeCookieAndStorage(referralCode: string, campaignTag?: string | null): void {
  if (typeof document === 'undefined') return;

  const trimmedCode = referralCode.trim();
  if (!trimmedCode) return;

  const cookieBase = buildCookieAttributes();
  document.cookie = `${REFERRAL_COOKIE_NAME}=${encodeURIComponent(trimmedCode)}; ${cookieBase}`;

  const trimmedCampaign = campaignTag?.trim() || null;
  if (trimmedCampaign) {
    document.cookie = `${CAMPAIGN_COOKIE_NAME}=${encodeURIComponent(trimmedCampaign)}; ${cookieBase}`;
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(REFERRAL_STORAGE_KEY, trimmedCode);
      if (trimmedCampaign) {
        localStorage.setItem(CAMPAIGN_STORAGE_KEY, trimmedCampaign);
      }
    } catch {
      // Ignore storage errors in restricted webviews/private browsing
    }
  }
}

export function getStoredReferralCode(): string | null {
  return getReferralData().referralCode;
}

/**
 * Read active referral code from browser cookies and localStorage with bidirectional self-healing:
 * - If the cookie expired/was evicted while localStorage holds the code, restores the cookie.
 * - If the cookie was set server-side (middleware.ts) while localStorage is empty, mirrors to localStorage.
 */
export function getReferralData(): ReferralContext {
  if (typeof document === 'undefined') {
    return { referralCode: null, campaignTag: null };
  }

  const cookies = parseDocumentCookies();
  const cookieRef = cookies[REFERRAL_COOKIE_NAME]?.trim() || null;
  const cookieCampaign = cookies[CAMPAIGN_COOKIE_NAME]?.trim() || null;

  let storageRef: string | null = null;
  let storageCampaign: string | null = null;

  if (typeof window !== 'undefined') {
    try {
      storageRef = localStorage.getItem(REFERRAL_STORAGE_KEY)?.trim() || null;
      storageCampaign = localStorage.getItem(CAMPAIGN_STORAGE_KEY)?.trim() || null;
    } catch {
      // Ignore storage access errors in restricted webviews
    }
  }

  // First-click priority: keep localStorage backup if both exist and differ, otherwise take whichever exists
  const referralCode = storageRef || cookieRef || null;
  const campaignTag = storageCampaign || cookieCampaign || null;

  // Bidirectional self-healing
  if (referralCode) {
    const cookieBase = buildCookieAttributes();
    if (!cookieRef || cookieRef !== referralCode) {
      document.cookie = `${REFERRAL_COOKIE_NAME}=${encodeURIComponent(referralCode)}; ${cookieBase}`;
    }
    if (typeof window !== 'undefined' && !storageRef) {
      try {
        localStorage.setItem(REFERRAL_STORAGE_KEY, referralCode);
      } catch {
        // Ignore storage errors
      }
    }
  }

  if (campaignTag) {
    const cookieBase = buildCookieAttributes();
    if (!cookieCampaign || cookieCampaign !== campaignTag) {
      document.cookie = `${CAMPAIGN_COOKIE_NAME}=${encodeURIComponent(campaignTag)}; ${cookieBase}`;
    }
    if (typeof window !== 'undefined' && !storageCampaign) {
      try {
        localStorage.setItem(CAMPAIGN_STORAGE_KEY, campaignTag);
      } catch {
        // Ignore storage errors
      }
    }
  }

  return {
    referralCode,
    campaignTag,
  };
}

/**
 * Persist referral cookie and localStorage backup under First-Click Permanent Lock.
 * If another partner's code is already locked in this browser, preserves and renews
 * the existing first-click code rather than overwriting it (unless options.force is true).
 */
export function setReferralCookies(
  referralCode: string,
  campaignTag?: string | null,
  options?: SetReferralOptions
): void {
  if (typeof document === 'undefined') return;

  const trimmedCode = referralCode.trim();
  if (!trimmedCode) return;

  const existing = getReferralData();
  if (
    !options?.force &&
    existing.referralCode &&
    existing.referralCode.toLowerCase() !== trimmedCode.toLowerCase()
  ) {
    // First-Click Permanent Lock: preserve & renew the original partner's code
    writeCookieAndStorage(existing.referralCode, existing.campaignTag);
    return;
  }

  writeCookieAndStorage(trimmedCode, campaignTag ?? existing.campaignTag);
}

/**
 * Permanent rolling renewal: re-stamps active cookie and localStorage backup on each visit.
 */
export function refreshReferralCookiePersistence(): void {
  if (typeof document === 'undefined') return;

  const { referralCode, campaignTag } = getReferralData();
  if (referralCode) {
    writeCookieAndStorage(referralCode, campaignTag);
  }
}

/**
 * Automatically inspect window location query parameters and capture referral cookies + localStorage.
 * Under First-Click Permanent Lock, preserves an already-locked partner code and renews its persistence.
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

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  REFERRAL_COOKIE_MAX_AGE_DAYS,
  REFERRAL_COOKIE_MAX_AGE_SECONDS,
  REFERRAL_COOKIE_NAME,
  REFERRAL_STORAGE_KEY,
  getReferralData,
  setReferralCookies,
  refreshReferralCookiePersistence,
} from '../lib/referral-cookie.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '../..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.resolve(frontendRoot, 'src', relPath), 'utf8');
}

describe('Feature 022 & DEC-030 — Permanent First-Click Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Redesign Invariants', () => {
  it('Req 8 & DEC-030: configures permanent 10-year (3,650 days / 315,360,000s) first-click referral cookie persistence with server-side renewal across referral-cookie.ts, middleware.ts, api-client.ts, and SiteFrame.tsx', () => {
    assert.equal(REFERRAL_COOKIE_MAX_AGE_DAYS, 3650, 'Referral cookie max age days must be 3650 (10 years)');
    assert.equal(
      REFERRAL_COOKIE_MAX_AGE_SECONDS,
      3650 * 24 * 60 * 60,
      'Referral cookie max age seconds must be 315,360,000'
    );
    assert.equal(REFERRAL_COOKIE_NAME, 'knzin_ref');
    assert.equal(REFERRAL_STORAGE_KEY, 'knzin_ref_backup');

    const referralCookieSrc = readSrc('lib/referral-cookie.ts');
    const middlewareSrc = readSrc('middleware.ts');
    const siteFrameSrc = readSrc('components/layout/SiteFrame.tsx');
    const apiClientSrc = readSrc('lib/api-client.ts');

    assert.ok(
      referralCookieSrc.includes('export function refreshReferralCookiePersistence(): void'),
      'referral-cookie.ts must export refreshReferralCookiePersistence()'
    );
    assert.ok(
      middlewareSrc.includes('REFERRAL_COOKIE_MAX_AGE_SECONDS') &&
        middlewareSrc.includes('const effectiveRef = existingRef || incomingRef;'),
      'middleware.ts must enforce First-Click Permanent Lock and rolling HTTP renewal with REFERRAL_COOKIE_MAX_AGE_SECONDS'
    );
    assert.ok(
      apiClientSrc.includes('getStoredReferralCode()'),
      'api-client.ts must resolve X-Referral-Code via getStoredReferralCode()'
    );
    assert.ok(
      siteFrameSrc.includes('captureReferralFromUrl()') &&
        siteFrameSrc.includes('refreshReferralCookiePersistence()'),
      'SiteFrame.tsx must invoke captureReferralFromUrl() and refreshReferralCookiePersistence() on route changes'
    );
  });

  it('DEC-030 Runtime Invariant: enforces First-Click Permanent Lock and bidirectional cookie <-> localStorage self-healing', () => {
    const cookieJar = new Map<string, string>();
    const storageJar = new Map<string, string>();
    const origDocument = (globalThis as any).document;
    const origWindow = (globalThis as any).window;
    const origLocalStorage = (globalThis as any).localStorage;

    const mockDocument = {
      get cookie(): string {
        return Array.from(cookieJar.entries())
          .map(([k, v]) => `${k}=${v}`)
          .join('; ');
      },
      set cookie(entry: string) {
        const firstSemi = entry.indexOf(';');
        const pair = firstSemi === -1 ? entry : entry.slice(0, firstSemi);
        const eq = pair.indexOf('=');
        if (eq > 0) {
          cookieJar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
        }
      },
    };
    const mockStorage = {
      getItem: (key: string) => storageJar.get(key) ?? null,
      setItem: (key: string, val: string) => {
        storageJar.set(key, String(val));
      },
      removeItem: (key: string) => {
        storageJar.delete(key);
      },
    };

    try {
      (globalThis as any).document = mockDocument;
      (globalThis as any).localStorage = mockStorage;
      (globalThis as any).window = { location: { protocol: 'https:', search: '' } };

      // 1. Visitor lands via Partner A's link -> locked in both cookie and localStorage
      setReferralCookies('LRN-PARTNER-A', 'yt_launch');
      assert.equal(getReferralData().referralCode, 'LRN-PARTNER-A');
      assert.equal(storageJar.get(REFERRAL_STORAGE_KEY), 'LRN-PARTNER-A');
      assert.equal(decodeURIComponent(cookieJar.get(REFERRAL_COOKIE_NAME) || ''), 'LRN-PARTNER-A');

      // 2. Later, visitor clicks Partner B's link -> First-Click Permanent Lock preserves Partner A
      setReferralCookies('LRN-PARTNER-B', 'ig_promo');
      assert.equal(getReferralData().referralCode, 'LRN-PARTNER-A');
      assert.equal(getReferralData().campaignTag, 'yt_launch');
      assert.equal(storageJar.get(REFERRAL_STORAGE_KEY), 'LRN-PARTNER-A');

      // 3. Browser cookie expires / is cleared after 1+ year -> localStorage self-heals cookie back
      cookieJar.clear();
      assert.equal(getReferralData().referralCode, 'LRN-PARTNER-A');
      assert.equal(decodeURIComponent(cookieJar.get(REFERRAL_COOKIE_NAME) || ''), 'LRN-PARTNER-A');

      // 4. Reverse self-healing: server middleware set cookie while localStorage is empty -> mirrors to localStorage
      cookieJar.clear();
      storageJar.clear();
      cookieJar.set(REFERRAL_COOKIE_NAME, encodeURIComponent('LRN-SSR-PARTNER'));
      assert.equal(getReferralData().referralCode, 'LRN-SSR-PARTNER');
      assert.equal(storageJar.get(REFERRAL_STORAGE_KEY), 'LRN-SSR-PARTNER');

      // 5. Rolling renewal keeps Partner A intact
      refreshReferralCookiePersistence();
      assert.equal(getReferralData().referralCode, 'LRN-SSR-PARTNER');
    } finally {
      (globalThis as any).document = origDocument;
      (globalThis as any).window = origWindow;
      (globalThis as any).localStorage = origLocalStorage;
    }
  });

  it('Req 10 (FR-003, FR-004): enables individual part purchases in CoursePartList, LessonPlayerClientView, and CourseDetailClientView', () => {
    const partList = readSrc('components/catalog/CoursePartList.tsx');
    const lessonPlayer = readSrc('components/lesson/LessonPlayerClientView.tsx');
    const courseDetail = readSrc('components/course/CourseDetailClientView.tsx');

    assert.ok(
      partList.includes('data-testid={`buy-part-btn-${part.part_number}`}'),
      'CoursePartList.tsx must expose data-testid="buy-part-btn-${part.part_number}"'
    );
    assert.ok(
      partList.includes('e.stopPropagation()'),
      'CoursePartList.tsx must stop click propagation on the individual part purchase button'
    );
    assert.ok(
      lessonPlayer.includes('data-testid="locked-lesson-buy-part-cta"') &&
        lessonPlayer.includes('?buyPart=${partNumber}'),
      'LessonPlayerClientView.tsx must expose locked-lesson-buy-part-cta linking to ?buyPart='
    );
    assert.ok(
      courseDetail.includes("searchParams.get('buyPart')"),
      'CourseDetailClientView.tsx must inspect searchParams.get("buyPart") and auto-open CheckoutBottomSheet for that part'
    );
  });

  it('Req 11 (FR-005, FR-006): enforces strict 4-element CheckoutBottomSheet sequence without displayed username/email fields or demo-unlock button', () => {
    const checkout = readSrc('components/checkout/CheckoutBottomSheet.tsx');

    const step1 = checkout.indexOf('data-testid="checkout-step-summary"');
    const step2 = checkout.indexOf('data-testid="checkout-step-payment-methods"');
    const step3 = checkout.indexOf('data-testid="checkout-step-acknowledgment"');
    const step4 = checkout.indexOf('data-testid="checkout-submit-button"');

    assert.ok(
      step1 !== -1 && step2 !== -1 && step3 !== -1 && step4 !== -1,
      'CheckoutBottomSheet must render all 4 checkout steps'
    );
    assert.ok(step1 < step2, '1. Summary must precede 2. Payment methods');
    assert.ok(step2 < step3, '2. Payment methods must precede 3. Legal acknowledgment');
    assert.ok(step3 < step4, '3. Legal acknowledgment must precede 4. Submit button');

    assert.ok(
      !checkout.includes('id="checkout_email"') && !checkout.includes('UserCheck'),
      'CheckoutBottomSheet must not render visible username/email fields or user identity box'
    );
    assert.ok(
      !checkout.includes('تفعيل تجريبي فوري'),
      'CheckoutBottomSheet must not render a secondary demo-unlock button'
    );
    assert.ok(
      checkout.includes('المتابعة للدفع'),
      'CheckoutBottomSheet primary button must display المتابعة للدفع'
    );
  });
});

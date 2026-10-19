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
} from '../lib/referral-cookie.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '../..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.resolve(frontendRoot, 'src', relPath), 'utf8');
}

describe('Feature 022 — 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Redesign Invariants', () => {
  it('Req 8 (FR-001, FR-002): configures 400-day (34,560,000s) referral cookie persistence across referral-cookie.ts, middleware.ts, and SiteFrame.tsx', () => {
    assert.equal(REFERRAL_COOKIE_MAX_AGE_DAYS, 400, 'Referral cookie max age days must be 400');
    assert.equal(
      REFERRAL_COOKIE_MAX_AGE_SECONDS,
      400 * 24 * 60 * 60,
      'Referral cookie max age seconds must be 34,560,000'
    );
    assert.equal(REFERRAL_COOKIE_NAME, 'knzin_ref');
    assert.equal(REFERRAL_STORAGE_KEY, 'knzin_ref_backup');

    const referralCookieSrc = readSrc('lib/referral-cookie.ts');
    const middlewareSrc = readSrc('middleware.ts');
    const siteFrameSrc = readSrc('components/layout/SiteFrame.tsx');

    assert.ok(
      referralCookieSrc.includes('export function refreshReferralCookiePersistence(): void'),
      'referral-cookie.ts must export refreshReferralCookiePersistence()'
    );
    assert.ok(
      middlewareSrc.includes('REFERRAL_COOKIE_MAX_AGE_SECONDS'),
      'middleware.ts must use REFERRAL_COOKIE_MAX_AGE_SECONDS (400 days)'
    );
    assert.ok(
      siteFrameSrc.includes('captureReferralFromUrl()') &&
        siteFrameSrc.includes('refreshReferralCookiePersistence()'),
      'SiteFrame.tsx must invoke captureReferralFromUrl() and refreshReferralCookiePersistence() on route changes'
    );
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

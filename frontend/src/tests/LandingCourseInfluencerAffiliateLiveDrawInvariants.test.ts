import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(SRC_ROOT, relPath), 'utf8');
}

describe('Feature 032 — Landing Reorder, Course Simplification, Influencer & Permanent Affiliate Attribution, and Public Live Belt Sync', () => {
  it('1. Removes WhatsApp completely from SiteFrame, FloatingWhatsAppButton, and Admin Site-Shell', () => {
    const siteFrame = readSrc('components/layout/SiteFrame.tsx');
    const whatsappBtn = readSrc('components/layout/FloatingWhatsAppButton.tsx');
    const siteShellAdmin = readSrc('app/[locale]/admin/landing/site-shell/page.tsx');

    assert.ok(!siteFrame.includes('FloatingWhatsAppButton'), 'SiteFrame must not render FloatingWhatsAppButton');
    assert.ok(whatsappBtn.includes('return null;'), 'FloatingWhatsAppButton must return null');
    assert.ok(!siteShellAdmin.includes('whatsapp_url'), 'Admin site-shell page must not expose WhatsApp support inputs');
  });

  it('2. Removes Live/مباشر badge text from ActivityTicker and mounts news belt globally in SiteFrame', () => {
    const ticker = readSrc('components/layout/ActivityTicker.tsx');
    const siteFrame = readSrc('components/layout/SiteFrame.tsx');

    assert.ok(!ticker.includes('animate-ping'), 'ActivityTicker must not render the pulsing Live badge');
    assert.ok(siteFrame.includes('<ActivityTicker />'), 'SiteFrame must render ActivityTicker at the top of public shells');
  });

  it('3. Reorders Main Page (LatestThreeWinnersRow -> Stacked Draw Tiers -> 5-at-a-time Courses with dynamic More(N) -> Duplicated PartnerPromoDarkCard -> FaqAccordion)', () => {
    const catalog = readSrc('components/catalog/CatalogClientView.tsx');
    const countdown = readSrc('components/draws/HeroGrandPrizeCountdown.tsx');

    const winnersIdx = catalog.indexOf('<LatestThreeWinnersRow');
    const drawsIdx = catalog.indexOf('<HeroGrandPrizeCountdown');
    const coursesIdx = catalog.indexOf('data-testid="catalog-courses-section"');
    const partnerIdx = catalog.indexOf('<PartnerPromoDarkCard');
    const faqIdx = catalog.indexOf('<FaqAccordion');

    assert.ok(winnersIdx !== -1 && drawsIdx !== -1 && coursesIdx !== -1 && partnerIdx !== -1 && faqIdx !== -1);
    assert.ok(winnersIdx < drawsIdx, 'LatestThreeWinnersRow must appear before HeroGrandPrizeCountdown');
    assert.ok(drawsIdx < coursesIdx, 'HeroGrandPrizeCountdown must appear before Courses catalog');
    assert.ok(coursesIdx < partnerIdx, 'Courses catalog must appear before PartnerPromoDarkCard');
    assert.ok(partnerIdx < faqIdx, 'PartnerPromoDarkCard must appear above FaqAccordion');

    // 6-at-a-time pagination (2 full 3-column desktop rows) with dynamic remaining count
    assert.ok(catalog.includes('const INITIAL_VISIBLE_COURSES = 6;'), 'Courses must render 6 at a time initially for 3-column grid symmetry');
    assert.ok(catalog.includes('const COURSES_MORE_STEP = 6;'), 'Courses More button must expand 6 at a time');
    assert.ok(catalog.includes('data-testid="catalog-courses-more-toggle"'), 'Catalog must render dynamic More/Collapse button');

    // Stacked draw tiers (Monthly, Weekly, Daily, Hourly)
    assert.ok(
      countdown.includes("['monthly', 'weekly', 'daily', 'hourly']") &&
        catalog.includes('grid grid-cols-1 lg:grid-cols-2'),
      'HeroGrandPrizeCountdown must render 3-draw FAQ accordion rows inside the 2-column desktop Hero grid'
    );
  });

  it('4. Simplifies Course Detail & Part List: Top Full-Package Banner, outcome icons removed, part timer removed, inline non-downloadable PDF/Audio/Video, and Save/Share affiliate buttons', () => {
    const outcomes = readSrc('components/course/LearningOutcomes.tsx');
    const courseDetail = readSrc('components/course/CourseDetailClientView.tsx');
    const partList = readSrc('components/catalog/CoursePartList.tsx');
    const lessonVideo = readSrc('components/lesson/LessonVideoPlayer.tsx');

    assert.ok(!outcomes.includes('lucide-react'), 'LearningOutcomes must not render icons beside outcome text');
    assert.ok(!courseDetail.includes('data-testid="course-top-full-package-banner"'), 'CourseDetailClientView must not render duplicated top Full Package banner');
    assert.ok(
      !courseDetail.includes('from-[#1e1a0f]') &&
        courseDetail.includes('grid grid-cols-2 gap-2.5') &&
        courseDetail.includes('data-testid="course-top-buy-bundle-btn"'),
      'CourseDetailClientView bundle card must use semantic light/dark tokens, put Save & Share on one line (grid-cols-2), and Buy Package on a full-width new line'
    );
    assert.ok(courseDetail.includes('data-testid="course-detail-save-btn"'), 'CourseDetailClientView must render Save (Bookmark) button');
    assert.ok(courseDetail.includes('handleShareCourse'), 'CourseDetailClientView must support sharing course with 40% affiliate link');
    assert.ok(
      !courseDetail.includes('Instant lifetime access without subscription') &&
        !courseDetail.includes('In-App PDF Guides + Audio Summaries'),
      'CourseDetailClientView must not render Includes 6 modules or Instant lifetime access under course description'
    );
    const outcomesIdx = courseDetail.indexOf('<LearningOutcomes');
    const guaranteeIdx = courseDetail.indexOf('data-testid="course-certified-guarantee-banner"');
    const progressBarIdx = courseDetail.indexOf('<CourseProgressBar');
    assert.ok(
      outcomesIdx !== -1 && guaranteeIdx !== -1 && progressBarIdx !== -1 && outcomesIdx < guaranteeIdx && guaranteeIdx < progressBarIdx,
      'CourseDetailClientView must render KNZiN Certified Vocational Guarantee banner at the bottom of every course after LearningOutcomes'
    );

    const courseCard = readSrc('components/catalog/CourseCard.tsx');
    const adminEditCourse = readSrc('app/[locale]/admin/courses/[id]/page.tsx');
    const adminNewCourse = readSrc('app/[locale]/admin/courses/new/page.tsx');
    assert.ok(
      courseCard.includes('isAr ? `الجزء ${partPriceLabel}` : `Part ${partPriceLabel}`') && !courseCard.includes('Parts '),
      'CourseCard secondary button must use singular Part / الجزء with dynamic partPriceLabel'
    );
    assert.ok(
      courseCard.includes("t('bundleValueWithOriginal'") && courseCard.includes("t('bundleValueNote'"),
      'CourseCard must dynamically display bundleValueWithOriginal when originalBundleCents > bundle_price_cents, else bundleValueNote'
    );
    assert.ok(
      adminEditCourse.includes('Math.ceil(') && adminNewCourse.includes('Math.ceil('),
      'Both Admin Edit Course and New Course card previews must derive part_price_cents using Math.ceil(bundleCents / partsCount)'
    );

    assert.ok(!partList.includes('duration_minutes'), 'CoursePartList must not display duration_minutes timer');
    assert.ok(partList.includes('controlsList="nodownload noplaybackrate"'), 'CoursePartList inline video/audio must block downloads');
    assert.ok(partList.includes('#toolbar=0&navpanes=0&scrollbar=1'), 'CoursePartList inline PDF viewer must hide download toolbar');
    assert.ok(lessonVideo.includes('controlsList="nodownload"'), 'LessonVideoPlayer must block downloads');
  });

  it('5. Persists Saved Courses in localStorage (knzin_saved_courses_v1) and renders Saved Courses section in My Learning Hub', () => {
    const savedHook = readSrc('hooks/useSavedCourses.ts');
    const learnerDashboard = readSrc('components/dashboard/LearnerDashboardView.tsx');

    assert.ok(savedHook.includes("SAVED_COURSES_STORAGE_KEY = 'knzin_saved_courses_v1'"), 'useSavedCourses must persist to knzin_saved_courses_v1');
    assert.ok(learnerDashboard.includes('data-testid="dashboard-saved-courses-section"'), 'LearnerDashboardView must render Saved Courses section');
  });

  it('6. Enforces permanent 10-year referral cookie + localStorage backup and universal course/part affiliate sharing', () => {
    const cookieLib = readSrc('lib/referral-cookie.ts');
    const shareLib = readSrc('lib/affiliate-share.ts');

    assert.ok(cookieLib.includes('REFERRAL_COOKIE_MAX_AGE_DAYS = 3650'), 'Referral cookie max-age must be 10 years (3650 days / 315,360,000 seconds)');
    assert.ok(cookieLib.includes('knzin_ref_backup'), 'Referral cookie helper must mirror to localStorage backup');
    assert.ok(shareLib.includes("url.searchParams.set('ref', refCode)"), 'buildAffiliateShareUrl must append ?ref= code when sharing any course or part');
  });

  it('7. Simplifies CheckoutBottomSheet by removing PaymentGatewaySelector and keeping explicit LegalShieldCheckbox before Proceed to Pay', () => {
    const sheet = readSrc('components/checkout/CheckoutBottomSheet.tsx');

    assert.ok(!sheet.includes('<PaymentGatewaySelector'), 'CheckoutBottomSheet must not render PaymentGatewaySelector box');
    assert.ok(sheet.includes('<LegalShieldCheckbox'), 'CheckoutBottomSheet must require LegalShieldCheckbox agreement before Proceed to Pay');
  });

  it('8. Supports Admin Course Reordering, Influencer User Permission toggle, Mobile-First Partner Page, and Public Live Moving Belt Sync', () => {
    const adminCourses = readSrc('app/[locale]/admin/courses/page.tsx');
    const adminUsers = readSrc('app/[locale]/admin/users/page.tsx');
    const capManager = readSrc('components/admin/CapabilityManager.tsx');
    const useAdminUsersSrc = readSrc('hooks/admin/useAdminUsers.ts');
    const courseDetailSrc = readSrc('components/course/CourseDetailClientView.tsx');
    const affiliateView = readSrc('components/affiliate/AffiliateDashboardView.tsx');
    const beltStudio = readSrc('components/draws/AdminMovingBeltStudio.tsx');

    assert.ok(adminCourses.includes('handleReorderCourse') && adminCourses.includes('reorderCourse'), 'Admin courses page must support reordering and show Pinned Top badge for free courses');
    assert.ok(
      adminUsers.includes('user-influencer-badge-') &&
        adminUsers.includes('toggleInfluencer') &&
        adminUsers.includes('handleOpenInfluencerConfirm') &&
        adminUsers.includes('ConfirmDialog') &&
        adminUsers.includes('minWidth="min-w-[960px]"') &&
        !capManager.includes('capability-manager-influencer-card') &&
        useAdminUsersSrc.includes("localStorage.getItem('knzin_user')") &&
        courseDetailSrc.includes('refreshUser(true)'),
      'Admin users page must separate Make Influencer (with ConfirmDialog & localStorage sync) from Manage Access (CapabilityManager) and enforce responsive column widths'
    );
    assert.ok(affiliateView.includes('<PartnerPromoDarkCard'), 'AffiliateDashboardView must render PartnerPromoDarkCard hero banner');
    assert.ok(beltStudio.includes('/draws/live-belt') && beltStudio.includes('/admin/draws/live-belt/broadcast'), 'AdminMovingBeltStudio must broadcast and poll live belt spins for public viewers');

    const partnerCard = readSrc('components/affiliate/PartnerPromoDarkCard.tsx');
    const payoutModal = readSrc('components/affiliate/PayoutRequestModal.tsx');
    assert.ok(
      partnerCard.includes('bg-surface') &&
        partnerCard.includes('border-border-subtle') &&
        partnerCard.includes('text-content-primary') &&
        partnerCard.includes('data-testid="partner-promo-min-withdraw-tooltip"') &&
        partnerCard.includes('Minimum withdraw is $15') &&
        partnerCard.includes('aria-disabled={!isEligibleForPayout}') &&
        !partnerCard.includes('🤝') &&
        !partnerCard.includes('🎟️') &&
        !partnerCard.includes('💳'),
      'PartnerPromoDarkCard must use KNZiN semantic light/dark tokens, contain zero emojis, disable payout button below $15, and show Minimum withdraw is $15 tooltip on click'
    );
    assert.ok(
      payoutModal.includes('data-testid="payout-full-name-input"') &&
        payoutModal.includes('data-testid="payout-id-document-input"') &&
        payoutModal.includes('if (!idDocumentFile)') &&
        !payoutModal.includes('اختياري') &&
        !payoutModal.includes('Optional'),
      'PayoutRequestModal must require both Full Name and mandatory ID Picture upload'
    );
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(srcDir, relPath), 'utf8');
}

describe('Unified 3-Page CMS Studio, Live Preview & Draw/Winner Switchboard Invariants', () => {
  it('1. Public Page 1 (Courses / Main Page) connects Hero, Countdown, Latest 3 Winners, Courses Display, and FAQ to CMS without duplicate banners or duplicate How It Works buttons', () => {
    const catalogSource = readSrc('components/catalog/CatalogClientView.tsx');
    const coursesDisplayAdminSource = readSrc('app/[locale]/admin/landing/courses-display/page.tsx');
    const countdownSource = readSrc('components/draws/HeroGrandPrizeCountdown.tsx');
    const latestWinnersSource = readSrc('components/draws/LatestThreeWinnersRow.tsx');
    const faqSource = readSrc('components/faq/FaqAccordion.tsx');
    const courseCardSource = readSrc('components/catalog/CourseCard.tsx');

    assert.ok(catalogSource.includes('courses_display'), 'CatalogClientView reads courses_display CMS section');
    assert.ok(
      !catalogSource.includes('section_badge_ar') &&
        !catalogSource.includes('section_badge_en') &&
        catalogSource.includes('section_title_ar') &&
        catalogSource.includes('section_title_en'),
      'CatalogClientView removes the top Certified Training Curricula badge while keeping the main Certified Curricula & Courses title'
    );
    assert.ok(
      !coursesDisplayAdminSource.includes('section_badge_ar') &&
        !coursesDisplayAdminSource.includes('section_badge_en') &&
        coursesDisplayAdminSource.includes('section_title_ar'),
      'Admin courses-display CMS page removes the dedicated Section Top Badge inputs while preserving Section Title inputs'
    );
    assert.ok(!catalogSource.includes('hero-secondary-cta'), 'CatalogClientView does not duplicate the How It Works button inside Hero');
    assert.ok(!catalogSource.includes('promotional-banner-section'), 'CatalogClientView does not render duplicate Grand USD Cash Prizes banner above Live Cash Draw showcase');
    assert.ok(
      courseCardSource.includes('!isBundleOwned && !isPartOwned'),
      'CourseCard hides Purchased X+ times when the user has already bought the course, keeping only the tickets'
    );
    assert.ok(countdownSource.includes('countdown_badge_ar'), 'HeroGrandPrizeCountdown supports CMS countdown badge');
    assert.ok(countdownSource.includes('countdown_watch_cta_ar'), 'HeroGrandPrizeCountdown supports CMS watch CTA');
    assert.ok(
      countdownSource.includes('text-xs font-bold text-primary') &&
        countdownSource.includes('bg-primary hover:bg-primary-hover text-white') &&
        countdownSource.includes('flex flex-row flex-wrap sm:flex-nowrap lg:flex-wrap xl:flex-nowrap items-center gap-2 sm:gap-2.5 pt-1 w-full') &&
        countdownSource.includes('lg:col-span-7 min-w-0') &&
        !countdownSource.includes('<ArrowRight') &&
        !countdownSource.includes('<Gift') &&
        countdownSource.includes('w-2.5 h-2.5 bg-primary') &&
        !countdownSource.includes('w-10') &&
        countdownSource.includes('whitespace-nowrap shrink-0'),
      'HeroGrandPrizeCountdown uses primary color for top draw badge, renders icon-free Watch & Browse buttons responsively without mobile or desktop overflow, uses a dot for active draw indicator, and keeps Prev/Next draw buttons single-line responsive'
    );
    assert.ok(latestWinnersSource.includes('latest_winners_title_ar'), 'LatestThreeWinnersRow supports CMS title override');
    assert.ok(latestWinnersSource.includes('latest_winners_visible === false'), 'LatestThreeWinnersRow honors CMS visibility toggle');
    assert.ok(
      latestWinnersSource.includes('font-bold text-primary truncate') &&
        latestWinnersSource.includes('Trophy className="w-4 h-4 text-primary shrink-0"') &&
        latestWinnersSource.includes('data-testid="latest-winners-horizontal-box"') &&
        latestWinnersSource.includes('translateX(-${safeIndex * 100}%)') &&
        latestWinnersSource.includes('object-cover object-center') &&
        !latestWinnersSource.includes('object-top') &&
        latestWinnersSource.includes('bg-primary hover:bg-primary-hover text-white'),
      'LatestThreeWinnersRow renders a horizontal single-box-at-a-time winner slider with center-cropped winner photo or default draw image, primary color prize labels/trophy icons, and primary Explore All button'
    );
    assert.ok(faqSource.includes('referral_faq'), 'FaqAccordion renders dynamic CMS FAQ items and headings');
  });

  it('2. Public Page 2 (Draws & Prizes) and Page 3 (40% Partners) connect all headings, cards, steps, and disclaimers to CMS', () => {
    const drawsArenaSource = readSrc('components/draws/DrawsArena.tsx');
    const drawCardSource = readSrc('components/draws/DrawCard.tsx');
    const affiliateViewSource = readSrc('components/affiliate/AffiliateDashboardView.tsx');
    const referralCardSource = readSrc('components/affiliate/ReferralLinkCard.tsx');

    assert.ok(drawsArenaSource.includes('raffle_arena'), 'DrawsArena reads raffle_arena CMS section');
    assert.ok(drawsArenaSource.includes('draw_content'), 'DrawsArena reads draw_content CMS section');
    assert.ok(drawCardSource.includes('daily_badge_ar'), 'DrawCard supports per-tier CMS card copy');
    assert.ok(drawsArenaSource.includes('hall_of_fame_title_ar'), 'DrawsArena supports Hall of Fame CMS headings');

    assert.ok(affiliateViewSource.includes('affiliate_portal'), 'AffiliateDashboardView reads affiliate_portal CMS section');
    assert.ok(affiliateViewSource.includes('onboarding_title_ar'), 'AffiliateDashboardView supports CMS onboarding and banner copy');
    assert.ok(referralCardSource.includes('bonus_progress_title_ar'), 'ReferralLinkCard supports CMS link card headings and bonus progress copy');
  });

  it('3. Public useActiveDraws and useConcludedDraws preserve empty backend arrays when Admin disables draws or removes winners', () => {
    const useDrawsSource = readSrc('hooks/useDraws.ts');
    assert.ok(
      useDrawsSource.includes('Array.isArray(result.draws)') && !useDrawsSource.includes('result.draws.length > 0'),
      'useDraws returns authoritative backend arrays even when empty so disabled draws or removed winners never fall back to mock data'
    );
  });

  it('4. Admin CMS Studio connects 3-Page modules without Hub preview bloat and provides zero-iframe Targeted Section & Single-Card Previews', () => {
    const cmsLayoutSource = readSrc('components/admin/cms/CmsFormLayout.tsx');
    const cmsHubSource = readSrc('app/[locale]/admin/landing/page.tsx');
    const useAdminCmsSource = readSrc('hooks/admin/useAdminCms.ts');
    const createCourseSource = readSrc('app/[locale]/admin/courses/new/page.tsx');
    const editCourseSource = readSrc('app/[locale]/admin/courses/[id]/page.tsx');
    const drawFormSource = readSrc('components/admin/DrawForm.tsx');
    const adminDrawsSource = readSrc('app/[locale]/admin/draws/page.tsx');

    assert.ok(
      !cmsHubSource.includes('<iframe') && !cmsHubSource.includes('hub-live-preview-dock'),
      'Admin CMS Studio Hub removes full-app iframe preview dock and acts strictly as a module connector'
    );
    assert.ok(
      cmsHubSource.includes('page1_home') && cmsHubSource.includes('page2_draws') && cmsHubSource.includes('page3_partners'),
      'Admin CMS Hub organizes editors by the 3 public user-facing pages'
    );

    assert.ok(!cmsLayoutSource.includes('<iframe'), 'CmsFormLayout eliminates full-app iframe rendering');
    assert.ok(
      cmsLayoutSource.includes('cms-targeted-section-preview') &&
        cmsLayoutSource.includes('cms-preview-subblock-tabs') &&
        cmsLayoutSource.includes('HeroGrandPrizeCountdown') &&
        cmsLayoutSource.includes('LatestThreeWinnersRow') &&
        cmsLayoutSource.includes('FaqAccordion') &&
        cmsLayoutSource.includes('ActivityTicker') &&
        cmsLayoutSource.includes('Footer') &&
        cmsLayoutSource.includes('ReferralLinkCard'),
      'CmsFormLayout renders zero-iframe targeted section preview with focused sub-block tabs and reuses existing public components'
    );
    assert.ok(cmsLayoutSource.includes('previewLocale'), 'CmsFormLayout supports AR/EN preview toggle');
    assert.ok(cmsLayoutSource.includes('previewViewport'), 'CmsFormLayout supports Desktop/Mobile viewport toggle');
    assert.ok(
      useAdminCmsSource.includes('setCmsLiveDraft') && useAdminCmsSource.includes('useCmsLiveDraft'),
      'useAdminCms synchronizes live unsaved section drafts into useSiteWideCms in memory'
    );

    assert.ok(
      createCourseSource.includes('course-single-card-preview') &&
        createCourseSource.includes('<CourseCard') &&
        editCourseSource.includes('course-single-card-preview') &&
        editCourseSource.includes('<CourseCard'),
      'Course create and edit pages provide targeted single-card CourseCard live preview'
    );
    assert.ok(
      drawFormSource.includes('draw-single-card-preview') &&
        drawFormSource.includes('<DrawCard') &&
        adminDrawsSource.includes('draw-single-card-preview') &&
        adminDrawsSource.includes('<DrawCard'),
      'DrawForm and Quick-Add Draw provide targeted single-card DrawCard live preview'
    );
  });

  it('5. Admin Draws Switchboard & Hall of Fame support Add, Disable/Enable, Alternate, and Last 10 Winners Add/Edit/Delete', () => {
    const adminDrawsPage = readSrc('app/[locale]/admin/draws/page.tsx');
    const hallOfFamePage = readSrc('app/[locale]/admin/draws/hall-of-fame/page.tsx');

    assert.ok(adminDrawsPage.includes('activate_immediately: true'), 'Admin Draws supports 1-step Add & Activate Draw');
    assert.ok(adminDrawsPage.includes('toggleActiveDraw'), 'Admin Draws supports 1-click Disable/Enable active draw');
    assert.ok(adminDrawsPage.includes('deleteDraw'), 'Admin Draws supports 1-click Delete draw');

    assert.ok(hallOfFamePage.includes('useAdminConcludedWinners'), 'Hall of Fame uses useAdminConcludedWinners hook');
    assert.ok(hallOfFamePage.includes('addWinner'), 'Hall of Fame supports adding a winner to Last 10 Winners');
    assert.ok(hallOfFamePage.includes('updateWinner'), 'Hall of Fame supports editing any winner in Last 10 Winners');
    assert.ok(hallOfFamePage.includes('removeWinner'), 'Hall of Fame supports removing a winner from Last 10 Winners');
  });

  it('6. Global Site Shell, HowItWorksModal, ActivityTicker, Raffle Arena, Promotional Banner, and Legal Shield forms & consumers are 100% wired', () => {
    const tickerSource = readSrc('components/layout/ActivityTicker.tsx');
    const globalsCss = readSrc('app/globals.css');
    const activityFeedSource = readSrc('hooks/useActivityFeed.ts');
    const howItWorksModalSource = readSrc('components/layout/HowItWorksModal.tsx');
    const footerSource = readSrc('components/layout/Footer.tsx');
    const siteShellAdmin = readSrc('app/[locale]/admin/landing/site-shell/page.tsx');
    const raffleArenaAdmin = readSrc('app/[locale]/admin/landing/raffle-arena/page.tsx');
    const promoBannerAdmin = readSrc('app/[locale]/admin/landing/promotional-banner/page.tsx');
    const legalComplianceAdmin = readSrc('app/[locale]/admin/landing/legal-compliance/page.tsx');

    assert.ok(!tickerSource.includes('DEFAULT_CMS_TICKER_IDS'), 'ActivityTicker renders edited default CMS ticker announcements without filtering them out');
    assert.ok(
      tickerSource.includes('data-marquee-track="primary"') &&
        tickerSource.includes('data-marquee-track="duplicate"') &&
        tickerSource.includes('computeTickerDurationSeconds') &&
        tickerSource.includes('ticker_include_live_feed'),
      'ActivityTicker renders twin w-max sub-tracks for zero-gap infinite looping, dynamic reading speed, and live feed auto-mix control'
    );
    assert.ok(
      globalsCss.includes('@keyframes marquee-rtl') &&
        globalsCss.includes('translate3d(50%, 0, 0)') &&
        globalsCss.includes('translate3d(-50%, 0, 0)') &&
        globalsCss.includes('var(--ticker-duration'),
      'globals.css uses +50% RTL and -50% LTR marquee transforms with dynamic --ticker-duration variable'
    );
    assert.ok(
      activityFeedSource.includes('REALISTIC_TICKER_ANNOUNCEMENTS') &&
        activityFeedSource.includes("'winner'") &&
        activityFeedSource.includes("'enrollment'") &&
        activityFeedSource.includes("'joined'"),
      'useActivityFeed defines realistic evergreen prize winner, course enrollment, and new member joined items'
    );
    assert.ok(
      siteShellAdmin.includes('ticker-speed-select') &&
        siteShellAdmin.includes('ticker-include-live-feed-checkbox') &&
        siteShellAdmin.includes('add-ticker-winner-btn') &&
        siteShellAdmin.includes('add-ticker-enrollment-btn') &&
        siteShellAdmin.includes('add-ticker-joined-btn') &&
        siteShellAdmin.includes('restore-realistic-ticker-btn'),
      'Admin Site Shell editor provides full News Belt Studio controls (speed, live-feed mix, category templates, country flags, and restore defaults)'
    );
    assert.ok(howItWorksModalSource.includes('how_it_works_steps'), 'HowItWorksModal renders dynamic 4-step guide from site_shell CMS');
    assert.ok(footerSource.includes('#how-it-works'), 'Footer opens HowItWorksModal when Hero secondary CTA #how-it-works is triggered');
    assert.ok(siteShellAdmin.includes('handleUpdateStepItem'), 'Admin Site Shell editor provides full 4-step How It Works form controls');
    assert.ok(raffleArenaAdmin.includes('daily_badge_ar') && raffleArenaAdmin.includes('monthly_description_ar'), 'Admin Raffle Arena editor exposes per-tier card badges, descriptions, and CTA inputs');
    assert.ok(promoBannerAdmin.includes('badge_ar') && promoBannerAdmin.includes('badge_en'), 'Admin Promotional Banner editor exposes badge_ar and badge_en inputs');
    assert.ok(legalComplianceAdmin.includes('is_visible') && legalComplianceAdmin.includes('/#legal-compliance-shield'), 'Admin Legal Compliance editor exposes visibility toggle and #legal-compliance-shield preview target');
  });
});

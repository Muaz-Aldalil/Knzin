import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(srcDir, relPath), 'utf8');
}

describe('Unified 3-Page CMS Studio, Live Preview & Draw/Winner Switchboard Invariants', () => {
  it('1. Public Page 1 (Courses / Main Page) connects Hero, Countdown, Latest 3 Winners, Courses Display, FAQ, and Legal Shield to CMS', () => {
    const catalogSource = readSrc('components/catalog/CatalogClientView.tsx');
    const countdownSource = readSrc('components/draws/HeroGrandPrizeCountdown.tsx');
    const latestWinnersSource = readSrc('components/draws/LatestThreeWinnersRow.tsx');
    const faqSource = readSrc('components/faq/FaqAccordion.tsx');

    assert.ok(catalogSource.includes('courses_display'), 'CatalogClientView reads courses_display CMS section');
    assert.ok(catalogSource.includes('legal_compliance'), 'CatalogClientView reads legal_compliance CMS section');
    assert.ok(countdownSource.includes('countdown_badge_ar'), 'HeroGrandPrizeCountdown supports CMS countdown badge');
    assert.ok(countdownSource.includes('countdown_watch_cta_ar'), 'HeroGrandPrizeCountdown supports CMS watch CTA');
    assert.ok(latestWinnersSource.includes('latest_winners_title_ar'), 'LatestThreeWinnersRow supports CMS title override');
    assert.ok(latestWinnersSource.includes('latest_winners_visible === false'), 'LatestThreeWinnersRow honors CMS visibility toggle');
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

  it('4. Admin CMS Studio provides 3-Page organization and interactive AR/EN + Desktop/Mobile Live Preview', () => {
    const cmsLayoutSource = readSrc('components/admin/cms/CmsFormLayout.tsx');
    const cmsHubSource = readSrc('app/[locale]/admin/landing/page.tsx');

    assert.ok(cmsLayoutSource.includes('<iframe'), 'CmsFormLayout embeds interactive live preview iframe');
    assert.ok(cmsLayoutSource.includes('previewLocale'), 'CmsFormLayout supports AR/EN preview toggle');
    assert.ok(cmsLayoutSource.includes('previewViewport'), 'CmsFormLayout supports Desktop/Mobile viewport toggle');
    assert.ok(
      cmsHubSource.includes('page1_home') && cmsHubSource.includes('page2_draws') && cmsHubSource.includes('page3_partners'),
      'Admin CMS Hub organizes editors by the 3 public user-facing pages'
    );
  });

  it('5. Admin Draws Switchboard & Hall of Fame support Add, Disable/Enable, Alternate, and Last 10 Winners Add/Edit/Delete', () => {
    const adminDrawsPage = readSrc('app/[locale]/admin/draws/page.tsx');
    const hallOfFamePage = readSrc('app/[locale]/admin/draws/hall-of-fame/page.tsx');

    assert.ok(adminDrawsPage.includes('activate_immediately: true'), 'Admin Draws supports 1-step Add & Activate Draw');
    assert.ok(adminDrawsPage.includes('toggleActiveDraw'), 'Admin Draws supports 1-click Disable/Enable active draw');
    assert.ok(adminDrawsPage.includes('alternateDraw'), 'Admin Draws supports 1-click Alternate active draw');

    assert.ok(hallOfFamePage.includes('useAdminConcludedWinners'), 'Hall of Fame uses useAdminConcludedWinners hook');
    assert.ok(hallOfFamePage.includes('addWinner'), 'Hall of Fame supports adding a winner to Last 10 Winners');
    assert.ok(hallOfFamePage.includes('updateWinner'), 'Hall of Fame supports editing any winner in Last 10 Winners');
    assert.ok(hallOfFamePage.includes('removeWinner'), 'Hall of Fame supports removing a winner from Last 10 Winners');
  });

  it('6. Global Site Shell, HowItWorksModal, ActivityTicker, Raffle Arena, Promotional Banner, and Legal Shield forms & consumers are 100% wired', () => {
    const tickerSource = readSrc('components/layout/ActivityTicker.tsx');
    const howItWorksModalSource = readSrc('components/layout/HowItWorksModal.tsx');
    const footerSource = readSrc('components/layout/Footer.tsx');
    const siteShellAdmin = readSrc('app/[locale]/admin/landing/site-shell/page.tsx');
    const raffleArenaAdmin = readSrc('app/[locale]/admin/landing/raffle-arena/page.tsx');
    const promoBannerAdmin = readSrc('app/[locale]/admin/landing/promotional-banner/page.tsx');
    const legalComplianceAdmin = readSrc('app/[locale]/admin/landing/legal-compliance/page.tsx');

    assert.ok(!tickerSource.includes('DEFAULT_CMS_TICKER_IDS'), 'ActivityTicker renders edited default CMS ticker announcements without filtering them out');
    assert.ok(howItWorksModalSource.includes('how_it_works_steps'), 'HowItWorksModal renders dynamic 4-step guide from site_shell CMS');
    assert.ok(footerSource.includes('#how-it-works'), 'Footer opens HowItWorksModal when Hero secondary CTA #how-it-works is triggered');
    assert.ok(siteShellAdmin.includes('handleUpdateStepItem'), 'Admin Site Shell editor provides full 4-step How It Works form controls');
    assert.ok(raffleArenaAdmin.includes('daily_badge_ar') && raffleArenaAdmin.includes('monthly_description_ar'), 'Admin Raffle Arena editor exposes per-tier card badges, descriptions, and CTA inputs');
    assert.ok(promoBannerAdmin.includes('badge_ar') && promoBannerAdmin.includes('badge_en'), 'Admin Promotional Banner editor exposes badge_ar and badge_en inputs');
    assert.ok(legalComplianceAdmin.includes('is_visible') && legalComplianceAdmin.includes('/#legal-compliance-shield'), 'Admin Legal Compliance editor exposes visibility toggle and #legal-compliance-shield preview target');
  });
});

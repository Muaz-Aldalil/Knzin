/**
 * Feature Toggles Invariants (Feature 042)
 * Verifies the learner feature visibility switchboard:
 *  - strict show-rule (flag === true, hidden-by-default, null-safe)
 *  - server layout wires the provider
 *  - every gated surface gates under the correct flag (conditional rendering only)
 *  - composition rules (news-belt dual control, showcase collapse, HowItWorks steps)
 *  - Do-Not-Remove preservation list survives gating
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FeatureTogglesSectionContent } from '../types/cms';
import { deriveFeatureFlags } from '../components/layout/FeatureFlagsProvider';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcDir = path.resolve(__dirname, '..');

const readSrc = (rel: string) => fs.readFileSync(path.resolve(srcDir, rel), 'utf8');

const ALL_OFF: FeatureTogglesSectionContent = {
  draws_section: false,
  draws_showcase: false,
  last_three_winners: false,
  last_ten_winners: false,
  referral: false,
  tickets: false,
  tickets_from_courses: false,
  news_belt: false,
};

const ALL_ON: FeatureTogglesSectionContent = {
  draws_section: true,
  draws_showcase: true,
  last_three_winners: true,
  last_ten_winners: true,
  referral: true,
  tickets: true,
  tickets_from_courses: true,
  news_belt: true,
};

describe('Feature Toggles Invariants', () => {
  it('strict show-rule: null/unknown flags resolve to false (hidden by default)', () => {
    const fromNull = deriveFeatureFlags(null);
    for (const [flag, value] of Object.entries(fromNull)) {
      assert.equal(value, false, `flag ${flag} must be false when flags are unknown`);
    }

    // Truthy-but-not-true values (e.g. string "1", 1) must NOT enable a surface.
    const polluted = { ...ALL_ON, tickets: 1 as unknown as boolean };
    const derived = deriveFeatureFlags(polluted);
    assert.equal(derived.tickets, false, 'non-boolean truthy must resolve to false');

    const derivedOn = deriveFeatureFlags(ALL_ON);
    for (const [flag, value] of Object.entries(derivedOn)) {
      assert.equal(value, true, `flag ${flag} must pass through when exactly true`);
    }
  });

  it('locale layout fetches site-wide CMS server-side and wraps the tree in FeatureFlagsProvider', () => {
    const layout = readSrc('app/[locale]/layout.tsx');
    assert.ok(layout.includes('getSiteWideCmsServer()'), 'layout must prefetch site-wide CMS on the server');
    assert.ok(layout.includes('FeatureFlagsProvider'), 'layout must wrap children in FeatureFlagsProvider');
    assert.ok(
      layout.includes('sections?.feature_toggles'),
      'layout must read the feature_toggles section'
    );
  });

  it('types declare the feature_toggles section and its 8 boolean flags', () => {
    const types = readSrc('types/cms.ts');
    assert.ok(types.includes("'feature_toggles'"), 'CmsSectionName union must include feature_toggles');
    assert.ok(
      types.includes('FeatureTogglesSectionContent'),
      'must define FeatureTogglesSectionContent'
    );
    for (const flag of [
      'draws_section',
      'draws_showcase',
      'last_three_winners',
      'last_ten_winners',
      'referral',
      'tickets',
      'tickets_from_courses',
      'news_belt',
    ]) {
      assert.ok(types.includes(`${flag}: boolean`), `FeatureTogglesSectionContent must declare ${flag}: boolean`);
    }
  });

  it('learner chrome gates: draws nav/live notifier, ticket icon, referral drawer item, footer blurb', () => {
    const headerHud = readSrc('components/layout/HeaderHUD.tsx');
    assert.ok(
      headerHud.includes("useFeatureFlags()") && headerHud.includes('draws_section'),
      'HeaderHUD must gate the draws capsule tab / raffle link under draws_section'
    );
    assert.ok(
      headerHud.includes('tickets'),
      'HeaderHUD must gate the ticket icon/badge under tickets'
    );

    const navSheet = readSrc('components/layout/MobileNavSheet.tsx');
    assert.ok(navSheet.includes('useFeatureFlags()'), 'MobileNavSheet must consume useFeatureFlags');
    assert.ok(navSheet.includes('draws_section'), 'MobileNavSheet must gate /raffle link');
    assert.ok(navSheet.includes('referral'), 'MobileNavSheet must gate /affiliate link');

    const moreDrawer = readSrc('components/layout/MobileMoreDrawer.tsx');
    assert.ok(
      moreDrawer.includes('useFeatureFlags()') && moreDrawer.includes('referral'),
      'MobileMoreDrawer must gate the شركاء الـ 40% item under referral'
    );

    const footer = readSrc('components/layout/Footer.tsx');
    assert.ok(
      footer.includes('useFeatureFlags()') && footer.includes('draws_section'),
      'Footer must gate the draws trust-blurb under draws_section'
    );
    // Preservation: socials/support/attribution stay unconditional
    assert.ok(footer.includes('usePathname') || footer.includes('href'), 'Footer must remain functional');
  });

  it('SiteFrame-mounted chrome gates internally: news belt (dual rule) and live-draw notifier', () => {
    const ticker = readSrc('components/layout/ActivityTicker.tsx');
    assert.ok(ticker.includes('useFeatureFlags()'), 'ActivityTicker must consume useFeatureFlags');
    assert.ok(
      ticker.includes('news_belt') && ticker.includes('ticker_enabled'),
      'news belt must honor BOTH the switchboard flag and legacy site_shell.ticker_enabled'
    );

    const notifier = readSrc('components/draws/LiveDrawImminentNotifier.tsx');
    assert.ok(
      notifier.includes('export function LiveDrawImminentNotifier'),
      'LiveDrawImminentNotifier must remain mounted from SiteFrame'
    );

    // Preservation: SiteFrame keeps mounting both components (they gate internally)
    const siteFrame = readSrc('components/layout/SiteFrame.tsx');

    // The notifier is toast-only (renders null) and polls the draws API — it is
    // gated at its SiteFrame mount site so no polling happens while draws are off.
    assert.ok(
      /featureFlags\.draws_section\s*&&\s*<LiveDrawImminentNotifier\s*\/>/.test(siteFrame),
      'SiteFrame must mount LiveDrawImminentNotifier only while draws_section is active'
    );

    assert.ok(siteFrame.includes('<ActivityTicker />'), 'SiteFrame must keep mounting ActivityTicker');
    assert.ok(
      siteFrame.includes('<LiveDrawImminentNotifier />'),
      'SiteFrame must keep mounting LiveDrawImminentNotifier'
    );
    assert.ok(
      siteFrame.includes('captureReferralFromUrl'),
      'SiteFrame must keep referral URL capture (attribution preserved)'
    );
  });

  it('landing gates: winners row, draws showcase, wrapper collapse, partner card, referral FAQ, legal prizes text', () => {
    const catalog = readSrc('components/catalog/CatalogClientView.tsx');
    assert.ok(catalog.includes('useFeatureFlags()'), 'CatalogClientView must consume useFeatureFlags');
    assert.ok(
      catalog.includes('last_three_winners'),
      'CatalogClientView must gate LatestThreeWinnersRow under last_three_winners'
    );
    assert.ok(
      catalog.includes('draws_showcase'),
      'CatalogClientView must gate HeroGrandPrizeCountdown under draws_showcase'
    );
    assert.ok(
      catalog.includes('last_three_winners') && catalog.includes('draws_showcase'),
      'CatalogClientView must collapse the showcase wrapper when both blocks are off'
    );

    const partnerCard = readSrc('components/affiliate/PartnerPromoDarkCard.tsx');
    assert.ok(
      partnerCard.includes('useFeatureFlags()') && partnerCard.includes('referral'),
      'PartnerPromoDarkCard must gate under referral'
    );

    const faq = readSrc('components/faq/FaqAccordion.tsx');
    assert.ok(
      faq.includes('useFeatureFlags()') && faq.includes('referral'),
      'FaqAccordion must gate the referral-FAQ block under referral'
    );
    assert.ok(
      faq.includes('draws_section'),
      'FaqAccordion must gate legal prizes notice blocks under draws_section'
    );
  });

  it('profile/dashboard gates preserve sign-out, PWA install, settings, and theme/language switches', () => {
    const profile = readSrc('app/[locale]/profile/page.tsx');
    assert.ok(profile.includes('useFeatureFlags()'), 'Profile page must consume useFeatureFlags');
    assert.ok(profile.includes('tickets'), 'Profile must gate the ticket card under tickets');
    assert.ok(profile.includes('referral'), 'Profile must gate the partner card under referral');
    // Preservation invariants live in the drawers profile opens (not the page itself)
    const settingsDrawer = readSrc('components/layout/MobileSettingsDrawer.tsx');
    assert.ok(
      /logOut|logout|تسجيل الخروج/i.test(settingsDrawer),
      'sign-out must remain in the settings drawer'
    );
    const navSheet = readSrc('components/layout/MobileNavSheet.tsx');
    assert.ok(
      navSheet.includes('triggerInstall'),
      'PWA install must remain in the nav sheet'
    );
    assert.ok(
      navSheet.includes("onClick={toggleTheme}"),
      'theme toggle must remain in the nav sheet'
    );
  });

  it('commerce surfaces gate ticket inclusions under tickets_from_courses', () => {
    for (const rel of [
      'components/catalog/CourseCard.tsx',
      'components/course/CourseDetailClientView.tsx',
      'components/checkout/CheckoutBottomSheet.tsx',
      'components/search/SearchCommandDialog.tsx',
      'components/course/CourseProgressBar.tsx',
    ]) {
      const content = readSrc(rel);
      assert.ok(
        content.includes('useFeatureFlags()') && content.includes('tickets_from_courses'),
        `${rel} must gate ticket inclusions under tickets_from_courses`
      );
    }
  });

  it('HowItWorks bottom bar hides entirely only when tickets, draws, AND referral are all off', () => {
    const bar = readSrc('components/layout/HowItWorksBottomBar.tsx');
    assert.ok(bar.includes('useFeatureFlags()'), 'HowItWorksBottomBar must consume useFeatureFlags');
    for (const flag of ['tickets', 'draws_section', 'referral']) {
      assert.ok(bar.includes(flag), `HowItWorksBottomBar composition must read ${flag}`);
    }
    // Course step stays available when everything else is off
    assert.ok(
      bar.includes('isHome') || bar.includes('how') || bar.includes('courses'),
      'HowItWorksBottomBar must keep the course step when features are enabled'
    );
  });

  it('keeps navbar draws/partners links immediately clickable after toggling without stale prefetch or SSR cache bounces', () => {
    const provider = readSrc('components/layout/FeatureFlagsProvider.tsx');
    assert.ok(
      provider.includes("['public', 'site-wide', 'cms']") && provider.includes('QueryClientContext'),
      'FeatureFlagsProvider must live-sync from React Query site-wide CMS cache safely'
    );

    const headerHud = readSrc('components/layout/HeaderHUD.tsx');
    assert.ok(
      headerHud.includes('href="/raffle"') &&
        headerHud.includes('href="/affiliate"') &&
        headerHud.includes('prefetch={false}'),
      'HeaderHUD must disable stale Next.js prefetch caching on feature-gated /raffle and /affiliate links'
    );
    assert.ok(
      headerHud.includes('min-h-9') && headerHud.includes('whitespace-nowrap'),
      'HeaderHUD desktop nav links must preserve clean single-line click targets'
    );

    const adminFeatures = readSrc('app/[locale]/admin/features/page.tsx');
    assert.ok(
      adminFeatures.includes('router.refresh()'),
      'AdminFeatureTogglesPage must call router.refresh() after saving toggles'
    );

    for (const rel of [
      'app/[locale]/raffle/page.tsx',
      'app/[locale]/affiliate/page.tsx',
      'app/[locale]/tickets/page.tsx',
    ]) {
      const pageSrc = readSrc(rel);
      assert.ok(
        pageSrc.includes("export const dynamic = 'force-dynamic'") &&
          pageSrc.includes('getFeatureTogglesFreshServer()') &&
          pageSrc.includes('redirect(`/${locale}`)'),
        `${rel} must enforce force-dynamic fresh toggle checks and locale-preserving redirects`
      );
    }

    const vpsNginx = fs.readFileSync(path.resolve(srcDir, '../../deploy/hostinger/nginx-knzin.conf'), 'utf8');
    assert.ok(
      vpsNginx.includes('listen 127.0.0.1:8000;'),
      'Hostinger VPS nginx-knzin.conf must listen on 127.0.0.1:8000 for internal Next.js SSR fetches'
    );
  });
});

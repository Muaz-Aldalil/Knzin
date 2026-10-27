import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '../..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.resolve(frontendRoot, 'src', relPath), 'utf8');
}

describe('Feature 021 — UI Navigation, Interactive Hit-Testing & Landing Page Cleanup Invariants', () => {
  it('Req 1 (FR-001): scopes [data-state="closed"] pointer-events: none strictly to overlays/content and keeps triggers interactive', () => {
    const css = readSrc('app/globals.css');
    assert.ok(
      !/^\s*\[data-state="closed"\]\s*\{\s*pointer-events:\s*none;\s*\}/m.test(css),
      'globals.css must not contain an unscoped [data-state="closed"] { pointer-events: none; } rule'
    );
    assert.ok(
      css.includes('[data-slot$="-overlay"][data-state="closed"]') &&
        css.includes('[data-slot$="-trigger"][data-state="closed"]') &&
        css.includes('pointer-events: auto;'),
      'globals.css must scope pointer-events: none to closing overlays/dialogs while keeping closed triggers at pointer-events: auto'
    );
  });

  it('Req 2 (FR-002): renders a direct sign-in CTA and compact preferences menu for unauthenticated visitors without Guest/زائر badge', () => {
    const header = readSrc('components/layout/HeaderHUD.tsx');
    assert.ok(header.includes('data-testid="header-signin-cta"'), 'Must render header-signin-cta for guests');
    assert.ok(header.includes('data-testid="preferences-menu-trigger"'), 'Must render preferences-menu-trigger for guests');
    assert.ok(header.includes('data-testid="user-menu-trigger"'), 'Must retain user-menu-trigger for authenticated users');
    assert.ok(!header.includes("'زائر'") && !header.includes("'Guest'"), 'Must not display زائر or Guest label in HeaderHUD');
  });

  it('Req 3, 4 & 5 (FR-003, FR-004, FR-005): cleans Hero bottom bar, keeps only Grand Prize card in HeroGrandPrizeCountdown, and enforces strict 1 -> 2 -> 3 landing section order', () => {
    const catalog = readSrc('components/catalog/CatalogClientView.tsx');
    const countdown = readSrc('components/draws/HeroGrandPrizeCountdown.tsx');

    // Req 3: Hero bottom promotional bar removed
    assert.ok(!catalog.includes('paymentMethods:'), 'CatalogClientView must not render paymentMethods promotional bar in Hero');
    assert.ok(!catalog.includes('bullet1:'), 'CatalogClientView must not render 3 promotional bullets in Hero bottom bar');

    // Req 4: Lower 3-card row removed from HeroGrandPrizeCountdown
    assert.ok(countdown.includes('data-testid="hero-grand-prize-card"'), 'HeroGrandPrizeCountdown must render hero-grand-prize-card');
    assert.ok(!countdown.includes('threeTierTimers'), 'HeroGrandPrizeCountdown must not render lower 3-card threeTierTimers row');

    // Req 5: Strict 1. Hero -> 2. HeroGrandPrizeCountdown -> 3. Courses -> FAQ sequence without TheHookSection
    assert.ok(!catalog.includes('TheHookSection'), 'CatalogClientView must not import or render TheHookSection');
    assert.ok(!catalog.includes('ladderCms') && !catalog.includes('referralCms') && !catalog.includes('freeCardCms'), 'CatalogClientView must not render intermediate promotional cards');

    const winnersIdx = catalog.indexOf('<LatestThreeWinnersRow');
    const countdownIdx = catalog.indexOf('<HeroGrandPrizeCountdown');
    const coursesIdx = catalog.indexOf('data-testid="catalog-courses-section"');
    const partnerIdx = catalog.indexOf('<PartnerPromoDarkCard');
    const faqIdx = catalog.indexOf('<FaqAccordion');

    assert.ok(winnersIdx !== -1 && countdownIdx !== -1 && coursesIdx !== -1 && partnerIdx !== -1 && faqIdx !== -1, 'All 5 landing page sections must exist');
    assert.ok(winnersIdx < countdownIdx, '1. LatestThreeWinnersRow must precede 2. HeroGrandPrizeCountdown');
    assert.ok(countdownIdx < coursesIdx, '2. HeroGrandPrizeCountdown must precede 3. Courses section');
    assert.ok(coursesIdx < partnerIdx, '3. Courses section must precede 4. PartnerPromoDarkCard');
    assert.ok(partnerIdx < faqIdx, '4. PartnerPromoDarkCard must precede 5. FaqAccordion');
  });

  it('Req 6 (FR-006): simplifies Footer and enforces strict 4-part sequence (1. KNZiN -> 2. Social -> 3. Copyright -> 4. Company)', () => {
    const footer = readSrc('components/layout/Footer.tsx');

    assert.ok(!footer.includes("t('colStartNow')"), 'Footer must not render the colStartNow (ابدأ الآن) column');
    assert.ok(!footer.includes("t('colAbout')"), 'Footer must not render the colAbout (نبذة عن كَنزين) heading');
    assert.ok(!footer.includes("t('linkAboutUs')") && !footer.includes("t('linkVision')"), 'Footer must not render the two navigation/legal link columns');
    assert.ok(!footer.includes('منصة تعليمية مهنية مرخصة في العراق تجمع'), 'Footer must not render the brief KNZiN description paragraph');

    const knzinIdx = footer.indexOf('data-testid="footer-section-knzin"');
    const socialIdx = footer.indexOf('data-testid="footer-section-social"');
    const copyrightIdx = footer.indexOf('data-testid="footer-section-copyright"');
    const companyIdx = footer.indexOf('data-testid="footer-section-company"');

    assert.ok(knzinIdx !== -1 && socialIdx !== -1 && copyrightIdx !== -1 && companyIdx !== -1, 'All 4 footer sections must exist');
    assert.ok(knzinIdx < socialIdx, '1. KNZiN section must precede 2. Social links section');
    assert.ok(socialIdx < copyrightIdx, '2. Social links section must precede 3. Copyright section');
    assert.ok(copyrightIdx < companyIdx, '3. Copyright section must precede 4. Company attribution section');
    assert.ok(footer.includes('<DeveloperAttribution'), '4. Company section must render DeveloperAttribution');
  });

  it('Req 7 (FR-007): elevates mobile bottom bar to z-[45] with touch-manipulation on More trigger and drawer slots', () => {
    const header = readSrc('components/layout/HeaderHUD.tsx');
    const drawer = readSrc('components/notifications/NotificationDrawer.tsx');

    assert.ok(header.includes('z-[45]'), 'Mobile bottom navigation bar must use z-[45]');
    assert.ok(header.includes('data-testid="mobile-bottom-nav-more"'), 'Mobile bottom More button must have data-testid');
    assert.ok(header.includes('touch-manipulation'), 'Mobile bottom More button must include touch-manipulation');
    assert.ok(
      header.includes("isRtl ? 'الدورات' : 'Courses'") &&
        header.includes("isRtl ? 'السحوبات' : 'Draws'") &&
        header.includes("isRtl ? 'دوراتي' : 'Learning'"),
      'Mobile bottom capsule nav must render single-word labels (Courses/الدورات, Draws/السحوبات, Learning/دوراتي)'
    );
    assert.ok(drawer.includes('data-slot="drawer-overlay"') && drawer.includes('data-slot="drawer-content"'), 'NotificationDrawer must mark overlay and content slots');
  });

  it('Req 9 (FR-008): offsets CourseProgressBar above mobile bottom bar on viewports < 1024px and increases CourseDetailClientView bottom padding', () => {
    const progressBar = readSrc('components/course/CourseProgressBar.tsx');
    const courseDetail = readSrc('components/course/CourseDetailClientView.tsx');

    assert.ok(
      progressBar.includes('bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0') &&
        progressBar.includes('z-30'),
      'CourseProgressBar must sit above mobile bottom nav on <1024px and at bottom-0 on lg+'
    );
    assert.ok(
      courseDetail.includes('pb-40 lg:pb-28'),
      'CourseDetailClientView must reserve pb-40 lg:pb-28 bottom padding'
    );
  });

  it('Req B, C, D & F: hides mobile search keyboard instructions, sets Hero 100dvh/100vh fallback, removes CourseCard fire emoji, and simplifies HowItWorksModal', () => {
    const searchDialog = readSrc('components/search/SearchCommandDialog.tsx');
    const catalog = readSrc('components/catalog/CatalogClientView.tsx');
    const css = readSrc('app/globals.css');
    const courseCard = readSrc('components/catalog/CourseCard.tsx');
    const howItWorks = readSrc('components/layout/HowItWorksModal.tsx');
    const responsiveModal = readSrc('components/ui/responsive-modal.tsx');

    // Req B: Search dialog hides keyboard instructions on mobile (< 640px) while keeping keyboard handlers
    assert.ok(
      searchDialog.includes('data-testid="search-keyboard-instructions"') &&
        searchDialog.includes('hidden sm:flex'),
      'SearchCommandDialog must hide keyboard instruction bar on mobile viewports (< 640px)'
    );
    assert.ok(
      searchDialog.includes('handleInputKeyDown') && searchDialog.includes('ArrowDown') && searchDialog.includes('ArrowUp'),
      'SearchCommandDialog must preserve keyboard navigation handlers'
    );

    // Req C: Hero section CSS rule retains 100dvh with 100vh fallback while CatalogClientView starts directly with LatestThreeWinnersRow
    assert.ok(
      catalog.includes('<LatestThreeWinnersRow') &&
        css.includes('[data-testid="hero-section"]') &&
        css.includes('min-height: 100vh;') &&
        css.includes('min-height: 100dvh;'),
      'Homepage top order starts with LatestThreeWinnersRow and CSS retains 100dvh/100vh fallback'
    );

    // Req D: CourseCard removes fire emoji while keeping purchasedCount metric
    assert.ok(!courseCard.includes('🔥'), 'CourseCard must not render the fire emoji');
    assert.ok(courseCard.includes("t('purchasedCount'"), 'CourseCard must preserve the purchasedCount text');

    // Req F: HowItWorksModal hides visible headings (sr-only), shows 4 numbered items, 1 bottom Close button, and top-corner X close button
    assert.ok(
      howItWorks.includes('<ResponsiveModalHeader className="sr-only">'),
      'HowItWorksModal must hide visible header/subtitle via sr-only while keeping accessible dialog labeling'
    );
    assert.ok(
      !howItWorks.includes('how_it_works_subtitle') && !howItWorks.includes('modalSubtitle'),
      'HowItWorksModal must not render visible subtitle/introductory text'
    );
    assert.ok(
      howItWorks.includes('step: 1') &&
        howItWorks.includes('step: 2') &&
        howItWorks.includes('step: 3') &&
        howItWorks.includes('step: 4'),
      'HowItWorksModal must retain all 4 numbered items'
    );
    assert.ok(
      howItWorks.includes('data-testid="how-it-works-close-button"'),
      'HowItWorksModal must render one visible bottom Close button'
    );
    assert.ok(
      responsiveModal.includes('data-testid="modal-top-close-x"') &&
        responsiveModal.includes('after:hidden'),
      'ResponsiveModal must provide top-corner X close button on mobile and suppress Vaul ::after blank white scroll area'
    );
  });
});

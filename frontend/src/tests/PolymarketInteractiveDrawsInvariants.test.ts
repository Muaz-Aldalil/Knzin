import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const srcRoot = path.resolve(__dirname, '..');
const backendRoot = path.resolve(__dirname, '../../../backend');

describe('Feature 025: Polymarket Interactive Draws, Last 3 Winners Row, Search +15%, and How It Works 13%/87% Stepper Invariants', () => {
  describe('US1: Hero 2-Column Showcase Grid (Compact Last 3 Winners Small Cards + 3-Draw FAQ-Style Accordion Timer Cards)', () => {
    it('renders LatestThreeWinnersRow with 3 compact small pill cards showing circular avatar, first name + flag, and ($Amount)', () => {
      const winnersSrc = fs.readFileSync(
        path.join(srcRoot, 'components/draws/LatestThreeWinnersRow.tsx'),
        'utf8'
      );

      assert.ok(
        winnersSrc.includes('data-testid="latest-three-winners-row"'),
        'LatestThreeWinnersRow must render section with data-testid="latest-three-winners-row"'
      );
      assert.ok(
        winnersSrc.includes('.slice(0, 3)'),
        'LatestThreeWinnersRow must slice exactly 3 latest winners'
      );
      assert.ok(
        winnersSrc.includes('data-testid="latest-winners-compact-grid"'),
        'LatestThreeWinnersRow must render compact small cards grid'
      );
      assert.ok(
        winnersSrc.includes('latest-winner-card-') &&
          winnersSrc.includes('latest-winner-avatar-') &&
          winnersSrc.includes('latest-winner-first-name-') &&
          winnersSrc.includes('latest-winner-prize-'),
        'Each compact winner card must expose avatar, first-name, and prize test IDs'
      );
    });

    it('renders Hero 2-column grid (Winners section + Draws section) directly above the courses section', () => {
      const catalogSrc = fs.readFileSync(
        path.join(srcRoot, 'components/catalog/CatalogClientView.tsx'),
        'utf8'
      );

      const showcaseIdx = catalogSrc.indexOf('data-testid="draws-and-winners-showcase"');
      const winnersIdx = catalogSrc.indexOf('<LatestThreeWinnersRow');
      const countdownIdx = catalogSrc.indexOf('<HeroGrandPrizeCountdown');
      const coursesIdx = catalogSrc.indexOf('data-testid="catalog-courses-section"');

      assert.ok(showcaseIdx !== -1, 'CatalogClientView must contain draws-and-winners-showcase');
      assert.ok(
        catalogSrc.includes('grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-start') &&
          catalogSrc.includes('data-testid="showcase-winners-col"') &&
          catalogSrc.includes('data-testid="showcase-draw-card-col"'),
        'CatalogClientView must render a 2-column desktop grid containing showcase-winners-col and showcase-draw-card-col'
      );
      assert.ok(
        catalogSrc.includes('pb-6 sm:pb-8 border-b border-border-subtle'),
        'CatalogClientView must render a separation line and bottom padding under draws-and-winners-showcase before the courses section'
      );
      assert.ok(
        showcaseIdx < winnersIdx && winnersIdx < countdownIdx && countdownIdx < coursesIdx,
        'DOM source order must keep draws-and-winners-showcase -> LatestThreeWinnersRow -> HeroGrandPrizeCountdown -> catalog-courses-section'
      );
    });

    it('eager-loads winner.ticket.user in DrawController and exposes first_name and avatar_url in DrawWinnerResource', () => {
      const controllerSrc = fs.readFileSync(
        path.join(backendRoot, 'app/Http/Controllers/DrawController.php'),
        'utf8'
      );
      const resourceSrc = fs.readFileSync(
        path.join(backendRoot, 'app/Http/Resources/DrawWinnerResource.php'),
        'utf8'
      );

      assert.ok(
        controllerSrc.includes("Draw::with(['prize', 'winner.ticket.user'])"),
        'DrawController@concluded must eager-load winner.ticket.user'
      );
      assert.ok(
        resourceSrc.includes("'first_name'") && resourceSrc.includes("'avatar_url'"),
        'DrawWinnerResource must expose first_name and avatar_url inside winner payload'
      );
    });
  });

  describe('US2: Interactive 3-Draw FAQ-Style Accordion Timer Cards', () => {
    it('renders Monthly ($100,000), Weekly ($30,000), and Daily ($6,000) accordion draw cards with first draw open by default and chevron down arrow revealing the timer', () => {
      const heroDrawSrc = fs.readFileSync(
        path.join(srcRoot, 'components/draws/HeroGrandPrizeCountdown.tsx'),
        'utf8'
      );

      assert.ok(
        heroDrawSrc.includes("['monthly', 'weekly', 'daily', 'hourly']"),
        'HeroGrandPrizeCountdown must define canonical draw tracks (monthly, weekly, daily, hourly)'
      );
      assert.ok(
        heroDrawSrc.includes('100,000') &&
          heroDrawSrc.includes('30,000') &&
          heroDrawSrc.includes('6,000'),
        'HeroGrandPrizeCountdown must include $100,000, $30,000, and $6,000 prize amounts'
      );
      assert.ok(
        heroDrawSrc.includes('data-testid={`draw-accordion-trigger-${drawCard.tier}`}') &&
          heroDrawSrc.includes('data-testid={`draw-accordion-chevron-${drawCard.tier}`}') &&
          heroDrawSrc.includes('data-testid={`draw-accordion-panel-${drawCard.tier}`}'),
        'HeroGrandPrizeCountdown must render FAQ-style accordion trigger, down-arrow chevron, and timer panel for each draw card'
      );
      assert.ok(
        heroDrawSrc.includes('openDrawId === undefined ? String(threeDrawCards[0]?.id) : openDrawId'),
        'HeroGrandPrizeCountdown must open the first draw card by default'
      );
      assert.ok(
        heroDrawSrc.includes('bg-surface') &&
          heroDrawSrc.includes('border-border-subtle') &&
          heroDrawSrc.includes('text-content-primary') &&
          !heroDrawSrc.includes('TierIcon') &&
          !heroDrawSrc.includes('🏆') &&
          !heroDrawSrc.includes('📅') &&
          !heroDrawSrc.includes('⏱️'),
        'HeroGrandPrizeCountdown must use semantic light/dark design tokens with zero decorative tier icons or emojis'
      );

      const countdownClockSrc = fs.readFileSync(
        path.join(srcRoot, 'components/draws/CountdownClock.tsx'),
        'utf8'
      );
      assert.ok(
        countdownClockSrc.includes("variant === 'overlay'") &&
          countdownClockSrc.includes('bg-slate-950/95 border border-white/25 text-white font-black') &&
          countdownClockSrc.includes('text-amber-300 font-black'),
        'CountdownClock must implement high-contrast overlay digit wells and white/gold labels'
      );

      const globalsCss = fs.readFileSync(
        path.join(srcRoot, 'app/globals.css'),
        'utf8'
      );

      assert.ok(
        globalsCss.includes('@property --draw-border-angle') &&
          globalsCss.includes('@keyframes draw-border-spin') &&
          globalsCss.includes('.draw-card-animated-border') &&
          heroDrawSrc.includes('draw-card-animated-border') &&
          heroDrawSrc.includes('DRAW_IMMINENT_WINDOW_MS = 3 * 60 * 60 * 1000') &&
          heroDrawSrc.includes('knzin_draw_3h_notified_'),
        'Promotional draw card must activate the animated moving gradient border, edge glow, and user notification only when 3 hours or less remain on the draw timer'
      );
    });
  });

  describe('US3: Search Results Dropdown Expanded Horizontally (+15% Left & Right) with Horizontal Result Rows', () => {
    it('expands search dropdown horizontally (-start-[15%] w-[508px] xl:w-[628px]) and lays out search results horizontally while preserving mobile (< 640px)', () => {
      const searchSrc = fs.readFileSync(
        path.join(srcRoot, 'components/search/SearchCommandDialog.tsx'),
        'utf8'
      );

      assert.ok(
        searchSrc.includes('-start-[15%] w-[508px] xl:w-[628px]'),
        'Desktop/tablet search dropdown must expand horizontally from both sides (-start-[15%] w-[508px] xl:w-[628px])'
      );
      assert.ok(
        searchSrc.includes('sm:flex-row sm:items-center'),
        'Search result rows must lay out horizontally across the expanded popup width'
      );
      assert.ok(
        searchSrc.includes("'start-0 w-full'") && searchSrc.includes('max-h-[60vh] sm:max-h-[69vh]'),
        'Mobile must stay start-0 w-full and max-h-[60vh] while desktop/tablet max-height scales +15% to sm:max-h-[69vh]'
      );
      assert.ok(
        searchSrc.includes('px-4 py-3 sm:px-5 sm:py-3.5'),
        'Result item padding must remain px-4 py-3 on mobile and scale +15% to sm:px-5 sm:py-3.5 on tablet/desktop'
      );
    });
  });

  describe('US4: How KNZiN Works Old Section Removal & 13% / 87% Stepper Buttons', () => {
    it('removes the old 4-step inline text strip from HowItWorksBottomBar, removes the underlying mobile Drawer sheet via forceDialog, keeps visible card text, and animates step transitions smoothly', () => {
      const bottomBarSrc = fs.readFileSync(
        path.join(srcRoot, 'components/layout/HowItWorksBottomBar.tsx'),
        'utf8'
      );
      const modalSrc = fs.readFileSync(
        path.join(srcRoot, 'components/layout/HowItWorksModal.tsx'),
        'utf8'
      );
      const tourProviderSrc = fs.readFileSync(
        path.join(srcRoot, 'components/tour/TourProvider.tsx'),
        'utf8'
      );

      assert.ok(
        !bottomBarSrc.includes('grid-cols-1 sm:grid-cols-2 lg:grid-cols-4') &&
          !bottomBarSrc.includes('step1_title'),
        'HowItWorksBottomBar must not render the old 4-step inline strip underneath the modal'
      );
      assert.ok(
        modalSrc.includes('forceDialog') &&
          modalSrc.includes('hideCloseButton') &&
          modalSrc.includes('rounded-2xl'),
        'HowItWorksModal must pass forceDialog and hideCloseButton so the underlying mobile Vaul Drawer bottom-sheet card never renders underneath the floating card'
      );
      assert.ok(
        modalSrc.includes('transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]') &&
          modalSrc.includes('currentStep.title') &&
          modalSrc.includes('currentStep.desc') &&
          !modalSrc.includes('<div className="sr-only">\n                  <h4>{currentStep.title}</h4>') &&
          !tourProviderSrc.includes("startTour('public')"),
        'HowItWorksModal must keep visible title and description text on every card and smoothly transition both artwork and text across steps'
      );
    });

    it('renders Previous button at 13% width and Next button at 87% width inside HowItWorksModal', () => {
      const modalSrc = fs.readFileSync(
        path.join(srcRoot, 'components/layout/HowItWorksModal.tsx'),
        'utf8'
      );

      assert.ok(
        modalSrc.includes('data-testid="how-it-works-prev-cta"') &&
          modalSrc.includes('w-[13%]'),
        'HowItWorksModal must render Previous button with data-testid="how-it-works-prev-cta" and w-[13%]'
      );
      assert.ok(
        modalSrc.includes('data-testid="how-it-works-primary-cta"') &&
          modalSrc.includes('w-[87%]'),
        'HowItWorksModal must render Next/Get Started button with data-testid="how-it-works-primary-cta" and w-[87%]'
      );
    });
  });
});

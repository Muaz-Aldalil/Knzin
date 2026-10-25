import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const srcRoot = path.resolve(__dirname, '..');
const backendRoot = path.resolve(__dirname, '../../../backend');

describe('Feature 025: Polymarket Interactive Draws, Last 3 Winners Row, Search +15%, and How It Works 13%/87% Stepper Invariants', () => {
  describe('US1: Polymarket Split Showcase (Left Draw Card + Right Winners on Desktop; Winners First then Draw Card on Resize)', () => {
    it('renders LatestThreeWinnersRow with 3 cards showing profile image, first name beside it, and prize below it', () => {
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
        winnersSrc.includes('data-testid="latest-winners-horizontal-box"') &&
          winnersSrc.includes('data-testid="latest-winners-horizontal-track"'),
        'LatestThreeWinnersRow must render a single horizontal box at a time'
      );
      assert.ok(
        winnersSrc.includes('latest-winner-card-') &&
          winnersSrc.includes('latest-winner-avatar-') &&
          winnersSrc.includes('latest-winner-first-name-') &&
          winnersSrc.includes('latest-winner-prize-') &&
          winnersSrc.includes('translateX(-${safeIndex * 100}%)'),
        'Each winner card must expose avatar, first-name, and prize test IDs inside the horizontal single-box slider'
      );
    });

    it('renders Draw Card on Left (lg:order-1 lg:col-span-8) and Winners on Right (lg:order-2 lg:col-span-4) on Desktop, and Winners First (order-1) then Draw Card (order-2) when resized', () => {
      const catalogSrc = fs.readFileSync(
        path.join(srcRoot, 'components/catalog/CatalogClientView.tsx'),
        'utf8'
      );

      const heroIdx = catalogSrc.indexOf('data-testid="hero-section"');
      const showcaseIdx = catalogSrc.indexOf('data-testid="draws-and-winners-showcase"');
      const winnersIdx = catalogSrc.indexOf('<LatestThreeWinnersRow');
      const countdownIdx = catalogSrc.indexOf('<HeroGrandPrizeCountdown');

      assert.ok(heroIdx !== -1 && showcaseIdx !== -1, 'CatalogClientView must contain hero-section and draws-and-winners-showcase');
      assert.ok(
        catalogSrc.includes('order-1 lg:order-2 lg:col-span-4') &&
          catalogSrc.includes('order-2 lg:order-1 lg:col-span-8'),
        'CatalogClientView must place Winners first on resize / right on desktop (order-1 lg:order-2 lg:col-span-4) and Draw Card second on resize / left on desktop (order-2 lg:order-1 lg:col-span-8)'
      );
      assert.ok(
        catalogSrc.includes('pb-8 sm:pb-10 border-b border-border-subtle'),
        'CatalogClientView must render a separation line and bottom padding under draws-and-winners-showcase before the courses section'
      );
      assert.ok(
        heroIdx < winnersIdx && winnersIdx < countdownIdx,
        'DOM source order must keep hero-section -> LatestThreeWinnersRow -> HeroGrandPrizeCountdown'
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

  describe('US2: Interactive 3-Card Hero Draw Carousel, In-Image Timer Overlay & Dynamic Draw Name Heading', () => {
    it('switches between Monthly ($100,000), Weekly ($30,000), and Daily ($6,000) cards with in-image countdown timer, 3 dots, 2 directional draw-name buttons, and dynamic active draw heading', () => {
      const heroDrawSrc = fs.readFileSync(
        path.join(srcRoot, 'components/draws/HeroGrandPrizeCountdown.tsx'),
        'utf8'
      );

      assert.ok(
        heroDrawSrc.includes("['monthly', 'weekly', 'daily']"),
        'HeroGrandPrizeCountdown must define all 3 canonical draw tracks (monthly, weekly, daily)'
      );
      assert.ok(
        heroDrawSrc.includes('100,000') &&
          heroDrawSrc.includes('30,000') &&
          heroDrawSrc.includes('6,000'),
        'HeroGrandPrizeCountdown must include $100,000, $30,000, and $6,000 prize amounts'
      );
      assert.ok(
        heroDrawSrc.includes('data-testid="hero-draw-image-timer-overlay"') &&
          heroDrawSrc.includes('data-testid="hero-in-image-timer"'),
        'HeroGrandPrizeCountdown must render the license status and countdown timer directly inside the prize image overlay container'
      );
      assert.ok(
        heroDrawSrc.includes('data-testid={`hero-draw-dot-${idx}`}'),
        'HeroGrandPrizeCountdown must render 3 bottom progress indicator dots'
      );
      assert.ok(
        heroDrawSrc.includes('data-testid="hero-draw-prev-btn"') &&
          heroDrawSrc.includes('data-testid="hero-draw-next-btn"') &&
          heroDrawSrc.includes('{prevDrawName}') &&
          heroDrawSrc.includes('{nextDrawName}'),
        'HeroGrandPrizeCountdown must render 2 directional buttons displaying the previous and next draw names'
      );
      assert.ok(
        heroDrawSrc.includes('data-testid="hero-active-draw-heading"') &&
          heroDrawSrc.includes('{activeDrawName}'),
        'HeroGrandPrizeCountdown must render the active draw name dynamically in the All Markets heading slot below the card'
      );
      assert.ok(
        heroDrawSrc.includes('variant="overlay"') &&
          heroDrawSrc.includes('bg-slate-950/80 backdrop-blur-md border border-white/20'),
        'HeroGrandPrizeCountdown must render the in-image timer with high-contrast variant="overlay" and glassmorphic dark backing plate'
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

      const catalogSrc = fs.readFileSync(
        path.join(srcRoot, 'components/catalog/CatalogClientView.tsx'),
        'utf8'
      );
      const globalsCss = fs.readFileSync(
        path.join(srcRoot, 'app/globals.css'),
        'utf8'
      );
      const publicRoot = path.resolve(srcRoot, '../public');

      assert.ok(
        catalogSrc.includes('/images/hero/hero-direction-1-architectural-stage.jpg') &&
          catalogSrc.includes('/images/hero/hero-direction-1-architectural-stage-mobile.jpg') &&
          fs.existsSync(path.join(publicRoot, 'images/hero/hero-direction-1-architectural-stage-mobile.jpg')) &&
          catalogSrc.includes('data-testid="hero-stage-backdrop"') &&
          !catalogSrc.includes('Buy any part for $2.00 (1 draw ticket)'),
        'CatalogClientView must render both desktop and mobile 3D architectural stage hero images and keep defaultHookSubheading free of duplicate pricing copy'
      );

      const heroStartIdx = catalogSrc.indexOf('data-testid="hero-section"');
      const heroEndIdx = catalogSrc.indexOf('</section>', heroStartIdx);
      const heroBlock = catalogSrc.slice(heroStartIdx, heroEndIdx);

      assert.ok(
        heroBlock.includes('w-screen max-w-[100vw]') &&
          heroBlock.includes('-mt-16 pt-16') &&
          heroBlock.includes('data-testid="hero-top-nav-and-news-belt"') &&
          !heroBlock.includes('max-w-6xl') &&
          heroBlock.includes('<ActivityTicker variant="hero" />') &&
          heroBlock.includes('<ContentUpdateNotification') &&
          !heroBlock.includes('radial-gradient(ellipse_at_center'),
        'Hero section must span full page width (100vw), pull up behind the sticky glassy top navbar (-mt-16 pt-16), integrate ActivityTicker and ContentUpdateNotification inside the Hero stage, and remove heavy radial dark scrims'
      );

      assert.ok(
        globalsCss.includes('@property --draw-border-angle') &&
          globalsCss.includes('@keyframes draw-border-spin') &&
          globalsCss.includes('.draw-card-animated-border') &&
          heroDrawSrc.includes('draw-card-animated-border') &&
          heroDrawSrc.includes('DRAW_IMMINENT_WINDOW_MS = 3 * 60 * 60 * 1000') &&
          heroDrawSrc.includes('activeRemainingMs <= DRAW_IMMINENT_WINDOW_MS') &&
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


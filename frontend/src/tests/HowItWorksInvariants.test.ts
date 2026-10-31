import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import arMessages from '../../messages/ar.json';
import enMessages from '../../messages/en.json';

const srcRoot = path.resolve(__dirname, '..');
const publicRoot = path.resolve(__dirname, '../../public');

describe('User Story 1: How It Works Invariants', () => {
  describe('Bilingual Localization Synchronization', () => {
    it('ar.json and en.json have 100% key parity in howItWorks namespace', () => {
      const ar = (arMessages as any).howItWorks;
      const en = (enMessages as any).howItWorks;

      assert.ok(ar, 'ar.json must have howItWorks namespace');
      assert.ok(en, 'en.json must have howItWorks namespace');

      const arKeys = Object.keys(ar).sort();
      const enKeys = Object.keys(en).sort();

      assert.deepEqual(arKeys, enKeys, 'howItWorks translation keys must be 100% synchronized');
    });

    it('contains trigger, title, previous, next, getStarted, welcomeTitle, and close keys', () => {
      const ar = (arMessages as any).howItWorks;
      const en = (enMessages as any).howItWorks;

      assert.equal(ar.trigger, 'كيف تعمل كنزين؟');
      assert.equal(en.trigger, 'How It Works');
      assert.ok(ar.title);
      assert.ok(en.title);
      assert.equal(ar.previous, 'السابق');
      assert.equal(en.previous, 'Previous');
      assert.equal(ar.next, 'التالي');
      assert.equal(en.next, 'Next');
      assert.equal(ar.getStarted, 'ابدأ الآن');
      assert.equal(en.getStarted, 'Get Started');
      assert.ok(ar.welcomeTitle);
      assert.ok(en.welcomeTitle);
      assert.ok(ar.close);
      assert.ok(en.close);
    });
  });

  describe('3-Step Canonical Sequence Invariants', () => {
    it('defines canonical steps with required pricing and reward invariants', () => {
      const ar = (arMessages as any).howItWorks;
      const en = (enMessages as any).howItWorks;

      // Step 1: Course & Skill (individual part or full bundle, without hardcoded $2/$10)
      assert.ok(ar.step1_title.includes('1'));
      assert.ok(en.step1_title.includes('1'));
      assert.ok(ar.step1_desc.includes('جزء') && ar.step1_desc.includes('الباقة الكاملة'));
      assert.ok(en.step1_desc.toLowerCase().includes('part') && en.step1_desc.toLowerCase().includes('bundle'));
      assert.ok(!ar.step1_desc.includes('2$') && !ar.step1_desc.includes('10$'));
      assert.ok(!en.step1_desc.includes('$2') && !en.step1_desc.includes('$10'));

      // Step 2: Tickets
      assert.ok(ar.step2_title.includes('2'));
      assert.ok(en.step2_title.includes('2'));
      assert.ok(ar.step2_desc.includes('تذكرة') || ar.step2_desc.includes('تذاكر'));
      assert.ok(en.step2_desc.toLowerCase().includes('ticket'));

      // Step 3: Transparent Live Draw
      assert.ok(ar.step3_title.includes('3'));
      assert.ok(en.step3_title.includes('3'));
      assert.ok(ar.step3_desc.includes('يوتيوب') || ar.step3_desc.includes('سحب'));
      assert.ok(en.step3_desc.toLowerCase().includes('youtube') || en.step3_desc.toLowerCase().includes('draw'));
    });

    it('renders bespoke English and Arabic stage illustrations and conditionally renders the Login/Sign-Up stage only when unauthenticated', () => {
      const modalSrc = fs.readFileSync(
        path.join(srcRoot, 'components/layout/HowItWorksModal.tsx'),
        'utf8'
      );

      for (const file of [
        'step-1-course.jpg',
        'step-2-tickets.jpg',
        'step-3-draws.jpg',
        'step-4-partner.jpg',
        'step-1-course-ar.jpg',
        'step-2-tickets-ar.jpg',
        'step-3-draws-ar.jpg',
        'step-4-partner-ar.jpg',
      ]) {
        assert.ok(
          fs.existsSync(path.join(publicRoot, 'images/how-it-works', file)),
          `Stage illustration ${file} must exist in public/images/how-it-works/`
        );
        assert.ok(
          modalSrc.includes(`/images/how-it-works/${file}`),
          `HowItWorksModal must reference /images/how-it-works/${file}`
        );
      }

      assert.ok(
        modalSrc.includes('showAuthStage && !isUserAuthenticated'),
        'HowItWorksModal must conditionally render the Login/Sign-Up stage ONLY when !isUserAuthenticated'
      );
      assert.ok(
        modalSrc.includes('if (isUserAuthenticated)') && modalSrc.includes('onOpenChange(false)'),
        'HowItWorksModal must close immediately on Get Started when user is already logged in'
      );
    });

    it('keeps HowItWorksBottomBar centered and dismissable via a cross (X) icon button', () => {
      const bottomBarSrc = fs.readFileSync(
        path.join(srcRoot, 'components/layout/HowItWorksBottomBar.tsx'),
        'utf8'
      );

      assert.ok(
        bottomBarSrc.includes('justify-center') &&
          bottomBarSrc.includes('data-testid="how-it-works-bar-trigger"'),
        'HowItWorksBottomBar must horizontally center the trigger button'
      );
      assert.ok(
        bottomBarSrc.includes('knzin_how_it_works_bar_dismissed_v1') &&
          bottomBarSrc.includes('handleDismiss') &&
          bottomBarSrc.includes('data-testid="how-it-works-bar-dismiss"') &&
          bottomBarSrc.includes('<X ') &&
          bottomBarSrc.includes('Dismiss bar') &&
          bottomBarSrc.includes('إخفاء الشريط'),
        'HowItWorksBottomBar must be dismissable via a cross (X) icon button'
      );
    });

    it('renders SearchCommandDialog as an anchored dropdown underneath the search input without a full-page Dialog overlay', () => {
      const searchSrc = fs.readFileSync(
        path.join(srcRoot, 'components/search/SearchCommandDialog.tsx'),
        'utf8'
      );
      const headerSrc = fs.readFileSync(
        path.join(srcRoot, 'components/layout/HeaderHUD.tsx'),
        'utf8'
      );

      assert.ok(
        !searchSrc.includes('<Dialog ') && !searchSrc.includes('<DialogContent'),
        'SearchCommandDialog must not render a centered full-page Dialog overlay'
      );
      assert.ok(
        searchSrc.includes('data-testid="search-anchored-dropdown-panel"') &&
          searchSrc.includes('absolute top-full') &&
          searchSrc.includes('start-0 w-full'),
        'SearchCommandDialog must render an anchored dropdown panel directly underneath the search input'
      );
      assert.ok(
        searchSrc.includes('TrendingUp') &&
          searchSrc.includes("'Trending'") &&
          searchSrc.includes("'الأكثر بحثاً'"),
        'SearchCommandDialog zero-query dropdown must display Trending header with TrendingUp rows'
      );
      assert.ok(
        headerSrc.includes('variant="desktop"') && headerSrc.includes('variant="mobile"'),
        'HeaderHUD must mount both desktop and mobile anchored search dropdown variants in their existing navbar locations'
      );
    });
  });
});


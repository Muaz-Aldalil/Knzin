import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CMS_DESKTOP_PREVIEW_WIDTH,
  CMS_MOBILE_PREVIEW_WIDTH,
  computeCmsPreviewStageGeometry,
} from '../components/admin/cms/CmsFormLayout';

const srcRoot = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(srcRoot, relPath), 'utf8');
}

describe('Admin CMS Preview Desktop vs. Mobile Point-of-View Regression & Invariants', () => {
  it('scales a 1280px Desktop stage proportionally to fit narrow/mobile and laptop preview hosts while clamping at 100% on ultra-wide hosts', () => {
    const scenarios = [
      {
        label: 'desktop preview on a 320px mobile container scales 1280px down to 320px (25%)',
        viewport: 'desktop' as const,
        availableWidth: 320,
        unscaledHeight: 600,
        expectedTargetWidth: 1280,
        expectedIsScaled: true,
        expectedScaledWidth: 320,
        expectedScaledHeight: 150,
        expectedPercent: 25,
      },
      {
        label: 'desktop preview on a 960px laptop container scales 1280px down to 960px (75%)',
        viewport: 'desktop' as const,
        availableWidth: 960,
        unscaledHeight: 400,
        expectedTargetWidth: 1280,
        expectedIsScaled: true,
        expectedScaledWidth: 960,
        expectedScaledHeight: 300,
        expectedPercent: 75,
      },
      {
        label: 'desktop preview on a 1400px wide host clamps scale at 1.0 (1280px unscaled)',
        viewport: 'desktop' as const,
        availableWidth: 1400,
        unscaledHeight: 500,
        expectedTargetWidth: 1280,
        expectedIsScaled: false,
        expectedScaledWidth: 1280,
        expectedScaledHeight: 500,
        expectedPercent: 100,
      },
      {
        label: 'mobile preview on a 960px desktop host renders a 390px phone frame unscaled',
        viewport: 'mobile' as const,
        availableWidth: 960,
        unscaledHeight: 520,
        expectedTargetWidth: 390,
        expectedIsScaled: false,
        expectedScaledWidth: 390,
        expectedScaledHeight: 520,
        expectedPercent: 100,
      },
      {
        label: 'mobile preview on a 312px ultra-narrow container scales 390px down to 312px (80%)',
        viewport: 'mobile' as const,
        availableWidth: 312,
        unscaledHeight: 500,
        expectedTargetWidth: 390,
        expectedIsScaled: true,
        expectedScaledWidth: 312,
        expectedScaledHeight: 400,
        expectedPercent: 80,
      },
    ];

    assert.equal(CMS_DESKTOP_PREVIEW_WIDTH, 1280);
    assert.equal(CMS_MOBILE_PREVIEW_WIDTH, 390);

    for (const s of scenarios) {
      const geo = computeCmsPreviewStageGeometry(
        s.viewport,
        s.availableWidth,
        s.unscaledHeight
      );
      assert.equal(geo.targetWidth, s.expectedTargetWidth, s.label);
      assert.equal(geo.isScaled, s.expectedIsScaled, s.label);
      assert.equal(geo.scaledWidth, s.expectedScaledWidth, s.label);
      assert.equal(geo.scaledHeight, s.expectedScaledHeight, s.label);
      assert.equal(geo.scalePercent, s.expectedPercent, s.label);
    }
  });

  it('switches CmsFormLayout preview stage between true Desktop POV and Mobile POV without iframes or physical directional CSS classes', () => {
    const cmsLayoutSource = readSrc('components/admin/cms/CmsFormLayout.tsx');
    const globalsCss = readSrc('app/globals.css');

    // Zero-iframe invariant preserved
    assert.equal(cmsLayoutSource.includes('<iframe'), false);

    // Viewport toggle buttons, ARIA pressed state, and viewport data attribute on preview stage
    assert.ok(cmsLayoutSource.includes('data-testid="cms-preview-viewport-desktop"'));
    assert.ok(cmsLayoutSource.includes('data-testid="cms-preview-viewport-mobile"'));
    assert.ok(cmsLayoutSource.includes('data-cms-preview-viewport={previewViewport}'));
    assert.ok(cmsLayoutSource.includes('ResizeObserver'));

    // Hero CMS (/admin/landing/hero) renders distinct Desktop vs Mobile point-of-view stages
    assert.ok(cmsLayoutSource.includes('data-testid="cms-hero-banner-desktop-stage"'));
    assert.ok(cmsLayoutSource.includes('data-testid="cms-hero-banner-mobile-stage"'));
    assert.ok(cmsLayoutSource.includes('data-testid="cms-hero-desktop-showcase-countdown"'));
    assert.ok(cmsLayoutSource.includes('data-testid="cms-hero-desktop-showcase-winners"'));

    // Scoped CSS overrides decouple nested public components from the Admin browser window width
    assert.ok(globalsCss.includes('[data-cms-preview-viewport="desktop"] [data-testid="latest-winners-desktop-stack"]'));
    assert.ok(globalsCss.includes('[data-cms-preview-viewport="mobile"] [data-testid="latest-winners-compact-grid"]'));
    assert.ok(globalsCss.includes('[data-cms-preview-viewport="desktop"] [data-testid="footer-section-knzin"]'));
    assert.ok(globalsCss.includes('[data-cms-preview-viewport="mobile"] [data-testid="footer-section-knzin"]'));

    // RTL Logical Guard: zero forbidden physical directional classes
    const physicalDirectionalRegex =
      /\b(pl-|pr-|ml-|mr-|left-|right-|text-left|text-right|border-l-|border-r-|rounded-l-|rounded-r-)/;
    assert.equal(
      physicalDirectionalRegex.test(cmsLayoutSource),
      false,
      'CmsFormLayout.tsx must use CSS Logical Properties with zero physical left/right classes'
    );
  });
});

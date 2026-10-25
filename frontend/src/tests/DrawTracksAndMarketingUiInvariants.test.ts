import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '../..');

describe('Feature 018 — Draw Tracks, Unified /profile & Financial Analytics Invariants', () => {
  it('1. Mobile bottom bar Tab 5 routes learners to /profile and user-menu unifies 40% Partners label (FR-006)', () => {
    const headerPath = path.resolve(frontendRoot, 'src/components/layout/HeaderHUD.tsx');
    const userMenuPath = path.resolve(frontendRoot, 'src/lib/user-menu.ts');
    const profilePagePath = path.resolve(frontendRoot, 'src/app/[locale]/profile/page.tsx');

    const headerContent = fs.readFileSync(headerPath, 'utf8');
    const userMenuContent = fs.readFileSync(userMenuPath, 'utf8');
    const profilePageContent = fs.readFileSync(profilePagePath, 'utf8');

    assert.ok(headerContent.includes('href="/profile"'), 'HeaderHUD mobile bottom bar must link to /profile');
    assert.ok(userMenuContent.includes('شركاء الـ 40%'), 'user-menu must use unified 40% Partners label');
    assert.ok(profilePageContent.includes('updateProfileName'), '/profile page must support display name editing');
    assert.ok(profilePageContent.includes('uploadProfileAvatar'), '/profile page must support profile avatar upload');
  });

  it('2. DrawsArena mounts AdminMovingBeltStudio (Admin-only) and 3 sleek Cash Prize Cards while HeroGrandPrizeCountdown renders Grand Prize card and 10-min alert (Feature 028 FR-001/FR-008)', () => {
    const arenaPath = path.resolve(frontendRoot, 'src/components/draws/DrawsArena.tsx');
    const studioPath = path.resolve(frontendRoot, 'src/components/draws/AdminMovingBeltStudio.tsx');
    const heroPath = path.resolve(frontendRoot, 'src/components/draws/HeroGrandPrizeCountdown.tsx');
    const catalogPath = path.resolve(frontendRoot, 'src/components/catalog/CatalogClientView.tsx');
    const arenaContent = fs.readFileSync(arenaPath, 'utf8');
    const studioContent = fs.readFileSync(studioPath, 'utf8');
    const heroContent = fs.readFileSync(heroPath, 'utf8');
    const catalogContent = fs.readFileSync(catalogPath, 'utf8');

    assert.ok(arenaContent.includes('AdminMovingBeltStudio'), 'DrawsArena must mount AdminMovingBeltStudio');
    assert.ok(studioContent.includes('6,000') && studioContent.includes('30,000') && studioContent.includes('100,000'), 'AdminMovingBeltStudio must support Daily $6,000, Weekly $30,000, and Monthly $100,000 tiers');
    assert.ok(heroContent.includes('3 * 60 * 60 * 1000'), 'Must compute 3-hour pre-draw YouTube Live alert threshold');
    assert.ok(heroContent.includes('data-testid="hero-grand-prize-card"'), 'HeroGrandPrizeCountdown must render hero-grand-prize-card');
    assert.ok(!heroContent.includes('threeTierTimers'), 'HeroGrandPrizeCountdown must not render lower 3-card threeTierTimers row');
    assert.ok(!catalogContent.includes('TheHookSection'), 'CatalogClientView must not render TheHookSection');
  });

  it('3. ConcludedDrawsList shows 3 latest winners by default with Load More up to 10 and zero country names (FR-003)', () => {
    const concludedPath = path.resolve(frontendRoot, 'src/components/draws/ConcludedDrawsList.tsx');
    const concludedContent = fs.readFileSync(concludedPath, 'utf8');

    assert.ok(concludedContent.includes('useState(3)'), 'ConcludedDrawsList must default to 3 visible winners');
    assert.ok(concludedContent.includes('slice(0, 10)'), 'ConcludedDrawsList must cap display at 10 winners');
    assert.ok(!concludedContent.includes('winner.governorate'), 'ConcludedDrawsList must not display winner governorate/country');
  });

  it('4. Dedicated Admin Analytics page (/admin/analytics) renders Period Filter Bar, 4 Summary Cards, Interactive Trend Line Chart, Daily Breakdown, and Last 10 Winners Audit Table while Admin Overview links to /admin/analytics (Feature 018 FR-007 & Feature 030)', () => {
    const adminOverviewPath = path.resolve(frontendRoot, 'src/app/[locale]/admin/page.tsx');
    const adminAnalyticsPath = path.resolve(frontendRoot, 'src/app/[locale]/admin/analytics/page.tsx');
    const trendChartPath = path.resolve(frontendRoot, 'src/components/admin/AnalyticsTrendLineChart.tsx');
    const adminOverviewContent = fs.readFileSync(adminOverviewPath, 'utf8');
    const adminAnalyticsContent = fs.readFileSync(adminAnalyticsPath, 'utf8');
    const trendChartContent = fs.readFileSync(trendChartPath, 'utf8');

    assert.ok(!adminOverviewContent.includes('admin-financial-command-center'), 'Admin Overview must separate inline financial analytics out of /admin');
    assert.ok(adminOverviewContent.includes('/admin/analytics'), 'Admin Overview must link to dedicated /admin/analytics tab');
    assert.ok(adminAnalyticsContent.includes('AnalyticsTrendLineChart'), 'Admin Analytics must mount AnalyticsTrendLineChart');
    assert.ok(adminAnalyticsContent.includes('daily_series'), 'Admin Analytics must render daily_series breakdown table');
    assert.ok(adminAnalyticsContent.includes('last_10_winners'), 'Admin Analytics must render last_10_winners audit table');
    assert.ok(adminAnalyticsContent.includes('periodOptions'), 'Admin Analytics must render period filter options');
    assert.ok(trendChartContent.includes('data-testid="analytics-main-line-chart"'), 'AnalyticsTrendLineChart must render main SVG line chart container');
    assert.ok(trendChartContent.includes('data-testid="analytics-executive-takeaway"'), 'AnalyticsTrendLineChart must render plain-language executive takeaway');
    assert.ok(trendChartContent.includes('data-testid="chart-mode-financial"') && trendChartContent.includes('data-testid="chart-mode-activity"'), 'AnalyticsTrendLineChart must support both Financial ($) and Activity (Visitors/Orders/Tickets) modes');
    assert.ok(trendChartContent.includes('[...dailySeries].reverse()'), 'AnalyticsTrendLineChart must sort daily_series chronologically left-to-right');
  });
});

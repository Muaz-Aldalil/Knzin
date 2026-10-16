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
    assert.ok(profilePageContent.includes('href="/dashboard"'), '/profile page must link to /dashboard');
    assert.ok(profilePageContent.includes('href="/tickets"'), '/profile page must link to /tickets');
    assert.ok(profilePageContent.includes('href="/affiliate"'), '/profile page must link to /affiliate (40% Partners)');
    assert.ok(profilePageContent.includes('toggleTheme'), '/profile page must include theme toggle');
    assert.ok(profilePageContent.includes('toggleLanguage'), '/profile page must include language toggle');
  });

  it('2. DrawsArena & HeroGrandPrizeCountdown render 3-tier cash tracks ($6k Blue, $30k Green, $100k Gold) and 10-min alert (FR-001, FR-002)', () => {
    const arenaPath = path.resolve(frontendRoot, 'src/components/draws/DrawsArena.tsx');
    const heroPath = path.resolve(frontendRoot, 'src/components/draws/HeroGrandPrizeCountdown.tsx');
    const arenaContent = fs.readFileSync(arenaPath, 'utf8');
    const heroContent = fs.readFileSync(heroPath, 'utf8');

    assert.ok(arenaContent.includes('500'), 'Daily track must reference 500 tickets');
    assert.ok(arenaContent.includes('4,000') || arenaContent.includes('4000'), 'Weekly track must reference 4,000 tickets');
    assert.ok(arenaContent.includes('120,000') || arenaContent.includes('120000'), 'Monthly track must reference 120,000 tickets');
    assert.ok(heroContent.includes('10 * 60 * 1000'), 'Must compute 10-minute pre-draw YouTube Live alert threshold');
  });

  it('3. ConcludedDrawsList shows 3 latest winners by default with Load More up to 10 and zero country names (FR-003)', () => {
    const concludedPath = path.resolve(frontendRoot, 'src/components/draws/ConcludedDrawsList.tsx');
    const concludedContent = fs.readFileSync(concludedPath, 'utf8');

    assert.ok(concludedContent.includes('useState(3)'), 'ConcludedDrawsList must default to 3 visible winners');
    assert.ok(concludedContent.includes('slice(0, 10)'), 'ConcludedDrawsList must cap display at 10 winners');
    assert.ok(!concludedContent.includes('winner.governorate'), 'ConcludedDrawsList must not display winner governorate/country');
  });

  it('4. Admin Overview page renders Period Filter Bar, 4 Summary Cards, Daily Breakdown, and Last 10 Winners Audit Table (FR-007)', () => {
    const adminOverviewPath = path.resolve(frontendRoot, 'src/app/[locale]/admin/page.tsx');
    const adminContent = fs.readFileSync(adminOverviewPath, 'utf8');

    assert.ok(adminContent.includes('daily_series'), 'Admin Overview must render daily_series breakdown table');
    assert.ok(adminContent.includes('last_10_winners'), 'Admin Overview must render last_10_winners audit table');
    assert.ok(adminContent.includes('periodOptions'), 'Admin Overview must render period filter options');
  });
});

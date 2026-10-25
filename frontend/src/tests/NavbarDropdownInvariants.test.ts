/**
 * Navbar Dropdown, Language Placement, and How It Works Invariants Test.
 * Pins the structural contracts and ordering required for:
 * 1. Public Platform Navbar Dropdown (Theme -> Language -> How It Works -> User/Guest Actions)
 * 2. Admin Platform Navbar Shell & Dropdown (Theme -> Language -> How It Works -> Admin Account -> View Platform -> Sign Out)
 * 3. Mobile Sheet and Drawer ordering consistency.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const srcRoot = path.resolve(__dirname, '..');

function read(rel: string): string {
  return fs.readFileSync(path.join(srcRoot, rel), 'utf8');
}

describe('Public Platform Dropdown Invariants', () => {
  const headerHud = read('components/layout/HeaderHUD.tsx');

  it('orders dropdown items strictly: Theme -> Language -> Authenticated Profile & Account Actions (without How KNZiN Works or Interactive Tour replay)', () => {
    const themeIdx = headerHud.indexOf('toggleTheme');
    const langIdx = headerHud.indexOf('toggleLanguage');
    const profileIdx = headerHud.indexOf('data-testid="header-profile-link"');

    assert.ok(themeIdx !== -1, 'Theme toggle must be in dropdown');
    assert.ok(langIdx !== -1, 'Language toggle must be in dropdown');
    assert.ok(profileIdx !== -1, 'Profile / My Account link must be in authenticated dropdown');

    assert.ok(themeIdx < langIdx, 'Language toggle must be placed underneath Theme toggle');
    assert.ok(langIdx < profileIdx, 'Profile link must be placed underneath Language toggle inside authenticated section');

    // Removed entries per Requirement A & G
    assert.ok(!headerHud.includes('setIsHowItWorksOpen'), 'HeaderHUD dropdown must not contain How KNZiN Works entry');
    assert.ok(!headerHud.includes('header-start-tour'), 'HeaderHUD dropdown must not contain Interactive Tour replay entry');
    assert.ok(!headerHud.includes("startTour('public')"), 'HeaderHUD dropdown must not trigger public tour replay');
    assert.ok(!headerHud.includes('Administrator Account') && !headerHud.includes('Learner Account'), 'HeaderHUD dropdown must remove the redundant Administrator Account / Learner Account block under Theme and Language');
    assert.ok(headerHud.includes('id="user-menu-trigger"') && headerHud.includes('data-testid="user-menu-avatar-img"') && headerHud.includes('{firstName}'), 'HeaderHUD must keep the user profile image and name on the dropdown trigger button itself');
    assert.ok(headerHud.includes('saveScrollForLocaleSwitch()') && headerHud.includes('{ locale: nextLocale, scroll: false }'), 'HeaderHUD language toggle must preserve current scroll position instead of scrolling back to the hero section');
  });

  it('exposes Profile / My Account link only to authenticated users/admins and preserves Guest Sign-In CTA', () => {
    assert.ok(headerHud.includes('href="/profile"'), 'HeaderHUD must link to /profile');
    assert.ok(headerHud.includes('data-testid="header-profile-link"'), 'HeaderHUD must include header-profile-link');
    assert.ok(headerHud.includes('data-testid="header-signin-cta"'), 'HeaderHUD must preserve guest Sign-In CTA');
  });

  it('does not expose Admin Dashboard link to non-admins', () => {
    assert.ok(headerHud.includes('{isAdmin && ('));
    assert.ok(headerHud.includes('data-testid="header-admin-dashboard-link"'));
  });
});

describe('Admin Application Shell & Unified Side Panel Invariants', () => {
  const adminShell = read('components/admin/AdminShell.tsx');

  it('eliminates redundant topbar dropdown trigger to maintain a single side panel navigation', () => {
    assert.ok(!adminShell.includes('data-testid="admin-topbar-profile-trigger"'));
  });

  it('Side Panel orders utility controls strictly: Theme -> Language -> Profile / My Account and removes Interactive Tour replay button', () => {
    const themeIdx = adminShell.indexOf('data-testid="admin-sidebar-theme"');
    const langIdx = adminShell.indexOf('data-testid="admin-sidebar-language"');
    const profileIdx = adminShell.indexOf('data-testid="admin-sidebar-profile-link"');

    assert.ok(themeIdx !== -1, 'Admin sidebar must have theme toggle');
    assert.ok(langIdx !== -1, 'Admin sidebar must have language toggle');
    assert.ok(profileIdx !== -1, 'Admin sidebar must have Profile / My Account link');

    assert.ok(themeIdx < langIdx, 'Language toggle must be directly underneath Theme toggle in Admin sidebar');
    assert.ok(langIdx < profileIdx, 'Profile / My Account link must be directly underneath Language toggle in Admin sidebar');

    // Removed entries per Requirement A & G
    assert.ok(!adminShell.includes('admin-sidebar-how-it-works'), 'Admin sidebar must not contain Interactive Tour replay button');
    assert.ok(!adminShell.includes('admin-drawer-how-it-works'), 'Admin mobile drawer must not contain Interactive Tour replay button');
    assert.ok(!adminShell.includes("startTour('admin')"), 'AdminShell must not contain manual tour replay triggers');
  });

  it('provides localized Profile / My Account links across desktop and mobile admin navigation', () => {
    assert.ok(adminShell.includes('href={`/${locale}/profile`}'));
    assert.ok(adminShell.includes('data-testid="admin-sidebar-profile-link"'));
    assert.ok(adminShell.includes('data-testid="admin-drawer-profile-link"'));
    assert.ok(adminShell.includes('data-testid="admin-topbar-profile-link"'));
  });

  it('preserves View Platform actions across desktop and mobile admin viewports', () => {
    assert.ok(adminShell.includes('data-testid="admin-sidebar-view-platform"'));
    assert.ok(adminShell.includes('data-testid="admin-topbar-view-platform"'));
    assert.ok(adminShell.includes('data-testid="admin-mobile-header-view-platform"'));
    assert.ok(adminShell.includes('data-testid="admin-drawer-view-platform"'));
  });

  it('preserves direct Sign Out actions across all admin surfaces', () => {
    assert.ok(adminShell.includes('data-testid="admin-sidebar-logout"'));
    assert.ok(adminShell.includes('data-testid="admin-topbar-logout"'));
    assert.ok(adminShell.includes('data-testid="admin-drawer-logout"'));
  });
});

describe('Mobile Sheet Preferences Ordering Invariants', () => {
  const mobileSheet = read('components/layout/MobileNavSheet.tsx');

  it('stacks Theme toggle above Language toggle in mobile preferences', () => {
    const themeIdx = mobileSheet.indexOf('data-testid="mobile-sheet-theme-toggle"');
    const langIdx = mobileSheet.indexOf('data-testid="mobile-sheet-language-toggle"');

    assert.ok(themeIdx !== -1, 'Mobile sheet must contain mobile-sheet-theme-toggle');
    assert.ok(langIdx !== -1, 'Mobile sheet must contain mobile-sheet-language-toggle');
    assert.ok(themeIdx < langIdx, 'Language toggle must be placed directly underneath Theme toggle on mobile');
  });
});

describe('Dynamic Locale-Aware Logo Invariants', () => {
  const headerHud = read('components/layout/HeaderHUD.tsx');
  const mobileSheet = read('components/layout/MobileNavSheet.tsx');

  it('HeaderHUD renders KnzinTreasureIcon and switches primary label between Arabic and English dynamically', () => {
    assert.ok(headerHud.includes('<KnzinTreasureIcon'), 'HeaderHUD must render the KnzinTreasureIcon brand mark');
    assert.ok(headerHud.includes("{isRtl ? 'كَنزين' : 'KNZIN'}"), 'HeaderHUD must toggle primary logo brand text based on locale');
  });

  it('MobileNavSheet renders KnzinTreasureIcon and switches primary label between Arabic and English dynamically', () => {
    assert.ok(mobileSheet.includes('<KnzinTreasureIcon'), 'MobileNavSheet must render the KnzinTreasureIcon brand mark');
    assert.ok(mobileSheet.includes("{isRtl ? 'كَنزين' : 'KNZIN'}"), 'MobileNavSheet must toggle primary logo brand text based on locale');
  });
});


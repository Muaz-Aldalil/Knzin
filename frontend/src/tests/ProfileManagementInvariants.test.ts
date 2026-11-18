import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOWED_AVATAR_MIME_TYPES,
  MAX_AVATAR_SIZE_BYTES,
  resolveAvatarUrl,
  validateAvatarFile,
} from '../lib/api/profile';

const FRONTEND_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(FRONTEND_ROOT, '..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

describe('Profile Management & Profile Page Cleanup Invariants', () => {
  it('1. validateAvatarFile enforces allowed image MIME types and 10 MB size ceiling', () => {
    assert.equal(MAX_AVATAR_SIZE_BYTES, 10 * 1024 * 1024);
    assert.deepEqual(ALLOWED_AVATAR_MIME_TYPES, [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
    ]);

    const validPng = new File([new Uint8Array(1024)], 'avatar.png', { type: 'image/png' });
    assert.deepEqual(validateAvatarFile(validPng, false), { valid: true, error: null });

    const invalidType = new File([new Uint8Array(1024)], 'script.svg', { type: 'image/svg+xml' });
    assert.ok(validateAvatarFile(invalidType, false).error?.includes('JPG, PNG, WebP, or GIF'));
    assert.ok(validateAvatarFile(invalidType, true).error?.includes('JPG أو PNG أو WebP أو GIF'));

    const oversized = {
      type: 'image/jpeg',
      size: MAX_AVATAR_SIZE_BYTES + 1,
    } as File;
    assert.ok(validateAvatarFile(oversized, false).error?.includes('10 MB'));
    assert.ok(validateAvatarFile(oversized, true).error?.includes('10 ميجابايت'));
  });

  it('2. resolveAvatarUrl resolves relative /storage/* paths and rejects unsafe schemes', () => {
    assert.equal(resolveAvatarUrl(null), null);
    assert.equal(resolveAvatarUrl('   '), null);
    assert.equal(resolveAvatarUrl('javascript:alert(1)'), null);

    const resolvedRelative = resolveAvatarUrl('/storage/avatars/test-user.png');
    assert.ok(
      resolvedRelative?.endsWith('/storage/avatars/test-user.png'),
      `Expected resolved relative storage URL, got ${resolvedRelative}`
    );

    const resolvedAbsolute = resolveAvatarUrl('https://lh3.googleusercontent.com/a/avatar');
    assert.equal(resolvedAbsolute, 'https://lh3.googleusercontent.com/a/avatar');
  });

  it('3. /profile page implements editable display name and profile photo upload with explicit save/cancel controls', () => {
    const profileSrc = readRepoFile('frontend/src/app/[locale]/profile/page.tsx');

    // Display name editing controls & states
    assert.ok(profileSrc.includes('data-testid="profile-edit-name-btn"'));
    assert.ok(profileSrc.includes('data-testid="profile-display-name-input"'));
    assert.ok(profileSrc.includes('data-testid="profile-save-name-btn"'));
    assert.ok(profileSrc.includes('data-testid="profile-cancel-name-btn"'));
    assert.ok(profileSrc.includes('updateProfileName('));
    assert.ok(profileSrc.includes('updateUser(result.user)'));

    // Profile photo upload controls, preview & fallback
    assert.ok(profileSrc.includes('data-testid="profile-avatar-input"'));
    assert.ok(profileSrc.includes('data-testid="profile-select-avatar-btn"'));
    assert.ok(profileSrc.includes('data-testid="profile-save-avatar-btn"'));
    assert.ok(profileSrc.includes('data-testid="profile-cancel-avatar-btn"'));
    assert.ok(profileSrc.includes('data-testid="profile-avatar-img"'));
    assert.ok(profileSrc.includes('data-testid="profile-avatar-fallback"'));
    assert.ok(profileSrc.includes('uploadProfileAvatar('));

    // Verify common.save, common.cancel, and common.edit exist in both ar.json and en.json
    const arMessages = JSON.parse(readRepoFile('frontend/messages/ar.json'));
    const enMessages = JSON.parse(readRepoFile('frontend/messages/en.json'));
    assert.equal(arMessages.common?.save, 'حفظ');
    assert.equal(arMessages.common?.cancel, 'إلغاء');
    assert.equal(arMessages.common?.edit, 'تعديل');
    assert.equal(enMessages.common?.save, 'Save');
    assert.equal(enMessages.common?.cancel, 'Cancel');
    assert.equal(enMessages.common?.edit, 'Edit');
  });

  it('4. /profile page renders authenticated-only compact 2-card row (My Tickets drawer trigger + 40% Partners link) while keeping redundant links/referral-code removed and preserving Admin link, PWA install card, Theme, Language, and Sign Out', () => {
    const profileSrc = readRepoFile('frontend/src/app/[locale]/profile/page.tsx');

    // Old 4-item Quick Platform Access header and redundant bottom-bar links removed from /profile
    assert.ok(!profileSrc.includes('Quick Platform Access'));
    assert.ok(!profileSrc.includes('الوصول السريع للمنصة'));
    assert.ok(!profileSrc.includes('href="/dashboard"'));
    assert.ok(!profileSrc.includes('href="/tickets"'));
    assert.ok(!profileSrc.includes('href="/raffle"'));

    // Authenticated-only compact 2-card row: Tickets drawer trigger (knzin:open-tickets-drawer) + 40% Partners (/affiliate)
    assert.ok(profileSrc.includes('data-testid="profile-authenticated-quick-cards"'));
    assert.ok(profileSrc.includes('data-testid="profile-tickets-drawer-btn"'));
    assert.ok(profileSrc.includes('knzin:open-tickets-drawer'));
    assert.ok(profileSrc.includes('data-testid="profile-affiliate-partner-link"'));
    assert.ok(profileSrc.includes('href="/affiliate"'));

    // Referral code block removed from /profile
    assert.ok(!profileSrc.includes('رمز الإحالة الخاص بك'));
    assert.ok(!profileSrc.includes('profile-copy-referral-code-btn'));

    // Admin Dashboard link (gated by user && isAdmin), PWA install card (!isStandalone), Theme, Language, and Sign Out preserved
    assert.ok(profileSrc.includes('user && isAdmin') || profileSrc.includes('user && isUserAdmin'));
    assert.ok(profileSrc.includes('href="/admin"'));
    assert.ok(profileSrc.includes('data-testid="profile-admin-dashboard-link"'));
    assert.ok(profileSrc.includes('!isStandalone'));
    assert.ok(profileSrc.includes('profile-install-pwa-btn'));
    assert.ok(profileSrc.includes('usePwa'));
    assert.ok(profileSrc.includes('toggleTheme'));
    assert.ok(profileSrc.includes('toggleLanguage'));
    assert.ok(profileSrc.includes('handleLogout'));

    // Mobile (< 1024px) hides Tickets/40% Partners quick cards and Theme/Language rows on /profile (since they live in "More" on mobile), while keeping Sign Out visible on all screens.
    // Feature 042: the quick-cards row is flag-aware — 2 columns when tickets+referral are active, collapsing to 1 otherwise.
    assert.ok(
      profileSrc.includes('hidden lg:grid gap-3.5'),
      'quick-cards row must remain a desktop-only grid'
    );
    assert.ok(
      profileSrc.includes("'lg:grid-cols-2' : 'lg:grid-cols-1'"),
      'quick-cards row must collapse from 2 columns to 1 while flags are off'
    );
    assert.match(profileSrc, /data-testid="profile-theme-toggle-btn"[\s\S]*?className="hidden lg:flex/);
    assert.match(profileSrc, /data-testid="profile-language-toggle-btn"[\s\S]*?className="hidden lg:flex/);
    assert.match(profileSrc, /data-testid="profile-logout-btn"[\s\S]*?className="w-full flex/);
  });

  it('6. Backend & Database persist preferred_locale and preferred_theme via PATCH /api/v1/user/settings', () => {
    const migrationSrc = readRepoFile(
      'backend/database/migrations/2026_10_20_000001_add_preferred_locale_and_theme_to_users_table.php'
    );
    const userModelSrc = readRepoFile('backend/app/Models/User.php');
    const authControllerSrc = readRepoFile('backend/app/Http/Controllers/AuthController.php');
    const profileControllerSrc = readRepoFile('backend/app/Http/Controllers/ProfileController.php');
    const updateRequestSrc = readRepoFile('backend/app/Http/Requests/UpdateProfileRequest.php');
    const apiRoutesSrc = readRepoFile('backend/routes/api.php');

    assert.ok(migrationSrc.includes('preferred_locale') && migrationSrc.includes('preferred_theme'));
    assert.ok(userModelSrc.includes("'preferred_locale'") && userModelSrc.includes("'preferred_theme'"));
    assert.ok(authControllerSrc.includes("'preferred_locale'") && authControllerSrc.includes("'preferred_theme'"));
    assert.ok(updateRequestSrc.includes("'in:ar,en'") && updateRequestSrc.includes("'in:light,dark,system'"));
    assert.ok(profileControllerSrc.includes('public function updateSettings'));
    assert.ok(apiRoutesSrc.includes("Route::patch('/user/settings'"));
  });

  it('5. Navigation dropdowns and drawers display uploaded user avatar with fallback while preserving normal navigation & settings controls', () => {
    const headerSrc = readRepoFile('frontend/src/components/layout/HeaderHUD.tsx');
    const mobileNavSrc = readRepoFile('frontend/src/components/layout/MobileNavSheet.tsx');
    const adminShellSrc = readRepoFile('frontend/src/components/admin/AdminShell.tsx');

    assert.ok(headerSrc.includes('data-testid="user-menu-avatar-img"'));
    assert.ok(headerSrc.includes('resolveAvatarUrl(user?.avatarUrl)'));
    assert.ok(headerSrc.includes('onError={() => setAvatarError(true)}'));

    // Theme, language, and logout remain in HeaderHUD and MobileNavSheet
    assert.ok(headerSrc.includes('toggleTheme'));
    assert.ok(headerSrc.includes('toggleLanguage'));
    assert.ok(headerSrc.includes('handleLogout'));
    assert.ok(mobileNavSrc.includes('data-testid="mobile-user-avatar-img"'));
    assert.ok(mobileNavSrc.includes('triggerInstall'));
    assert.ok(adminShellSrc.includes('resolveAvatarUrl(user?.avatarUrl ?? user?.avatar_url)'));
  });
});

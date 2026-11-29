import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  KNZIN_FALLBACK_IMAGE_PATH,
  normalizeImageUrl,
  resolveSafeImageSrc,
} from '../lib/image';

const srcRoot = path.resolve(__dirname, '..');
const publicRoot = path.resolve(__dirname, '../../public');

function walkFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'tests' || entry.name === 'node_modules') continue;
      walkFiles(full, out);
    } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
      out.push(full);
    }
  }
  return out;
}

describe('Universal KNZiN Fallback Image & Owner-Only Delegation Invariants', () => {
  it('1. Ships an optimized KNZiN design-system fallback artwork at public/images/knzin-fallback.webp (< 50 KB)', () => {
    const fallbackFile = path.join(publicRoot, 'images', 'knzin-fallback.webp');
    assert.ok(fs.existsSync(fallbackFile), 'knzin-fallback.webp must exist under frontend/public/images/');
    const stats = fs.statSync(fallbackFile);
    assert.ok(stats.size > 2000 && stats.size < 50_000, `Expected optimized WebP size between 2KB and 50KB, got ${stats.size} bytes`);
  });

  it('2. resolveSafeImageSrc safely handles missing, broken, unsafe, localhost, Google-redirect, and valid URLs', () => {
    assert.equal(resolveSafeImageSrc(null), KNZIN_FALLBACK_IMAGE_PATH);
    assert.equal(resolveSafeImageSrc(undefined), KNZIN_FALLBACK_IMAGE_PATH);
    assert.equal(resolveSafeImageSrc(''), KNZIN_FALLBACK_IMAGE_PATH);
    assert.equal(resolveSafeImageSrc('   '), KNZIN_FALLBACK_IMAGE_PATH);
    assert.equal(resolveSafeImageSrc('null'), KNZIN_FALLBACK_IMAGE_PATH);
    assert.equal(resolveSafeImageSrc('undefined'), KNZIN_FALLBACK_IMAGE_PATH);
    assert.equal(resolveSafeImageSrc('javascript:alert(1)'), KNZIN_FALLBACK_IMAGE_PATH);
    assert.equal(resolveSafeImageSrc('data:text/html,<script>alert(1)</script>'), KNZIN_FALLBACK_IMAGE_PATH);
    assert.equal(resolveSafeImageSrc('//evil.example/a.png'), KNZIN_FALLBACK_IMAGE_PATH);
    assert.equal(resolveSafeImageSrc('not-a-valid-path'), KNZIN_FALLBACK_IMAGE_PATH);

    assert.equal(
      resolveSafeImageSrc('http://localhost:8000/storage/courses/cover.jpg'),
      '/storage/courses/cover.jpg'
    );
    assert.equal(
      resolveSafeImageSrc('http://127.0.0.1:8080/storage/prizes/car.webp'),
      '/storage/prizes/car.webp'
    );
    assert.equal(
      resolveSafeImageSrc('/storage/courses/valid.webp'),
      '/storage/courses/valid.webp'
    );
    assert.equal(
      resolveSafeImageSrc('https://cdn.knzin.com/courses/hero.png'),
      'https://cdn.knzin.com/courses/hero.png'
    );
    assert.equal(
      resolveSafeImageSrc('blob:https://knzin.com/550e8400-e29b-41d4-a716-446655440000'),
      'blob:https://knzin.com/550e8400-e29b-41d4-a716-446655440000'
    );
    assert.equal(
      normalizeImageUrl('https://www.google.com/imgres?imgurl=https%3A%2F%2Fexample.com%2Fimg.jpg'),
      'https://example.com/img.jpg'
    );
  });

  it('3. AppImage implements SSR pre-hydration broken-image detection and loop-safe fallback swapping, and zero bare <img>/<Image> tags remain in production code', () => {
    const appImageSrc = fs.readFileSync(path.join(srcRoot, 'components/ui/AppImage.tsx'), 'utf8');
    assert.ok(
      appImageSrc.includes('img.complete && img.naturalWidth === 0') &&
        appImageSrc.includes('KNZIN_FALLBACK_IMAGE_PATH') &&
        appImageSrc.includes('data-fallback-active'),
      'AppImage must handle SSR pre-hydration broken images and swap safely to KNZIN_FALLBACK_IMAGE_PATH'
    );

    const files = walkFiles(srcRoot);
    const bareImageViolations: string[] = [];

    for (const filePath of files) {
      if (filePath.endsWith(`${path.sep}AppImage.tsx`)) continue;
      const content = fs.readFileSync(filePath, 'utf8');
      // Strip single-line and block comments before checking JSX tags
      const stripped = content
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      if (/<img\b|<Image\b/.test(stripped)) {
        bareImageViolations.push(path.relative(srcRoot, filePath));
      }
    }

    assert.deepEqual(
      bareImageViolations,
      [],
      `Every UI image must use <AppImage /> so broken/missing paths always fall back to knzin-fallback.webp. Found bare tags in: ${bareImageViolations.join(', ')}`
    );
  });

  it('4. CourseCard always renders AppImage (even when cover_image_url is missing), and WinnerAvatar preserves initial-letter circles when empty while using AppImage for broken avatar URLs', () => {
    const courseCardSrc = fs.readFileSync(path.join(srcRoot, 'components/catalog/CourseCard.tsx'), 'utf8');
    assert.ok(
      courseCardSrc.includes('<AppImage') &&
        !courseCardSrc.includes('{course.cover_image_url && ('),
      'CourseCard must unconditionally render <AppImage /> so courses without a cover image display knzin-fallback.webp'
    );

    const winnerAvatarSrc = fs.readFileSync(path.join(srcRoot, 'components/draws/WinnerAvatar.tsx'), 'utf8');
    assert.ok(
      winnerAvatarSrc.includes('<AppImage') &&
        winnerAvatarSrc.includes('hasExplicitAvatar') &&
        winnerAvatarSrc.includes('{initialChar}'),
      'WinnerAvatar must keep clean initial-letter circles when no avatar URL is set and render <AppImage /> when an avatar URL is configured'
    );
  });

  it('5. Admin Users and CapabilityManager restrict manage_payment_gateway and Permanent Admin promotion/revocation strictly to the Founding Protected Owner', () => {
    const usersPageSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/users/page.tsx'),
      'utf8'
    );
    const capManagerSrc = fs.readFileSync(
      path.join(srcRoot, 'components/admin/CapabilityManager.tsx'),
      'utf8'
    );

    assert.ok(
      usersPageSrc.includes('isCurrentUserOwner') &&
        usersPageSrc.includes('isPermanentAdminUser') &&
        usersPageSrc.includes('permanent-admin-lock-') &&
        usersPageSrc.includes('manage_payment_gateway'),
      'AdminUsersPage must lock Permanent Admins for non-owner admins and pass isCurrentUserOwner to CapabilityManager'
    );

    assert.ok(
      capManagerSrc.includes("key: 'manage_payment_gateway'") &&
        capManagerSrc.includes('ownerOnly: true') &&
        capManagerSrc.includes('owner-permanent-admin-panel') &&
        capManagerSrc.includes('promote-permanent-admin-btn') &&
        capManagerSrc.includes('revoke-permanent-admin-btn') &&
        capManagerSrc.includes('owner-only-lock-'),
      'CapabilityManager must guard Payment Gateway setup and Permanent Admin promotion/revocation strictly to isCurrentUserOwner'
    );
  });
});

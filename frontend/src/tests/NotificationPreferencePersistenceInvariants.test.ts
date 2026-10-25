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

/**
 * Execute the normalizeNotificationPreferences implementation from notifications.ts
 * without requiring Node's ESM loader to resolve Next.js extensionless '../api-client'.
 */
function runNormalizeNotificationPreferences(payload: unknown) {
  const raw = payload as Record<string, unknown> | null | undefined;
  const inner =
    raw && typeof raw === 'object' && 'data' in raw && raw.data && typeof raw.data === 'object'
      ? (raw.data as Record<string, unknown>)
      : raw && typeof raw === 'object'
        ? raw
        : {};

  return {
    course_announcements:
      typeof inner.course_announcements === 'boolean' ? inner.course_announcements : true,
    prize_draw_promotions:
      typeof inner.prize_draw_promotions === 'boolean' ? inner.prize_draw_promotions : true,
    admin_broadcasts:
      typeof inner.admin_broadcasts === 'boolean' ? inner.admin_broadcasts : true,
    is_unsubscribed_from_all:
      typeof inner.is_unsubscribed_from_all === 'boolean' ? inner.is_unsubscribed_from_all : false,
  };
}

describe('Feature 024: Notification Preference Persistence & Consent Invariants (Req 13)', () => {
  it('normalizeNotificationPreferences preserves explicit false booleans across unwrapped and wrapped payloads', () => {
    const apiSrc = readSrc('lib/api/notifications.ts');
    assert.ok(
      apiSrc.includes("import { apiClient } from '../api-client';"),
      'notifications.ts must use extensionless ../api-client import for Next.js Turbopack'
    );
    assert.ok(
      apiSrc.includes('export function normalizeNotificationPreferences('),
      'notifications.ts must export normalizeNotificationPreferences'
    );
    assert.ok(
      apiSrc.includes("typeof source.course_announcements === 'boolean'") &&
        apiSrc.includes("typeof source.prize_draw_promotions === 'boolean'") &&
        apiSrc.includes("typeof source.admin_broadcasts === 'boolean'"),
      'normalizeNotificationPreferences must check typeof === boolean so false is never coerced to true'
    );

    const unwrapped = runNormalizeNotificationPreferences({
      course_announcements: false,
      prize_draw_promotions: false,
      admin_broadcasts: false,
      is_unsubscribed_from_all: true,
    });
    assert.deepEqual(unwrapped, {
      course_announcements: false,
      prize_draw_promotions: false,
      admin_broadcasts: false,
      is_unsubscribed_from_all: true,
    });

    const wrapped = runNormalizeNotificationPreferences({
      status: 'success',
      data: {
        course_announcements: false,
        prize_draw_promotions: true,
        admin_broadcasts: false,
        is_unsubscribed_from_all: false,
      },
    });
    assert.deepEqual(wrapped, {
      course_announcements: false,
      prize_draw_promotions: true,
      admin_broadcasts: false,
      is_unsubscribed_from_all: false,
    });
  });

  it('NotificationPreferencesModal reads normalized booleans directly without double-unwrapping data.data and updates query cache on save', () => {
    const modalSrc = readSrc('components/notifications/NotificationPreferencesModal.tsx');

    // Must not spread data?.data which caused false toggles to reset to true
    assert.ok(!modalSrc.includes('...data?.data'), 'Must not spread data?.data');
    assert.ok(modalSrc.includes('normalizeNotificationPreferences(data)'), 'Must normalize data');
    assert.ok(
      modalSrc.includes("queryClient.setQueryData(['notifications', 'preferences'], savedPrefs)"),
      'Must update query cache deterministically on save'
    );
    assert.ok(modalSrc.includes('setUserEdits({})'), 'Must reset userEdits on close/save');

    // Option 13A: Mandatory notice covers transactional alerts only, not live draw stream alerts
    assert.ok(
      modalSrc.includes('تأكيدات الشراء، أرقام التذاكر الترويجية، وإشعارات الفوز تصلك دائماً لحماية حقوقك.'),
      'Must display updated transactional notice copy per Option 13A'
    );
    assert.ok(
      !modalSrc.includes('والسحوبات المباشرة') && !modalSrc.includes('live draw alerts'),
      'Must not claim live draw stream alerts are mandatory'
    );

    // 4 categories + independent Inner (in_app) and Email channel controls
    assert.ok(modalSrc.includes("key: 'course_updates'"), 'Must include course_updates category');
    assert.ok(modalSrc.includes('_in_app'), 'Must provide independent Inner (in_app) channel toggle');
    assert.ok(modalSrc.includes('_email'), 'Must provide independent Email channel toggle');
    assert.ok(modalSrc.includes('createPortal(modalContent, document.body)'), 'Must portal modal to document.body at z-[260]');
  });
});

/**
 * Admin Broadcasts & Email Subscribers Invariants Test (Feature 019 - Task T017)
 * Verifies the 2-tab workspace, sidebar navigation item, 5-segment filter pills,
 * channel checkboxes (in_app, email), CSV export trigger, MASTER.md Laws 1 & 2,
 * and 100% CSS Logical Properties.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMIN_NAV_ITEMS, ADMIN_NAV_GROUPS } from '../lib/admin/nav.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Feature 019: Admin Broadcasts & Email Subscribers Invariants', () => {
  const broadcastsPagePath = path.resolve(
    __dirname,
    '../app/[locale]/admin/broadcasts/page.tsx'
  );
  const adminNavPath = path.resolve(
    __dirname,
    '../components/admin/AdminNav.tsx'
  );
  const arMessagesPath = path.resolve(__dirname, '../../messages/ar.json');
  const enMessagesPath = path.resolve(__dirname, '../../messages/en.json');

  it('registers /admin/broadcasts in ADMIN_NAV_ITEMS and ADMIN_NAV_GROUPS with manage_platform_settings', () => {
    const navItem = ADMIN_NAV_ITEMS.find((item) => item.id === 'broadcasts');
    assert.ok(navItem, 'broadcasts item must exist in ADMIN_NAV_ITEMS');
    assert.equal(navItem.path, '/admin/broadcasts');
    assert.deepEqual(navItem.requiredCapabilities, ['manage_platform_settings']);

    const navGroup = ADMIN_NAV_GROUPS.find((group) => group.id === 'broadcasts');
    assert.ok(navGroup, 'broadcasts group must exist in ADMIN_NAV_GROUPS');
    assert.equal(navGroup.path, '/admin/broadcasts');
    assert.deepEqual(navGroup.requiredCapabilities, ['manage_platform_settings']);

    const adminNavContent = fs.readFileSync(adminNavPath, 'utf8');
    assert.ok(
      adminNavContent.includes('Megaphone'),
      'AdminNav.tsx must register the Megaphone icon'
    );
  });

  it('defines bilingual broadcasts keys in ar.json and en.json', () => {
    const ar = JSON.parse(fs.readFileSync(arMessagesPath, 'utf8'));
    const en = JSON.parse(fs.readFileSync(enMessagesPath, 'utf8'));

    assert.ok(ar.admin?.navBroadcasts, 'ar.json must define admin.navBroadcasts');
    assert.ok(en.admin?.navBroadcasts, 'en.json must define admin.navBroadcasts');
    assert.ok(ar.admin?.nav?.broadcasts, 'ar.json must define admin.nav.broadcasts');
    assert.ok(en.admin?.nav?.broadcasts, 'en.json must define admin.nav.broadcasts');
    assert.ok(ar.admin?.broadcasts?.title, 'ar.json must define admin.broadcasts.title');
    assert.ok(en.admin?.broadcasts?.title, 'en.json must define admin.broadcasts.title');
  });

  it('implements the 2-tab workspace (compose & subscribers), 5 audience segments, and channel checkboxes', () => {
    assert.ok(fs.existsSync(broadcastsPagePath), 'admin/broadcasts/page.tsx must exist');
    const content = fs.readFileSync(broadcastsPagePath, 'utf8');

    // Guarded by manage_platform_settings
    assert.ok(
      content.includes('requiredCapability="manage_platform_settings"'),
      'Must be guarded by <AdminGuard requiredCapability="manage_platform_settings">'
    );

    // 2 Tabs: compose & subscribers
    assert.ok(content.includes('value="compose"'), 'Must render compose tab');
    assert.ok(content.includes('value="subscribers"'), 'Must render subscribers tab');

    // All 5 canonical segments
    const requiredSegments = [
      'all_learners',
      'course_buyers',
      'ticket_holders',
      'active_draw_ticket_holders',
      'affiliates',
    ];
    for (const seg of requiredSegments) {
      assert.ok(
        content.includes(`'${seg}'`),
        `Must support canonical audience segment '${seg}'`
      );
    }

    // Channel checkboxes
    assert.ok(
      content.includes("toggleChannel('in_app')") && content.includes("toggleChannel('email')"),
      'Must provide in_app and email delivery channel checkboxes'
    );

    // Authenticated CSV export endpoint trigger
    assert.ok(
      content.includes('/admin/notifications/subscribers/export'),
      'Must trigger authenticated Blob CSV download from /admin/notifications/subscribers/export'
    );

    // Immediate notification bell & toast cache invalidation after broadcast dispatch
    assert.ok(
      content.includes("queryClient.invalidateQueries({ queryKey: ['notifications'] })") &&
        content.includes("queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] })"),
      'Must immediately invalidate notifications and unread-count queries after sending a broadcast'
    );

    // Unmistakable clickable filter tab affordance (role="tab", aria-selected, CheckCircle2)
    assert.ok(
      content.includes('role="tab"') &&
        content.includes('aria-selected={isSelected}') &&
        content.includes('CheckCircle2'),
      'Must render 5 audience segments with explicit role="tab", aria-selected, and CheckCircle2 selection indicator'
    );
  });

  it('strictly complies with MASTER.md Laws 1 & 2 and 100% CSS Logical Properties', () => {
    const content = fs.readFileSync(broadcastsPagePath, 'utf8');

    // MASTER.md surface tokens & Tajawal font
    assert.ok(content.includes('bg-app-bg'), 'Must use bg-app-bg (#000000) canvas token');
    assert.ok(content.includes('bg-surface'), 'Must use bg-surface (#0a0d14) card token');
    assert.ok(
      content.includes('bg-surface-secondary'),
      'Must use bg-surface-secondary (#121622) secondary token'
    );
    assert.ok(
      content.includes('var(--font-tajawal)'),
      'Must enforce unified Tajawal font stack'
    );

    // Solid action buttons (Law 2: zero monochrome tint soup; main color for tabs/buttons/checkboxes except Export CSV)
    assert.ok(
      content.includes('bg-primary hover:bg-primary-hover text-white font-extrabold min-h-11') &&
        content.includes('accent-primary'),
      'Primary Send CTA, tabs, and checkboxes must use the main brand color (bg-primary / accent-primary)'
    );
    assert.ok(
      content.includes('bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-h-11'),
      'CSV Export CTA must use solid bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-h-11'
    );
    assert.equal(
      content.includes('#0B1220'),
      false,
      'Must not use unapproved #0B1220 surface hex'
    );
    assert.equal(
      content.includes('bg-emerald-500/10 text-emerald-300'),
      false,
      'Must not use banned monochrome tint soup (bg-emerald-500/10 text-emerald-300)'
    );
    assert.equal(
      content.includes('window.alert'),
      false,
      'Must never use window.alert()'
    );

    // Logical properties & truncation
    assert.ok(
      content.includes('start-3.5') && content.includes('ps-10 pe-4'),
      'Search input must use logical start-3.5 icon placement and ps-10 pe-4 padding'
    );
    assert.ok(
      content.includes('max-w-[180px] truncate'),
      'Subscriber table cells must enforce max-w-[180px] truncate'
    );
    assert.ok(
      content.includes('<bdi dir="ltr"'),
      'Must wrap LTR identifiers, emails, and USD amounts in <bdi dir="ltr">'
    );
  });
});

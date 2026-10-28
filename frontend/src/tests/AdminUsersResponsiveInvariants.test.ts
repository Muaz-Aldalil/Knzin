/**
 * Admin Users Responsive & Table Invariants Test
 * Verifies that the Admin Users table adheres to strict multi-device responsive invariants,
 * BiDi isolation, localized capability badges, and column width constraints.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Admin Users Table Responsive Invariants', () => {
  const usersPagePath = path.resolve(__dirname, '../app/[locale]/admin/users/page.tsx');

  it('admin/users/page.tsx exists', () => {
    assert.ok(fs.existsSync(usersPagePath), 'admin/users/page.tsx must exist');
  });

  it('Admin Users table enforces explicit column sizing and whitespace constraints', () => {
    const content = fs.readFileSync(usersPagePath, 'utf8');

    // ID column: must have whitespace-nowrap and BiDi isolation
    assert.ok(
      content.includes('<bdi') && content.includes('whitespace-nowrap'),
      'ID column must use <bdi> and whitespace-nowrap to prevent RTL punctuation inversion and multi-line breaks'
    );

    // Email column: must have truncation to prevent long email multi-line breaks
    assert.ok(
      content.includes('truncate') && content.includes('max-w-'),
      'Email column must enforce max-width and truncate on email string'
    );

    // Capabilities column: must have localized mapping instead of raw snake_case slugs
    assert.ok(
      content.includes('CAPABILITY_LABELS') || content.includes('getCapabilityLabel') || content.includes('formatCapability'),
      'Capabilities column must translate snake_case capability slugs to localized human-readable labels'
    );

    // Action column: button must enforce whitespace-nowrap to prevent vertical text breaking
    assert.ok(
      content.includes('whitespace-nowrap') && content.includes('text-end'),
      'Action column and button must enforce whitespace-nowrap and end alignment'
    );

    // Capabilities and Registered At columns must have sufficient min-width and preserve DataTable px-4 inter-column spacing
    assert.ok(
      content.includes("min-w-[220px] whitespace-nowrap") && content.includes("min-w-[170px] whitespace-nowrap"),
      'Capabilities and Registered At columns must enforce min-w-[220px] and min-w-[170px] with whitespace-nowrap so badges and dates never overlap'
    );
    assert.ok(
      !content.includes('ps-2 pe-1') && !content.includes('ps-1 pe-2'),
      'Columns must not override DataTable px-4 inter-column spacing with cramped ps-1/pe-1 classes'
    );
  });

  it('DataTable invocation explicitly specifies lg breakpoint and minimum width >= 940px', () => {
    const content = fs.readFileSync(usersPagePath, 'utf8');

    assert.ok(
      content.includes('breakpoint="lg"'),
      'DataTable must explicitly enforce breakpoint="lg" to switch to mobile cards under admin sidebar presence'
    );
    assert.ok(
      content.includes('minWidth="min-w-[940px]"') || content.includes('minWidth="min-w-[960px]"') || content.includes('minWidth="min-w-[980px]"'),
      'DataTable must enforce minimum table width >= 940px to protect 6 columns from sidebar cramping'
    );
  });

  it('Search bar adapts fluidly on small mobile screens', () => {
    const content = fs.readFileSync(usersPagePath, 'utf8');

    assert.ok(
      content.includes('w-full sm:w-64') || content.includes('flex-1 sm:w-64'),
      'Search input must be fluid on mobile (w-full sm:w-64 or flex-1)'
    );
  });

  it('Mobile renderer renderUserMobileCard provides clean card layout with BiDi isolation', () => {
    const content = fs.readFileSync(usersPagePath, 'utf8');

    assert.ok(
      content.includes('renderUserMobileCard'),
      'Must define dedicated renderUserMobileCard for devices under lg breakpoint'
    );
    assert.ok(
      content.includes('<bdi'),
      'Mobile card must protect ID or codes with <bdi>'
    );
  });

  it('Excludes mockup accounts (admin@knzin.com / LRN-5QQD1G and reserve-pool@knzin.com / LRN-ADMPOOL) from Admin Users list', () => {
    const hookPath = path.resolve(__dirname, '../hooks/admin/useAdminUsers.ts');
    const hookContent = fs.readFileSync(hookPath, 'utf8');

    assert.ok(
      hookContent.includes("'admin@knzin.com'") &&
        hookContent.includes("'reserve-pool@knzin.com'") &&
        hookContent.includes("'LRN-ADMPOOL'") &&
        hookContent.includes("'LRN-5QQD1G'") &&
        hookContent.includes('isExcludedMockUser'),
      'useAdminUsers must filter out admin@knzin.com (LRN-5QQD1G) and reserve-pool@knzin.com (LRN-ADMPOOL)'
    );
  });
});

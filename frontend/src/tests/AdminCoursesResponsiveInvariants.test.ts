/**
 * Admin Courses Responsive & Table Row Invariants Test
 * Verifies that DataTable and Admin Courses rows adhere to strict multi-device responsive invariants.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Admin Courses Table Responsive Invariants', () => {
  it('DataTable component defaults to lg breakpoint and min-w-[780px] to protect against sidebar crunching', () => {
    const dataTablePath = path.resolve(__dirname, '../components/admin/DataTable.tsx');
    assert.ok(fs.existsSync(dataTablePath), 'DataTable.tsx must exist');

    const content = fs.readFileSync(dataTablePath, 'utf8');
    assert.ok(
      content.includes("breakpoint = 'lg'"),
      'DataTable must default to lg breakpoint to adapt under admin sidebar presence'
    );
    assert.ok(
      content.includes("minWidth = 'min-w-[780px]'"),
      'DataTable must enforce minimum table width to prevent squished columns'
    );
    assert.ok(
      content.includes('overflow-x-auto'),
      'DataTable must wrap desktop table in horizontal scrolling container'
    );
  });

  it('Admin Courses table defines compact desktop widths, sticky actions, and USD BiDi isolation', () => {
    const coursesPagePath = path.resolve(__dirname, '../app/[locale]/admin/courses/page.tsx');
    assert.ok(fs.existsSync(coursesPagePath), 'admin/courses/page.tsx must exist');

    const content = fs.readFileSync(coursesPagePath, 'utf8');

    // Title column
    assert.ok(
      content.includes('min-w-[180px]'),
      'Title column must enforce compact min-w-[180px] to avoid horizontal scroll on desktop'
    );

    // Pricing column
    assert.ok(
      content.includes('min-w-[115px] whitespace-nowrap'),
      'Pricing column must enforce min-w-[115px] and whitespace-nowrap'
    );

    // BiDi isolation on USD currency (USD-only policy; IQD removed per MASTER.md Law 4)
    assert.ok(
      content.includes('dir="ltr"') && content.includes('(item.bundle_price_cents / 100).toFixed(2)'),
      'Pricing column must isolate LTR USD amounts with dir="ltr"'
    );

    // Parts column
    assert.ok(
      content.includes('min-w-[105px] whitespace-nowrap'),
      'Parts column must enforce min-w-[105px] and whitespace-nowrap'
    );

    // Status column
    assert.ok(
      content.includes("className: 'min-w-[105px] whitespace-nowrap'"),
      'Status column must enforce min-w-[105px] and whitespace-nowrap'
    );

    // Sticky Actions column so action buttons stay visible without horizontal scrolling
    assert.ok(
      content.includes('min-w-[125px] whitespace-nowrap text-end sticky end-0 bg-surface-card z-10'),
      'Actions column must enforce min-w-[125px], whitespace-nowrap, and sticky end-0 visibility'
    );

    // DataTable invocation
    assert.ok(
      content.includes('breakpoint="lg"') && content.includes('minWidth="min-w-[740px]"'),
      'Admin courses page must explicitly specify lg breakpoint and compact 740px minWidth on DataTable'
    );
  });

  it('Mobile card renderer renderCourseMobileCard isolates BiDi USD currency properly', () => {
    const coursesPagePath = path.resolve(__dirname, '../app/[locale]/admin/courses/page.tsx');
    const content = fs.readFileSync(coursesPagePath, 'utf8');

    assert.ok(
      content.includes('renderCourseMobileCard'),
      'Must define dedicated renderCourseMobileCard for devices under lg breakpoint'
    );
    assert.ok(
      content.includes('dir="ltr"') && content.includes('(item.bundle_price_cents / 100).toFixed(2)'),
      'Mobile card must protect USD amounts with dir="ltr"'
    );
  });
});

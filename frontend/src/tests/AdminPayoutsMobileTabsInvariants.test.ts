import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const srcRoot = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(srcRoot, relPath), 'utf8');
}

describe('Admin Payouts Mobile 5-Tab Discoverability Regression & Invariants', () => {
  it('wraps all 5 payout status tabs visibly on mobile without hidden horizontal overflow while preserving 2D sliding pill and single-row desktop layout', () => {
    const payoutsPageSource = readSrc('app/[locale]/admin/payouts/page.tsx');
    const animatedTabsSource = readSrc('components/admin/AdminAnimatedTabs.tsx');

    // All 5 financial lifecycle filter tabs remain intact
    for (const statusId of ['all', 'requested', 'processing', 'completed', 'rejected']) {
      assert.ok(
        payoutsPageSource.includes(`id: '${statusId}'`),
        `Admin Payouts must preserve the '${statusId}' status filter tab`
      );
    }

    // Status tablist wraps cleanly on mobile instead of hiding the 5th tab behind overflow-x-auto
    const tablistMatch = payoutsPageSource.match(
      /role="tablist"[\s\S]*?data-testid="admin-payouts-status-tabs"/
    );
    assert.ok(tablistMatch, 'admin-payouts-status-tabs tablist must exist');
    const tablistSnippet = tablistMatch[0];

    assert.ok(
      tablistSnippet.includes('flex-wrap') && !tablistSnippet.includes('overflow-x-auto'),
      'admin-payouts-status-tabs must wrap onto visible rows on mobile with zero overflow-x-auto clipping'
    );
    assert.ok(
      payoutsPageSource.includes('admin-payouts-status-sliding-pill') &&
        animatedTabsSource.includes('translate3d('),
      '2D AdminSlidingPill animation remains wired for wrapped mobile rows and single-row desktop'
    );

    // RTL Logical Guard: zero forbidden physical directional classes
    const physicalDirectionalRegex =
      /\b(pl-|pr-|ml-|mr-|left-|right-|text-left|text-right|border-l-|border-r-|rounded-l-|rounded-r-)/;
    assert.equal(
      physicalDirectionalRegex.test(payoutsPageSource),
      false,
      'admin/payouts/page.tsx must use CSS Logical Properties with zero physical left/right classes'
    );
  });
});

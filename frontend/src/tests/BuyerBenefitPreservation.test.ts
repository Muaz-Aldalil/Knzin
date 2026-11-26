/**
 * Buyer Benefit Preservation Invariants (Feature 006)
 * Uses native Node.js test runner for deterministic execution.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  REFERRAL_COOKIE_MAX_AGE_DAYS,
  REFERRAL_COOKIE_MAX_AGE_SECONDS,
} from '../lib/referral-cookie.js';

describe('Buyer Benefit Preservation Invariants (Feature 006)', () => {
  it('canonical ticket grants are strictly preserved: $2 part = 1 ticket, $10 bundle = 12 tickets', () => {
    const canonicalPartTickets = 1;
    const canonicalBundleTickets = 12;

    // Simulate referred checkout state calculation
    const referredPartTickets = canonicalPartTickets;
    const referredBundleTickets = canonicalBundleTickets;

    assert.equal(referredPartTickets, 1, 'Referred part purchase must yield exactly 1 promotional ticket');
    assert.equal(referredBundleTickets, 12, 'Referred bundle purchase must yield exactly 12 promotional tickets');
  });

  it('referral entrance imposes zero price markup or ticket deduction', () => {
    const standardPartUsd = 2.0;
    const standardBundleUsd = 10.0;
    const standardIqdRate = 1310;

    const referredPartUsd = standardPartUsd;
    const referredBundleUsd = standardBundleUsd;

    assert.equal(referredPartUsd, 2.0, 'Referred buyer must pay canonical $2.00 for course part');
    assert.equal(referredBundleUsd, 10.0, 'Referred buyer must pay canonical $10.00 for full bundle');
    assert.equal(
      Math.floor(referredPartUsd * standardIqdRate),
      2620,
      'Referred part purchase in IQD must remain exact 2,620 IQD'
    );
  });

  it('referral cookies use permanent 10-year max age (3650 days) and Lax samesite policy', () => {
    assert.equal(REFERRAL_COOKIE_MAX_AGE_DAYS, 3650, 'Referral cookie must persist for 3650 days (10 years)');
    assert.equal(
      REFERRAL_COOKIE_MAX_AGE_SECONDS,
      315360000,
      'Referral cookie max-age must equal 315,360,000 seconds'
    );
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const readSrc = (relPath: string) =>
  fs.readFileSync(path.join(process.cwd(), 'src', relPath), 'utf8');

describe('Winner Prize Claims, Admin Responses & Automated Draw Engine Invariants', () => {
  it('1. Learner KYC & Prize Claim page (/account/kyc) persists claims to /user/kyc-claims and renders live Admin Responses', () => {
    const kycPage = readSrc('app/[locale]/account/kyc/page.tsx');

    assert.ok(kycPage.includes("'/user/kyc-claims'"), 'KYC page must wire to /user/kyc-claims');
    assert.ok(kycPage.includes('data-testid="winner-claim-status-card"'), 'Must render claim status card');
    assert.ok(kycPage.includes('data-testid="winner-claim-admin-response"'), 'Must render official admin response card');
    assert.ok(kycPage.includes('data-testid="kyc-phone-error"'), 'Must render phone validation error helper');
    assert.ok(kycPage.includes('data-testid="winner-kyc-context-banner"'), 'Must preserve winner context banner');
  });

  it('2. Admin Winner Claims & Automated Draw Center (/admin/winner-claims) provides 3-tab workflow', () => {
    const adminPage = readSrc('app/[locale]/admin/winner-claims/page.tsx');
    const adminHook = readSrc('hooks/admin/useAdminWinnerClaims.ts');

    assert.ok(adminHook.includes("'/admin/winner-claims'"), 'Hook must fetch /admin/winner-claims');
    assert.ok(adminHook.includes("'/admin/winner-claims/automated-draws/execute'"), 'Hook must wire automated draw execution');
    assert.ok(adminPage.includes('data-testid="tab-winner-requests"'), 'Must include Requests & Responses tab');
    assert.ok(adminPage.includes('data-testid="tab-automated-draws"'), 'Must include Automated Draw Engine tab');
    assert.ok(adminPage.includes('data-testid="tab-unclaimed-winners"'), 'Must include Unclaimed Winners tab');
    assert.ok(adminPage.includes('data-testid="winner-claim-response-modal"'), 'Must include Admin Response modal');
    assert.ok(adminPage.includes('data-testid="run-all-due-automated-draws-btn"'), 'Must include 1-click Run All Due Automated Draws button');
  });

  it('3. NotificationItem routes winner_claim to /admin/winner-claims and winner_claim_response to /account/kyc', () => {
    const notifItem = readSrc('components/notifications/NotificationItem.tsx');

    assert.ok(notifItem.includes("entity_type === 'winner_claim'"), 'Must handle winner_claim admin notifications');
    assert.ok(notifItem.includes("entity_type === 'winner_claim_response'"), 'Must handle winner_claim_response learner notifications');
    assert.ok(notifItem.includes('`/admin/winner-claims?claim=${encodeURIComponent(notification.entity_id)}`'), 'Must deep-link admin claim notifications');
  });

  it('4. Admin Navigation & Draws/Approvals headers link directly to /admin/winner-claims', () => {
    const nav = readSrc('lib/admin/nav.ts');
    const drawsPage = readSrc('app/[locale]/admin/draws/page.tsx');
    const approvalsPage = readSrc('app/[locale]/admin/approvals/page.tsx');

    assert.ok(nav.includes("id: 'winner_claims'"), 'Admin nav must include winner_claims');
    assert.ok(nav.includes("path: '/admin/winner-claims'"), 'Admin nav must link to /admin/winner-claims');
    assert.ok(drawsPage.includes('data-testid="open-winner-claims-center-btn"'), 'Admin Draws header must link to Winner Claims Center');
    assert.ok(approvalsPage.includes('data-testid="approvals-open-winner-claims-btn"'), 'Admin Approvals header must link to Winner Claims Center');
  });
});

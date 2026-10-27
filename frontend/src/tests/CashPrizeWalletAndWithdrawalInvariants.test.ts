import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const readSrc = (relPath: string) =>
  fs.readFileSync(path.resolve(__dirname, '..', relPath), 'utf8');

describe('Cash Prize Wallet, Promotional Awards & Admin-Coordinated Withdrawal Invariants (Feature 031)', () => {
  it('1. TicketsPageView renders dedicated #wallet section with cash balance, promotional prizes, withdrawal history, and PayoutRequestModal', () => {
    const view = readSrc('components/tickets/TicketsPageView.tsx');

    assert.ok(
      view.includes('id="wallet"') && view.includes('data-testid="learner-cash-wallet-section"'),
      'TicketsPageView must render #wallet section with data-testid="learner-cash-wallet-section"'
    );
    assert.ok(
      view.includes('data-testid="wallet-available-balance"'),
      'TicketsPageView must display wallet available cash balance'
    );
    assert.ok(
      view.includes('data-testid="open-wallet-withdrawal-modal-btn"'),
      'TicketsPageView must include Request Cash Withdrawal & Contact Admin button'
    );
    assert.ok(
      view.includes('data-testid="wallet-promotional-awards-list"'),
      'TicketsPageView must list granted promotional cash prizes'
    );
    assert.ok(
      view.includes('data-testid="wallet-recent-payouts-list"'),
      'TicketsPageView must list recent withdrawal requests and statuses'
    );
    assert.ok(
      view.includes('<PayoutRequestModal'),
      'TicketsPageView must mount PayoutRequestModal'
    );
  });

  it('2. TicketLedgerDrawer renders Cash Wallet summary strip linking to /tickets#wallet', () => {
    const drawer = readSrc('components/layout/TicketLedgerDrawer.tsx');

    assert.ok(
      drawer.includes('data-testid="drawer-cash-wallet-strip"'),
      'TicketLedgerDrawer must render Cash Wallet summary strip'
    );
    assert.ok(
      drawer.includes('/tickets#wallet'),
      'TicketLedgerDrawer must link to /tickets#wallet'
    );
  });

  it('3. PayoutRequestModal removes all WhatsApp references, supports stripe & manual_contact, and uses inline FieldError + scrollToFieldError', () => {
    const modal = readSrc('components/affiliate/PayoutRequestModal.tsx');

    assert.ok(
      !modal.toLowerCase().includes('whatsapp') && !modal.toLowerCase().includes('wa.me'),
      'PayoutRequestModal must not reference WhatsApp or wa.me'
    );
    assert.ok(
      modal.includes("id: 'stripe'") && modal.includes("id: 'manual_contact'"),
      'PayoutRequestModal must support stripe and manual_contact coordination channels'
    );
    assert.ok(
      modal.includes('FieldError') && modal.includes('scrollToFieldError'),
      'PayoutRequestModal must use reusable FieldError and scrollToFieldError'
    );
  });

  it('4. Admin Winner Claims page removes all wa.me and WhatsApp references', () => {
    const claimsPage = readSrc('app/[locale]/admin/winner-claims/page.tsx');

    assert.ok(
      !claimsPage.toLowerCase().includes('whatsapp') && !claimsPage.toLowerCase().includes('wa.me'),
      'Admin Winner Claims page must not reference WhatsApp or wa.me'
    );
  });

  it('5. NotificationItem routes promotional_award to /tickets#wallet and admin payout ops to /admin/payouts', () => {
    const notifItem = readSrc('components/notifications/NotificationItem.tsx');

    assert.ok(
      notifItem.includes("notification.entity_type === 'promotional_award'") &&
        notifItem.includes("return '/tickets#wallet'"),
      'NotificationItem must route promotional_award notifications to /tickets#wallet'
    );
    assert.ok(
      notifItem.includes("notification.entity_type === 'payout'") &&
        notifItem.includes("return '/admin/payouts'"),
      'NotificationItem must route admin payout request notifications to /admin/payouts'
    );
  });

  it('6. Admin Payouts page displays full recipient contact details (account_identifier, phone_number, email, notes)', () => {
    const payoutsPage = readSrc('app/[locale]/admin/payouts/page.tsx');

    assert.ok(
      payoutsPage.includes('item.recipient_details.account_identifier'),
      'Admin Payouts page must display account_identifier'
    );
    assert.ok(
      payoutsPage.includes('item.recipient_details.phone_number'),
      'Admin Payouts page must display phone_number'
    );
    assert.ok(
      payoutsPage.includes('item.recipient_details.notes'),
      'Admin Payouts page must display recipient notes'
    );
  });
});

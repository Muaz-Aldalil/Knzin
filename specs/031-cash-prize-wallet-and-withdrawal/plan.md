# Implementation Plan: Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

**Feature ID**: `031-cash-prize-wallet-and-withdrawal`  
**Plan Version**: 1.0.0  
**Status**: Approved  
**Pre-Coding Blueprint**: [`docs/precode/031-cash-prize-wallet-and-withdrawal/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/031-cash-prize-wallet-and-withdrawal/)

---

## 1. Architectural Blueprint & File Map

```
d:\Work Projects\Knzin Project\
├── backend/
│   ├── app/
│   │   ├── Http/
│   │   │   └── Controllers/
│   │   │       ├── TicketController.php                       # [MODIFIED] Syncs promo awards & returns wallet + promotional_awards + recent_payouts
│   │   │       ├── AffiliateDashboardController.php           # [MODIFIED] Includes promotional_award_credit in wallet KPIs & ledger descriptions
│   │   │       ├── AffiliatePayoutController.php              # [MODIFIED] Allows 'stripe' payout_method & notes in recipient_details
│   │   │       └── Admin/
│   │   │           └── AdminPayoutController.php              # [MODIFIED] Exposes user email, phone_number, account_identifier & notes to Admin
│   │   ├── Models/
│   │   │   └── AffiliateLedgerEntry.php                       # [MODIFIED] Adds 'promotional_award_credit' to scopeMatureAvailable()
│   │   ├── Notifications/
│   │   │   ├── PromotionalAwardGrantedNotification.php        # [MODIFIED] Deep-links action_url to '/tickets#wallet'
│   │   │   └── AffiliatePayoutStatusNotification.php          # [MODIFIED] Includes contact details/notes & routes admin_ops to '/admin/payouts'
│   │   └── Services/
│   │       ├── AffiliatePayoutService.php                     # [MODIFIED] Waives $15 threshold for prize credits & adds resilient admin notify fallback
│   │       └── Admin/
│   │           └── PromotionalAwardService.php                # [MODIFIED] Credits AffiliateLedgerEntry on grant() + syncUserPromotionalAwardsToLedger()
│   └── tests/
│       └── Feature/
│           └── CashPrizeWalletAndWithdrawalTest.php           # [NEW] End-to-end feature tests for award wallet credit, sync, withdrawal & admin notify
│
└── frontend/
    └── src/
        ├── app/
        │   └── [locale]/
        │       └── admin/
        │           ├── payouts/
        │           │   └── page.tsx                           # [MODIFIED] Displays requester email, phone/identifier & notes in Admin Payouts table
        │           └── winner-claims/
        │               └── page.tsx                           # [MODIFIED] Removes WhatsApp (wa.me) links & copy per Owner directive
        ├── components/
        │   ├── affiliate/
        │   │   └── PayoutRequestModal.tsx                     # [MODIFIED] Removes WhatsApp, adds Stripe/Admin Contact, Note field & FieldError scroll
        │   ├── layout/
        │   │   └── TicketLedgerDrawer.tsx                     # [MODIFIED] Adds Cash Wallet balance & prizes summary strip linking to /tickets#wallet
        │   ├── notifications/
        │   │   └── NotificationItem.tsx                       # [MODIFIED] Updates promotional_award CTA label & routes to /tickets#wallet
        │   └── tickets/
        │       └── TicketsPageView.tsx                        # [MODIFIED] Adds dedicated #wallet (My Cash Wallet & Prizes) section + PayoutRequestModal
        ├── hooks/
        │   ├── useLearnerTickets.ts                           # [MODIFIED] Adds typed wallet, promotional_awards & recent_payouts state
        │   └── useAffiliatePayouts.ts                         # [MODIFIED] Adds 'stripe' to PayoutMethod & invalidates ['learner', 'tickets'] on request
        └── tests/
            └── CashPrizeWalletAndWithdrawalInvariants.test.ts # [NEW] Verifies #wallet UI, zero WhatsApp, Notification CTA & RTL logical CSS
```

---

## 2. Requirement to Technical Decision Mapping

| Requirement | Technical Solution | Exact Target File |
| :--- | :--- | :--- |
| **FR-201: Atomic Wallet Credit on Promotional Award** | Inside `PromotionalAwardService::grant()`, when `valuation_usd_cents > 0`, insert `AffiliateLedgerEntry` (`entry_type = 'promotional_award_credit'`, `status = 'available'`, `funding_source = 'marketing_pool'`, `idempotency_key = "promotional_award_{$award->id}"`). | `backend/app/Services/Admin/PromotionalAwardService.php` |
| **FR-202: Retroactive Sync for Existing Awards** | Implement `PromotionalAwardService::syncUserPromotionalAwardsToLedger(string $userId)` and call it in `TicketController::index()` and `AffiliateDashboardController::dashboard()`. | `backend/app/Services/Admin/PromotionalAwardService.php`, `backend/app/Http/Controllers/TicketController.php`, `backend/app/Http/Controllers/AffiliateDashboardController.php` |
| **FR-203: Unified Balance & $1.00 Prize Threshold** | Add `'promotional_award_credit'` to `AffiliateLedgerEntry::scopeMatureAvailable()` and `AffiliatePayoutService::calculateLifetimeEarned()`. Resolve `effective_minimum_payout_cents = 100` (`$1.00`) when user has prize/award credits. | `backend/app/Models/AffiliateLedgerEntry.php`, `backend/app/Services/AffiliatePayoutService.php` |
| **FR-204: Dedicated Wallet Section on `/tickets#wallet` & Drawer** | Return `wallet` object from `GET /api/v1/user/tickets` and render `#wallet` (`My Cash Wallet & Prizes`) at the top of `TicketsPageView.tsx` and inside `TicketLedgerDrawer.tsx`. | `backend/app/Http/Controllers/TicketController.php`, `frontend/src/components/tickets/TicketsPageView.tsx`, `frontend/src/components/layout/TicketLedgerDrawer.tsx` |
| **FR-205: Notification Deep-Link to Wallet** | Set `action_url = '/tickets#wallet'` in `PromotionalAwardGrantedNotification` and render `"عرض المحفظة والجائزة النقدية"` (`"View Wallet & Cash Prize"`) in `NotificationItem.tsx`. | `backend/app/Notifications/PromotionalAwardGrantedNotification.php`, `frontend/src/components/notifications/NotificationItem.tsx` |
| **FR-206: Admin-Coordinated Modal & Zero WhatsApp** | Remove all WhatsApp text/links from `PayoutRequestModal.tsx` and `admin/winner-claims/page.tsx`; add `stripe` and `manual_contact` (Email/Phone) channels, optional Admin note, and `FieldError` auto-scroll. | `frontend/src/components/affiliate/PayoutRequestModal.tsx`, `frontend/src/app/[locale]/admin/winner-claims/page.tsx` |
| **FR-207: Resilient Admin Notification Box + Email** | Notify all active payout/settings/owner admins in `AffiliatePayoutService::requestPayout()` with `try/catch` fallback to `notifyNow(..., ['database'])` and display contact details in `admin/payouts/page.tsx`. | `backend/app/Services/AffiliatePayoutService.php`, `backend/app/Notifications/AffiliatePayoutStatusNotification.php`, `frontend/src/app/[locale]/admin/payouts/page.tsx` |
| **FR-208: 5-State UI Matrix & RTL Logical CSS** | Implement `Idle`, `Loading`, `Success`, `Error`, and `Empty` states with 100% CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `<bdi dir="ltr">`). | `frontend/src/components/tickets/TicketsPageView.tsx`, `frontend/src/components/affiliate/PayoutRequestModal.tsx` |

---

## 3. Database Schema & Invariants

- **Zero Destructive Migrations**: Reuses `promotional_awards`, `affiliate_ledger_entries`, `affiliate_payouts`, and `notifications`.
- **Ledger Invariant**: `SUM(affiliate_ledger_entries.amount_cents)` where `scopeMatureAvailable()` equals `wallet.available_cents`. Every withdrawal request atomically appends a negative `payout_debit` row (`-$amountCents`) while locking the `users` row (`lockForUpdate()`).

---

## 4. Verification & Testing Gates

1. **Pre-Coding Pillar Gate**: `python D:\Skills\.agents\scripts\agent_os.py precode audit docs/precode/031-cash-prize-wallet-and-withdrawal` passes 8/8 (`100%`).
2. **Backend Feature Tests**: `php artisan test --filter=CashPrizeWalletAndWithdrawalTest` and `php artisan test --filter=PromotionalAward` pass with 0 failures.
3. **Frontend Type & Invariant Gates**: `npx tsc --noEmit` and `npx tsx --test src/tests/CashPrizeWalletAndWithdrawalInvariants.test.ts` pass with 0 errors.

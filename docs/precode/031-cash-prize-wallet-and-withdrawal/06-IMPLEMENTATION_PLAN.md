# 06 — Implementation Plan (`06-IMPLEMENTATION_PLAN.md`): Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Ledger Scope & PromotionalAwardService Sync"] --> P2["Phase 2: Payout Service Threshold & Resilient Admin Notifications"]
    P2 --> P3["Phase 3: TicketController & AffiliateDashboardController Wallet API"]
    P3 --> P4["Phase 4: Frontend Wallet UI (/tickets#wallet), Drawer & Modal (No WhatsApp)"]
    P4 --> P5["Phase 5: Automated Backend & Frontend Verification Tests"]
```

---

## 2. Phase 1: Foundations, Ledger Model Scope & Promotional Award Crediting

- [x] **Task 1.1**: Update `backend/app/Models/AffiliateLedgerEntry.php` (`scopeMatureAvailable` and `scopePendingHold`) to include `'promotional_award_credit'` alongside `'sales_commission'`, `'co_prize_credit'`, and `'reversal_credit'`.
- [x] **Task 1.2**: Update `backend/app/Services/Admin/PromotionalAwardService.php`:
  - In `grant()`, when `valuation_usd_cents > 0`, atomically create an `AffiliateLedgerEntry` (`entry_type = 'promotional_award_credit'`, `status = 'available'`, `funding_source = 'marketing_pool'`, `idempotency_key = "promotional_award_{$award->id}"`).
  - Add `syncUserPromotionalAwardsToLedger(string $userId): int` to idempotently backfill any existing `promotional_awards` with `valuation_usd_cents > 0` into `affiliate_ledger_entries`.

---

## 3. Phase 2: Core Domain Services, Withdrawal Threshold & Resilient Admin Notifications

- [x] **Task 2.1**: Update `backend/app/Services/AffiliatePayoutService.php`:
  - Include `'promotional_award_credit'` in `calculateLifetimeEarned()`.
  - Add `resolveEffectiveMinimumPayoutCents(string $userId): int` which returns `100` (`$1.00 USD`) when the user has any `'promotional_award_credit'` or `'co_prize_credit'` ledger entries, and falls back to `affiliate.payout_min_cents` (`1500`) otherwise.
  - In `requestPayout()`, include `is_protected_owner = true` admins in `$adminRecipients` and wrap `$admin->notify(...)` in a `try / catch (\Throwable)` that falls back to `$admin->notifyNow($notification, ['database'])` so SMTP timeouts never lose the Admin's in-app notification or fail the user's withdrawal request.
- [x] **Task 2.2**: Update `backend/app/Http/Controllers/AffiliatePayoutController.php` (`requestPayout()`) to accept `'stripe'` in `payout_method` (`in:stripe,mastercard,western_union,manual_contact,usdt,zain_cash,asia_hawala`) and sanitize optional `notes` inside `recipient_details`.
- [x] **Task 2.3**: Update `backend/app/Notifications/AffiliatePayoutStatusNotification.php` and `backend/app/Notifications/PromotionalAwardGrantedNotification.php`:
  - In `PromotionalAwardGrantedNotification`, set `action_url` to `'/tickets#wallet'` and update Arabic/English copy to reference the user's Cash Wallet (`محفظتي النقدية ومكافآتي`).
  - In `AffiliatePayoutStatusNotification` (`requested_admin`), include the requester's email, payout method, contact identifier, and notes in both the email message and in-app notification metadata, and set `action_url` to `'/admin/payouts'`.

---

## 4. Phase 3: UI Shell, TicketController & AffiliateDashboardController Wallet Payloads

- [x] **Task 3.1**: Update `backend/app/Http/Controllers/TicketController.php` (`index()`):
  - Call `app(PromotionalAwardService::class)->syncUserPromotionalAwardsToLedger($user->id)`.
  - Return a `wallet` object containing `available_cents`, `available_formatted`, `pending_cents`, `pending_formatted`, `lifetime_earned_cents`, `lifetime_earned_formatted`, `total_withdrawn_cents`, `total_withdrawn_formatted`, `minimum_payout_cents`, `minimum_payout_formatted`, `promotional_awards` (latest granted awards with title, details, reason, valuation, date), and `recent_payouts` (latest withdrawal requests with status & admin reference).
- [x] **Task 3.2**: Update `backend/app/Http/Controllers/AffiliateDashboardController.php` (`dashboard()` & `ledger()`):
  - Call `app(PromotionalAwardService::class)->syncUserPromotionalAwardsToLedger($user->id)`.
  - Include `'promotional_award_credit'` in `total_earned`, `ledger` type filter, and `resolveEntryDescriptions()` (`🎁 مكافأة/جائزة نقدية ممنوحة من الإدارة` / `🎁 Promotional Cash Award Granted`).

---

## 5. Phase 4: Feature Integration, Wallet UI (`/tickets#wallet`), Drawer & Modal (Zero WhatsApp)

- [x] **Task 4.1**: Update `frontend/src/hooks/useLearnerTickets.ts` and `frontend/src/hooks/useAffiliatePayouts.ts` to expose the typed `wallet` data (`promotional_awards`, `recent_payouts`, balances, threshold), support `'stripe'` in `PayoutMethod`, and invalidate `['learner', 'tickets']` upon submitting a withdrawal request.
- [x] **Task 4.2**: Update `frontend/src/components/affiliate/PayoutRequestModal.tsx`:
  - Remove all WhatsApp references (`واتساب` / `WhatsApp`).
  - Add clear Admin-coordination guidance explaining that the user cannot withdraw money automatically from the app; submitting the request notifies the Admin via in-app notification and email to send the payout through trusted channels.
  - Provide trusted channel options (`manual_contact`: Direct Admin Contact via Email/Phone, `stripe`: Stripe / Bank Card, `western_union`: Western Union, `mastercard`: MasterCard / Visa, `zain_cash`: ZainCash, `asia_hawala`: AsiaHawala, `usdt`: USDT TRC20) + optional **Note to Admin** input + inline per-field error handling (`FieldError`, `scrollToFieldError`).
- [x] **Task 4.3**: Update `frontend/src/components/tickets/TicketsPageView.tsx` and `frontend/src/components/layout/TicketLedgerDrawer.tsx`:
  - Render the dedicated **My Cash Wallet & Prizes (`محفظتي النقدية والجوائز`)** section (`id="wallet"`) at the top of `TicketsPageView.tsx` with Available Balance, Total Prizes, Total Withdrawn, **Request Cash Withdrawal & Contact Admin** button, Granted Cash Prizes list, and Withdrawal Requests status list, plus mount `<PayoutRequestModal />`.
  - Render a compact Cash Wallet balance & prizes strip inside `TicketLedgerDrawer.tsx` with a direct CTA to `/tickets#wallet`.
- [x] **Task 4.4**: Update `frontend/src/components/notifications/NotificationItem.tsx` (`resolveNotificationDestination` & `actionCtaLabel`) so `entity_type === 'promotional_award'` displays `"عرض المحفظة والجائزة النقدية"` (`"View Wallet & Cash Prize"`) and navigates to `/tickets#wallet`.
- [x] **Task 4.5**: Remove the `wa.me` WhatsApp link/label from `frontend/src/app/[locale]/admin/winner-claims/page.tsx` and enhance `frontend/src/app/[locale]/admin/payouts/page.tsx` to display the requester's email, phone/account identifier, and learner notes clearly.

---

## 6. Phase 5: Quality Verification, Negative Testing & Pre-Flight Clearance

- [x] **Task 5.1**: Create backend feature test `backend/tests/Feature/CashPrizeWalletAndWithdrawalTest.php` verifying:
  1. Granting a `$10.00` promotional award credits `affiliate_ledger_entries` and appears in `GET /api/v1/user/tickets` (`wallet.available_cents === 1000`).
  2. Retroactive sync credits existing `promotional_awards` rows into the wallet idempotently.
  3. Learner can request a `$10.00` withdrawal (`POST /api/v1/affiliate/payouts/request`) without being blocked by the `$15.00` sales commission threshold.
  4. Admin receives the `requested_admin` notification in the `notifications` table (`category = 'admin_ops'`, `action_url = '/admin/payouts'`) and can settle or reject the payout in `AdminPayoutController`.
- [x] **Task 5.2**: Create frontend invariant test `frontend/src/tests/CashPrizeWalletAndWithdrawalInvariants.test.ts` verifying the `#wallet` section on `TicketsPageView.tsx`, `PayoutRequestModal` integration, `NotificationItem.tsx` promotional award CTA, zero WhatsApp references in `PayoutRequestModal.tsx` and `admin/winner-claims/page.tsx`, and 100% CSS Logical Properties.
- [x] **Task 5.3**: Run `python D:\Skills\.agents\scripts\agent_os.py precode audit docs/precode/031-cash-prize-wallet-and-withdrawal`, PHPUnit tests, TypeScript check (`npx tsc --noEmit`), and frontend invariant tests.

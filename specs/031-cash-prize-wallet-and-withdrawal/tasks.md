# Tasks: Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

**Feature ID**: `031-cash-prize-wallet-and-withdrawal`  
**Tasks Version**: 1.0.0  
**Status**: Ready for Implementation

---

## Phase 1: Foundational Ledger Scope & Promotional Award Sync
- [x] T001 [US1] Update `scopeMatureAvailable()` in `backend/app/Models/AffiliateLedgerEntry.php` to include `'promotional_award_credit'` in mature available credits.
- [x] T002 [US1] Update `grant()` and add `syncUserPromotionalAwardsToLedger(string $userId)` in `backend/app/Services/Admin/PromotionalAwardService.php` to atomically credit and retroactively backfill `AffiliateLedgerEntry` rows (`idempotency_key = "promotional_award_{$award->id}"`) for all promotional awards with `valuation_usd_cents > 0`.

## Phase 2: Backend Withdrawal Service, Threshold Waiver & Resilient Admin Notifications
- [x] T003 [US2] Update `calculateLifetimeEarned()`, `resolveEffectiveMinimumPayoutCents(string $userId)`, and `requestPayout()` in `backend/app/Services/AffiliatePayoutService.php` to include `'promotional_award_credit'`, allow `$1.00+` (`100` cents) withdrawals when promotional award or co-prize credits exist, and notify all active payout/settings/owner admins with resilient `notifyNow(..., ['database'])` fallback.
- [x] T004 [P] [US2] Update `requestPayout()` and `history()` in `backend/app/Http/Controllers/AffiliatePayoutController.php` and `index()` in `backend/app/Http/Controllers/Admin/AdminPayoutController.php` to support `'stripe'` in `payout_method` and expose `notes`, `phone_number`, `account_identifier`, and user `email` to the Admin Payouts view.
- [x] T005 [P] [US1] [US3] Update `backend/app/Notifications/PromotionalAwardGrantedNotification.php` (`action_url = '/tickets#wallet'`) and `backend/app/Notifications/AffiliatePayoutStatusNotification.php` (`action_url = '/admin/payouts'` for `requested_admin` with contact/channel metadata).

## Phase 3: Backend Wallet & Ticket API Payloads
- [x] T006 [US1] Update `index()` in `backend/app/Http/Controllers/TicketController.php` to invoke `syncUserPromotionalAwardsToLedger($user->id)` and return `wallet` (`available_cents`, `available_formatted`, `pending_cents`, `lifetime_earned_cents`, `total_withdrawn_cents`, `minimum_payout_cents`, `promotional_awards`, `recent_payouts`).
- [x] T007 [P] [US1] Update `dashboard()`, `ledger()`, and `resolveEntryDescriptions()` in `backend/app/Http/Controllers/AffiliateDashboardController.php` to invoke `syncUserPromotionalAwardsToLedger($user->id)` and include `'promotional_award_credit'` in wallet KPIs and ledger history.

## Phase 4: Frontend Wallet UI (`/tickets#wallet`), Drawer, Modal & Removal of WhatsApp
- [x] T008 [US1] [US2] Update `frontend/src/hooks/useLearnerTickets.ts` and `frontend/src/hooks/useAffiliatePayouts.ts` to expose typed `wallet` data (`promotional_awards`, `recent_payouts`, balances, threshold), add `'stripe'` to `PayoutMethod`, and invalidate `['learner', 'tickets']` upon payout submission.
- [x] T009 [US2] Update `frontend/src/components/affiliate/PayoutRequestModal.tsx` to remove all WhatsApp references, add `stripe` and Admin-coordinated contact channels, add an optional Note to Admin field, and wire `FieldError` + `scrollToFieldError` per-field validation.
- [x] T010 [US1] [US2] Update `frontend/src/components/tickets/TicketsPageView.tsx` and `frontend/src/components/layout/TicketLedgerDrawer.tsx` to render the dedicated **My Cash Wallet & Prizes (`#wallet`)** section, Granted Promotional Cash Prizes cards, Withdrawal Requests status list, and `<PayoutRequestModal />`.
- [x] T011 [P] [US1] [US3] Update `frontend/src/components/notifications/NotificationItem.tsx` (`promotional_award` CTA & `/tickets#wallet` routing), `frontend/src/app/[locale]/admin/winner-claims/page.tsx` (remove `wa.me` WhatsApp links/text), and `frontend/src/app/[locale]/admin/payouts/page.tsx` (display requester email, contact identifier, and notes).

## Phase 5: Automated Verification & Quality Gates
- [x] T012 [US1] [US2] [US3] Create `backend/tests/Feature/CashPrizeWalletAndWithdrawalTest.php` testing promotional award wallet crediting, retroactive sync, `$10.00` withdrawal request, Admin Notification Box + email dispatch, and Admin settlement/rejection.
- [x] T013 [P] [US1] [US2] [US3] Create `frontend/src/tests/CashPrizeWalletAndWithdrawalInvariants.test.ts` verifying `#wallet` UI on `/tickets`, `PayoutRequestModal` integration, zero WhatsApp references, and 100% CSS Logical Properties.

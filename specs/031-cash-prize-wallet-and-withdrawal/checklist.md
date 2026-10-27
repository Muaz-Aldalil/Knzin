# Quality Checklist: Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

**Feature ID**: `031-cash-prize-wallet-and-withdrawal`  
**Checklist Version**: 1.0.0  
**Status**: Ready for Verification

---

## 1. Functional & Product Policy Verification
- [x] Granting a promotional award with `valuation_usd_cents > 0` atomically creates an `AffiliateLedgerEntry` (`entry_type = 'promotional_award_credit'`, `status = 'available'`).
- [x] Existing promotional cash awards in `promotional_awards` (such as the `$10.00 USD` `"you won"` prize on Render) are automatically and idempotently synced into the user's wallet balance when loading `/[locale]/tickets` or `/[locale]/affiliate`.
- [x] Clicking a promotional award notification in the Notification Box (`مركز الإشعارات`) displays **`عرض المحفظة والجائزة النقدية` (`View Wallet & Cash Prize`)** and navigates to `/[locale]/tickets#wallet`.
- [x] `/[locale]/tickets` renders the dedicated **My Cash Wallet & Prizes (`محفظتي النقدية والجوائز`)** section at the top (`#wallet`), showing Available Cash Balance (`$10.00 USD`), Granted Cash Prizes (`you won`), Withdrawal Requests history, and the **Request Cash Withdrawal & Contact Admin** button even when the user has `0` draw tickets.
- [x] Users with promotional cash awards can request a withdrawal of `$10.00 USD` (`>= $1.00`) without being blocked by the `$15.00` affiliate sales commission minimum threshold.
- [x] All WhatsApp references (`واتساب`, `WhatsApp`, `wa.me`) are removed from `PayoutRequestModal.tsx` and `admin/winner-claims/page.tsx`.
- [x] Submitting a withdrawal request creates an `AffiliatePayout` (`status = 'requested'`), debits the user's available wallet balance, sends an **in-app notification** to the Admin Notification Box (`category = 'admin_ops'`, `action_url = '/admin/payouts'`), and sends an **email notification** to the Admin with resilient fallback if SMTP is unreachable.

## 2. Security & Financial Integrity Gates
- [x] `POST /api/v1/affiliate/payouts/request` uses pessimistic row locking (`User::lockForUpdate()`) inside a database transaction to prevent race conditions or double-spending.
- [x] `AffiliateLedgerEntry` remains strictly append-only (`ImmutableLedgerException` on mutation/deletion) with unique `idempotency_key` (`promotional_award_{id}` and `payout_debit_{payout_number}`).
- [x] Admin rejection of a withdrawal request in `/[locale]/admin/payouts` appends a compensating `reversal_credit` entry that restores the user's `$10.00 USD` available balance.

## 3. UI/UX, 5-State Matrix & RTL/LTR Logical Symmetry (`/rtl-logical-guard`)
- [x] All 5 UI states (`Idle`, `Loading`, `Success`, `Error`, `Empty`) are explicitly handled in `TicketsPageView.tsx` and `PayoutRequestModal.tsx`.
- [x] Per-field validation errors in `PayoutRequestModal.tsx` render directly below the offending input field (`FieldError`) and scroll smoothly into the user's viewport (`scrollToFieldError`).
- [x] Zero physical directional utility classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`); 100% CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`).
- [x] All currency figures (`$ USD`) and reference numbers (`KNZ-PAY-...`) are wrapped in `<bdi dir="ltr">`.

# 02 — Technical Requirements Document (TRD): Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

## 1. System Topology & Rendering Strategy

- **Frontend Architecture**:
  - `frontend/src/components/tickets/TicketsPageView.tsx` (`'use client'`): Renders the unified **My Cash Wallet & Prizes (`محفظتي النقدية والجوائز`)** section (`#wallet`) at the top of `/[locale]/tickets`, followed by the existing **Promotional Ticket Ledger (`دفتر تذاكر السحب الترويجية`)** section.
  - `frontend/src/components/layout/TicketLedgerDrawer.tsx` (`'use client'`): Renders a compact Cash Wallet balance & prizes strip above the draw tickets list so users opening the quick drawer from the header see their `$ USD` cash balance immediately.
  - `frontend/src/components/affiliate/PayoutRequestModal.tsx` (`'use client'`): Reusable withdrawal request modal shared between `/[locale]/tickets` and `/[locale]/affiliate`. Removes all WhatsApp labels, adds `stripe` / `manual_contact` Admin coordination messaging, and invalidates both `['learner', 'tickets']` and `['affiliate', ...]` React Query caches on submission.
  - `frontend/src/components/notifications/NotificationItem.tsx` (`'use client'`): Routes `entity_type === 'promotional_award'` notifications to `/tickets#wallet` with the localized CTA `"عرض المحفظة والجائزة النقدية"` (`"View Wallet & Cash Prize"`).
- **Backend API Architecture**:
  - `App\Services\Admin\PromotionalAwardService`:
    - `grant()`: Atomically creates an `AffiliateLedgerEntry` (`entry_type = 'promotional_award_credit'`, `status = 'available'`, `funding_source = 'marketing_pool'`, `idempotency_key = "promotional_award_{$award->id}"`) whenever `valuation_usd_cents > 0`.
    - `syncUserPromotionalAwardsToLedger(string $userId)`: Idempotently ensures every existing `PromotionalAward` (`valuation_usd_cents > 0`) for `$userId` has a corresponding `AffiliateLedgerEntry` row.
  - `App\Http\Controllers\TicketController@index` (`GET /api/v1/user/tickets`): Calls `syncUserPromotionalAwardsToLedger($user->id)` and returns the `wallet` object alongside `total_tickets`, `active_draws`, and `tickets`.
  - `App\Http\Controllers\AffiliateDashboardController` (`GET /api/v1/affiliate/dashboard` & `GET /api/v1/affiliate/ledger`): Calls `syncUserPromotionalAwardsToLedger($user->id)` and includes `promotional_award_credit` in available balance, lifetime earned, and ledger history descriptions.
  - `App\Services\AffiliatePayoutService@requestPayout` (`POST /api/v1/affiliate/payouts/request`): Applies a `$1.00` (`100` cents) minimum threshold when the user holds `promotional_award_credit` or `co_prize_credit` entries (waiving the `$15.00` sales commission threshold for prize winners), and notifies all active admins (including `is_protected_owner = true`) via database + email with resilient `notifyNow(..., ['database'])` fallback.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in Feature `031-cash-prize-wallet-and-withdrawal` |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 16 (App Router) + React 19 + TypeScript | `TicketsPageView.tsx`, `TicketLedgerDrawer.tsx`, `PayoutRequestModal.tsx`, `NotificationItem.tsx` |
| **Styling & Tokens** | Tailwind CSS v4 + `MASTER.md` Obsidian/Light Tokens | 60-30-10 surface hierarchy (`bg-app-bg`, `bg-surface`, `bg-surface-secondary`, `text-primary`), 100% CSS Logical Properties |
| **State Management** | TanStack React Query v5 | `useLearnerTickets.ts` (`['learner', 'tickets']`), `useAffiliatePayouts.ts` (`['affiliate', 'payouts']`) |
| **Internationalization** | `next-intl` (`/ar` RTL & `/en` LTR) | Bilingual Arabic/English copy in `ar.json`, `en.json`, and component views; `<bdi dir="ltr">` numerical isolation |
| **Backend Framework** | Laravel 12 (PHP 8.3/8.4) | `PromotionalAwardService.php`, `TicketController.php`, `AffiliatePayoutService.php`, `AffiliateDashboardController.php` |
| **Database** | MySQL 8 / MariaDB 10.11 / SQLite (Test) via Eloquent ORM | ACID transactions over `promotional_awards`, `affiliate_ledger_entries`, `affiliate_payouts`, and `notifications` |
| **Authentication & Security** | Laravel Sanctum + Pessimistic Row Locking | `auth:sanctum`, `User::lockForUpdate()` during withdrawal requests, Zod/Validator input checks, anti-IDOR ownership |

---

## 3. Third-Party APIs & External Dependencies

- **Payment & Payout Infrastructure**:
  - Checkout payments use **Stripe** (`StripeWebhookController`).
  - User cash withdrawals are **Admin-Coordinated Manual Payouts** (`AffiliatePayout` with `status = 'requested'` $\rightarrow$ `'completed'` / `'rejected'`): the user submits a withdrawal request in the app, the Admin is notified via in-app notification + email (`Resend` / `SMTP`), and the Admin transfers the funds via the agreed trusted channel (`stripe`, `manual_contact`, `western_union`, `mastercard`, `zain_cash`, `asia_hawala`, `usdt`).

---

## 4. Security Boundary Invariants

1. **Server-Side Authentication & Anti-IDOR Ownership**:
   - `GET /api/v1/user/tickets` and `POST /api/v1/affiliate/payouts/request` derive user identity strictly from `$request->user()` (`auth:sanctum`).
   - Guest session tokens (`guest_session_token`) are forbidden (`403 ERR_FORBIDDEN`) from submitting withdrawal requests.
2. **ACID Pessimistic Locking & Append-Only Ledger Immutability**:
   - `AffiliatePayoutService::requestPayout()` locks the `users` row with `User::where('id', $user->id)->lockForUpdate()->first()` inside `DB::transaction()` before computing `calculateAvailableBalance($user->id)`, preventing concurrent race conditions or double withdrawals.
   - `AffiliateLedgerEntry` enforces strict append-only immutability (`ImmutableLedgerException` on update/delete) and unique `idempotency_key` (`"promotional_award_{$award->id}"` and `"payout_debit_{$payout->payout_number}"`).
3. **Strict Input Validation on Withdrawal Requests**:
   - `AffiliatePayoutController::requestPayout()` validates `amount_cents` (`required|integer|min:100`), `payout_method` (`required|string|in:stripe,mastercard,western_union,manual_contact,usdt,zain_cash,asia_hawala`), and `recipient_details` (`required|array` with sanitized string fields).
4. **Zero-Float Integer-Cent Financial Math**:
   - All award valuations (`valuation_usd_cents`), wallet balances (`available_cents`), and withdrawal amounts (`amount_cents`) are stored and calculated strictly as integer cents (`int`).

---

## 5. Performance Budgets

- **LCP (Largest Contentful Paint)**: $\le 2.5\text{s}$ on `/[locale]/tickets` and `/[locale]/affiliate` with zero layout shift (`CLS <= 0.1`).
- **INP (Interaction to Next Paint)**: $\le 200\text{ms}$ when opening `PayoutRequestModal`, selecting payout channels, or submitting a withdrawal request.
- **Bundle Footprint**: Initial route JS bundle `< 100kB` gzipped by reusing the existing `PayoutRequestModal` component without adding external dependencies.

# Feature Specification: Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

**Feature ID**: `031-cash-prize-wallet-and-withdrawal`  
**Specification Version**: 1.0.0  
**Created**: 2026-10-27  
**Status**: Approved & Clarified (0 Open Ambiguities)  
**Pre-Coding Blueprint**: [`docs/precode/031-cash-prize-wallet-and-withdrawal/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/031-cash-prize-wallet-and-withdrawal/)

---

## 1. Executive Summary

When a user on KNZiN receives or wins a promotional cash award (`PromotionalAward` with `valuation_usd_cents > 0`, such as a `$10.00 USD` prize titled `"you won"`), the prize must land directly in their **Cash Wallet**, appear in a dedicated **My Cash Wallet & Prizes (`محفظتي النقدية والجوائز`)** section on `/[locale]/tickets` (and inside the quick Ticket/Wallet Drawer + synced with the `/[locale]/affiliate` wallet), and allow the user to submit an **Admin-Coordinated Withdrawal Request** (without WhatsApp and without automatic direct app payout).

When the user submits a withdrawal request:
1. The user tells the Admin how much they want to withdraw (e.g., `$10.00 USD`), selects their preferred trusted channel (e.g., Direct Admin Contact via Email/Phone, Stripe / Bank Card, Western Union, MasterCard, ZainCash, AsiaHawala, USDT — with **zero WhatsApp**), and provides their full name, contact phone/email/account identifier, and optional note.
2. The Admin receives an **in-app notification** inside the Admin Portal & Notification Box (`مركز الإشعارات`) and an **email notification** containing the withdrawal request details.
3. The Admin contacts the user, sends the money through the trusted channel, and settles (or rejects/reverses) the request in `/[locale]/admin/payouts`.

---

## 2. User Stories & Acceptance Criteria (`Given / When / Then`)

### User Story 1: Cash Prize Credits Wallet & Displays in Dedicated `/tickets#wallet` Section (US-1 — Priority: P0)
As a learner who won or received a promotional cash prize (`$10.00 USD`),  
I want my cash prize to land in my wallet and appear in a dedicated Wallet section when I click the notification or open `/tickets`,  
So that I can see my `$10.00 USD` cash balance and prize details even if I have zero draw tickets.

- **Scenario 1.1: Automatic & Retroactive Ledger Credit for Promotional Cash Awards**
  - **Given** an Admin grants a promotional award with `valuation_usd_cents = 1000` (`$10.00 USD`) or a user already has an existing promotional cash award in `promotional_awards`,
  - **When** the award is granted or the user loads `/[locale]/tickets` or `/[locale]/affiliate`,
  - **Then** an immutable `promotional_award_credit` entry of `1000` cents (`status = 'available'`) is recorded in `affiliate_ledger_entries` with idempotency key `promotional_award_{id}`,
  - **And** the user's available wallet balance reflects `$10.00 USD`.
- **Scenario 1.2: Notification CTA & Dedicated Wallet Section on `/tickets#wallet`**
  - **Given** a user receives a `PromotionalAwardGrantedNotification`,
  - **When** they open the Notification Box (`مركز الإشعارات`),
  - **Then** the notification button says **`عرض المحفظة والجائزة النقدية` (`View Wallet & Cash Prize`)** and navigates to `/[locale]/tickets#wallet`,
  - **And** the **My Cash Wallet & Prizes (`محفظتي النقدية والجوائز`)** section at the top of `/[locale]/tickets` (and in `TicketLedgerDrawer`) displays the `$10.00 USD` available balance, the granted prize card (`you won — $10.00 USD`), and the **Request Cash Withdrawal & Contact Admin** button.

---

### User Story 2: Admin-Coordinated Cash Withdrawal Request Without WhatsApp (US-2 — Priority: P0)
As a user with a cash balance in my wallet,  
I want to request a withdrawal by telling the Admin the amount and my contact/channel details without any WhatsApp links or direct auto-withdrawal,  
So that the Admin is notified and can coordinate sending my money through trusted channels.

- **Scenario 2.1: Cash Prize Withdrawal Eligibility ($1.00+ Threshold for Prize Winners)**
  - **Given** a user has `$10.00 USD` in their wallet from a promotional cash prize (`promotional_award_credit`),
  - **When** they click **`طلب سحب الرصيد النقدي والتواصل مع الإدارة` (`Request Cash Withdrawal & Contact Admin`)**,
  - **Then** the modal allows withdrawing the `$10.00 USD` immediately without being blocked by the `$15.00` affiliate sales commission threshold.
- **Scenario 2.2: No WhatsApp & Clear Admin-Coordinated Payout Flow**
  - **Given** the user opens the Withdrawal Request Modal (`PayoutRequestModal`) or an Admin views `/admin/winner-claims`,
  - **When** they inspect the available payout/contact channels,
  - **Then** there are **zero** WhatsApp options or `wa.me` links,
  - **And** the user can choose from trusted channels (`Direct Admin Contact (Email / Phone)`, `Stripe / Bank Card`, `Western Union`, `MasterCard / Visa`, `ZainCash`, `AsiaHawala`, `USDT TRC20`), enter their full legal name, phone/email/account identifier, and optional note to the Admin, and submit the request.

---

### User Story 3: Admin In-App Notification Box, Email Alert & Settlement (US-3 — Priority: P0)
As a Platform Administrator,  
I want to receive both an in-app notification in my Notification Box and an email whenever a user requests a cash withdrawal,  
So that I can review their request in `/admin/payouts`, contact them, send the funds via trusted channels, and mark the request settled.

- **Scenario 3.1: Dual In-App Notification Box + Email Alert to Admin**
  - **Given** a user submits a withdrawal request (`POST /api/v1/affiliate/payouts/request`),
  - **When** the request is committed,
  - **Then** active admins (including `admin@knzin.com` / `settle_affiliate_payout` / `manage_platform_settings`) receive an in-app notification (`category = 'admin_ops'`, `action_url = '/admin/payouts'`) in their Notification Box (`مركز الإشعارات`) and an email notification with the request details,
  - **And** if outbound SMTP times out on the hosting environment, the in-app notification still persists 100% reliably via `notifyNow(..., ['database'])`.
- **Scenario 3.2: Admin Review, Settlement & Rejection Reversal**
  - **Given** an Admin opens `/[locale]/admin/payouts`,
  - **When** they inspect the requested withdrawal (`KNZ-PAY-...`),
  - **Then** they see the requester's name, email, contact phone/account identifier, preferred method, and notes, and can either **Settle (`تسوية`)** the request with a transfer reference or **Reject (`رفض`)** it to automatically restore the `$10.00 USD` to the user's wallet.

---

## 3. Functional Requirements (`FR-201` – `FR-208`)

- **FR-201**: Atomically credit `affiliate_ledger_entries` (`entry_type = 'promotional_award_credit'`, `status = 'available'`, `funding_source = 'marketing_pool'`, `idempotency_key = "promotional_award_{$award->id}"`) inside `PromotionalAwardService::grant()` whenever `valuation_usd_cents > 0`.
- **FR-202**: Implement `PromotionalAwardService::syncUserPromotionalAwardsToLedger(string $userId)` and invoke it in `TicketController::index()` and `AffiliateDashboardController::dashboard()` so existing promotional cash awards on Render are automatically credited to the user's wallet.
- **FR-203**: Include `promotional_award_credit` in `AffiliateLedgerEntry::scopeMatureAvailable()`, `AffiliatePayoutService::calculateLifetimeEarned()`, and `AffiliateDashboardController`, and waive the `$15.00` minimum threshold (`effective_minimum_payout_cents = 100`) when a user has promotional award or co-prize credits.
- **FR-204**: Return `wallet` (`available_cents`, `available_formatted`, `pending_cents`, `lifetime_earned_cents`, `total_withdrawn_cents`, `minimum_payout_cents`, `promotional_awards`, `recent_payouts`) from `GET /api/v1/user/tickets` and render the dedicated **My Cash Wallet & Prizes (`#wallet`)** section on `/[locale]/tickets` and `TicketLedgerDrawer.tsx`.
- **FR-205**: Update `PromotionalAwardGrantedNotification` and `NotificationItem.tsx` so promotional award notifications display `"عرض المحفظة والجائزة النقدية"` (`"View Wallet & Cash Prize"`) and deep-link to `/tickets#wallet`.
- **FR-206**: Remove all WhatsApp references from `PayoutRequestModal.tsx` and `admin/winner-claims/page.tsx`, add `stripe` and Admin-coordinated contact messaging + optional note field in `PayoutRequestModal.tsx`, and wire inline per-field error scrolling (`FieldError`, `scrollToFieldError`).
- **FR-207**: Dispatch `AffiliatePayoutStatusNotification('requested_admin')` to all active payout/settings admins and `is_protected_owner` admins with resilient `notifyNow(..., ['database'])` fallback, routing directly to `/admin/payouts` and displaying full recipient contact details and notes.
- **FR-208**: Enforce 5-State UI Matrix (`Idle`, `Loading`, `Success`, `Error`, `Empty`) and 100% CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `<bdi dir="ltr">`).

---

## 4. Success Criteria (`SC-201` – `SC-205`)

- **SC-201**: 100% of promotional cash awards (`valuation_usd_cents > 0`)—both newly granted and pre-existing—appear in the recipient's wallet balance on `/[locale]/tickets#wallet` and `/[locale]/affiliate` with zero duplicate credits.
- **SC-202**: A user with a `$10.00 USD` promotional cash award can submit a `$10.00` withdrawal request from `/[locale]/tickets#wallet` or `/[locale]/affiliate` in under 30 seconds.
- **SC-203**: 0 occurrences of `"WhatsApp"`, `"واتساب"`, or `"wa.me"` in `PayoutRequestModal.tsx` and `admin/winner-claims/page.tsx`.
- **SC-204**: 100% of submitted withdrawal requests generate an in-app notification in the Admin Notification Box (`category = 'admin_ops'`, `action_url = '/admin/payouts'`) and attempt email delivery without throwing unhandled exceptions when SMTP is blocked.
- **SC-205**: All automated backend PHPUnit tests, TypeScript checks (`npx tsc --noEmit`), and frontend invariant tests pass (`0` errors).

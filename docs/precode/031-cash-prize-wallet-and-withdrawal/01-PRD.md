# 01 — Product Requirements Document (PRD): Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

## 1. Executive Summary & Value Proposition

KNZiN (`كَنزين`) is a bilingual (Arabic/English) EdTech, Promotional Prize Draw, and 40% Instant Affiliate Commission platform where learners purchase educational courses, receive complimentary draw tickets, and earn cash rewards and promotional awards.

Previously, when an Administrator granted a promotional cash award (`PromotionalAward` with `valuation_usd_cents > 0`, such as a `$10.00 USD` prize titled `"you won"`) to a learner, `PromotionalAwardService::grant()` only inserted a row into `promotional_awards` and dispatched `PromotionalAwardGrantedNotification` pointing to `/tickets` with the label `"عرض تذاكر السحب"` (`"View My Tickets"`). It **never credited** the user's withdrawable financial wallet ledger (`affiliate_ledger_entries`), and `/[locale]/tickets` (`TicketsPageView.tsx`) only displayed raffle ticket serials—leaving the user with a `$0.00` wallet and a `"No Draw Tickets Yet"` empty state despite winning a `$10.00` cash prize.

This feature (**`031-cash-prize-wallet-and-withdrawal`**) bridges Promotional Cash Awards, the Unified Learner/Affiliate Cash Wallet, and the Admin-Coordinated Withdrawal Request workflow:
1. **Automatic & Retroactive Wallet Crediting for Cash Prizes**:
   - Every promotional award with `valuation_usd_cents > 0` atomically credits the recipient's immutable wallet ledger (`affiliate_ledger_entries` with `entry_type = 'promotional_award_credit'`, `status = 'available'`, `funding_source = 'marketing_pool'`).
   - An idempotent synchronization routine (`syncUserPromotionalAwardsToLedger`) automatically backfills any previously granted promotional cash awards (including the `$10.00` `"you won"` award on Render) into the user's available wallet balance.
2. **Dedicated "My Cash Wallet & Prizes" (`محفظتي النقدية والجوائز`) Section on `/[locale]/tickets` & `TicketLedgerDrawer` (Synced with `/[locale]/affiliate`)**:
   - Displays the user's **Available Cash Balance (`الرصيد النقدي المتاح للسحب`)** in `$ USD`, **Granted Cash Prizes / Promotional Awards (`سجل الجوائز والمكافآت النقدية`)**, **Withdrawal Request History (`سجل طلبات السحب`)**, and a primary **"Request Cash Withdrawal & Contact Admin (`طلب سحب الرصيد النقدي والتواصل مع الإدارة`)"** CTA button.
   - Syncs seamlessly with the Affiliate Wallet (`/affiliate`) so both views share the same unified balance and withdrawal modal.
3. **Admin-Coordinated Withdrawal Flow (No Direct App Auto-Payout & Zero WhatsApp)**:
   - Users cannot withdraw money automatically/directly from the app. Instead, submitting a withdrawal request notifies the Administration that the user wants to withdraw a specified cash amount and provides their contact & payout details so the Admin can send the money through trusted channels.
   - All WhatsApp references and links are removed from the withdrawal flow and admin claim cards.
   - When a user has promotional cash award credits (`promotional_award_credit`), they can request a withdrawal of any positive balance (`>= $1.00 USD`, such as a `$10.00` prize) without being blocked by the `$15.00` affiliate sales commission minimum threshold.
4. **Triple Admin Notification Delivery (In-App Notification Box + Admin Payout Queue + Email)**:
   - Submitting a withdrawal request dispatches both an **in-app notification** to the Admin Notification Box (`مركز الإشعارات` with `category = 'admin_ops'`, routing directly to `/admin/payouts`) and an **email notification** to all authorized administrators (including the protected owner account), with resilient fallback so SMTP timeouts never block the in-app notification or the user's withdrawal request.

---

## 2. Target Personas & User Journeys

- **Primary Persona 1 — Prize Winner / Learner (`Learner` & `Affiliate`)**:
  - **Pain Point**: Received a notification for a `$10.00 USD` promotional award (`"you won"`), clicked it, landed on `/ar/tickets`, saw `"لا توجد لديك تذاكر سحب حتى الآن"`, and had no wallet section showing the `$10.00` cash balance or a way to tell the Admin they want to withdraw it.
  - **Core Journey**:
    1. Receives a promotional cash award notification (`🎁 مكافأة تشجيعية جديدة: you won بقيمة $10.00 USD`) with the CTA **`عرض المحفظة والجائزة النقدية` (`View Wallet & Cash Prize`)**.
    2. Clicks the notification and lands on `/[locale]/tickets#wallet`, where the **My Cash Wallet & Prizes (`محفظتي النقدية والجوائز`)** section prominently displays **`$10.00 USD`** Available Balance and the **`you won ($10.00 USD)`** prize card.
    3. Clicks **`طلب سحب الرصيد النقدي والتواصل مع الإدارة` (`Request Cash Withdrawal & Contact Admin`)**, enters the withdrawal amount (`$10.00`), selects a trusted channel (e.g., Direct Admin Coordination, Stripe / Bank Card, Western Union, ZainCash, AsiaHawala, USDT — with zero WhatsApp options), enters their full legal name, contact phone/email/account identifier, and optional note to the Admin, and submits.
    4. Sees their withdrawal request (`KNZ-PAY-...`) listed under **Withdrawal Requests (`طلبات سحب الرصيد`)** as `Pending Admin Review & Transfer` while the Admin coordinates and sends the payout via trusted channels.

- **Primary Persona 2 — Platform Administrator (`admin@knzin.com` / `settle_affiliate_payout` / `manage_platform_settings`)**:
  - **Core Journey**:
    1. Grants a `$10.00` promotional award in `/[locale]/admin/awards` — the recipient's wallet is credited immediately.
    2. When the user requests to withdraw the `$10.00`, the Admin receives an alert in their **Admin Notification Box (`مركز الإشعارات`)** and an **email** with the request details.
    3. Clicks the notification to open `/[locale]/admin/payouts`, reviews the user's contact & recipient details, sends the money through the trusted channel, and clicks **Settle (`تسوية`)** with the transfer reference number (or **Reject (`رفض`)** to restore the user's wallet balance).

---

## 3. Functional Requirements (`FR-201` – `FR-208`)

- **FR-201 (P0 — Atomic Wallet Ledger Credit on Promotional Award Grant)**:
  - Modify `PromotionalAwardService::grant()` so that whenever `valuation_usd_cents > 0`, it atomically creates an `AffiliateLedgerEntry` record within the same database transaction (`user_id = $recipient->id`, `entry_type = 'promotional_award_credit'`, `amount_cents = $award->valuation_usd_cents`, `currency = 'USD'`, `status = 'available'`, `funding_source = 'marketing_pool'`, `idempotency_key = "promotional_award_{$award->id}"`, `metadata = ['award_id' => $award->id, 'award_title' => $award->award_title, 'award_details' => $award->award_details, 'reason' => $award->reason]`).
- **FR-202 (P0 — Idempotent Retroactive Sync for Existing Promotional Cash Awards)**:
  - Implement `PromotionalAwardService::syncUserPromotionalAwardsToLedger(string $userId)` and invoke it automatically in `TicketController::index()` and `AffiliateDashboardController::dashboard()` so any pre-existing `promotional_awards` rows with `valuation_usd_cents > 0` (such as the `$10.00` `"you won"` prize on Render) are automatically credited to `affiliate_ledger_entries` without duplication.
- **FR-203 (P0 — Unified Wallet Balance Calculation & Cash Prize Threshold Waiver)**:
  - Include `'promotional_award_credit'` in `AffiliateLedgerEntry::scopeMatureAvailable()`, `AffiliatePayoutService::calculateLifetimeEarned()`, and `AffiliateDashboardController` (`dashboard()` & `ledger()`).
  - In `AffiliatePayoutService::requestPayout()` and `AffiliateDashboardController::dashboard()`, compute `effective_minimum_payout_cents`: if the user has any positive `promotional_award_credit` (or `co_prize_credit`) in their ledger, set `effective_minimum_payout_cents = 100` (`$1.00 USD`) instead of `1500` (`$15.00 USD`), enabling immediate withdrawal of a `$10.00` cash prize.
- **FR-204 (P0 — Dedicated "My Cash Wallet & Prizes" Section on `/[locale]/tickets` & `TicketLedgerDrawer`)**:
  - Extend `GET /api/v1/user/tickets` (`TicketController::index`) to return a `wallet` payload (`available_cents`, `available_formatted`, `pending_cents`, `pending_formatted`, `lifetime_earned_cents`, `lifetime_earned_formatted`, `total_withdrawn_cents`, `total_withdrawn_formatted`, `minimum_payout_cents`, `minimum_payout_formatted`, `promotional_awards`, `recent_payouts`).
  - Render a dedicated `#wallet` section at the top of `TicketsPageView.tsx` showing:
    1. **Wallet Balance Cards**: Available Withdrawable Cash (`$ USD`), Total Prizes & Earnings (`$ USD`), and Total Withdrawn (`$ USD`).
    2. **Primary Action**: `"طلب سحب الرصيد النقدي والتواصل مع الإدارة"` / `"Request Cash Withdrawal & Contact Admin"` button opening `PayoutRequestModal`, plus a helper banner explaining that withdrawal requests notify the Admin to coordinate payout through trusted channels.
    3. **Granted Promotional Cash Prizes List (`الجوائز والمكافآت النقدية الممنوحة`)**: Cards displaying each `PromotionalAward` (`award_title`, `$ USD` valuation, `award_details`/`reason`, and `created_at`).
    4. **Withdrawal Requests Status (`طلبات سحب الرصيد`)**: List of the user's submitted withdrawal requests (`payout_number`, `amount_formatted`, `payout_method`, `status`, `admin_reference_number`, `created_at`).
  - Add a compact Cash Wallet summary banner inside `TicketLedgerDrawer.tsx` linking to `/tickets#wallet`.
- **FR-205 (P0 — Notification CTA & Deep-Link to `/tickets#wallet`)**:
  - Update `PromotionalAwardGrantedNotification` and `NotificationItem.tsx` (`resolveNotificationDestination` & `actionCtaLabel`) so `entity_type === 'promotional_award'` displays **`"عرض المحفظة والجائزة النقدية"` / `"View Wallet & Cash Prize"`** and navigates to `/tickets#wallet`.
- **FR-206 (P0 — Admin-Coordinated Withdrawal Modal & Removal of WhatsApp)**:
  - Update `PayoutRequestModal.tsx` to remove all WhatsApp references and replace them with Admin-coordinated trusted channels (`manual_contact`: `"تواصل مباشر مع الإدارة (بريد إلكتروني / هاتف)"` / `"Direct Admin Contact (Email / Phone)"`, `stripe_card`: `"Stripe / بطاقة بنكية"` / `"Stripe / Bank Card"`, `western_union`: `"Western Union"`, `zain_cash`: `"ZainCash"`, `asia_hawala`: `"AsiaHawala"`, `usdt`: `"USDT (TRC20)"`).
  - Add an optional **Message / Contact Note to Admin (`ملاحظات أو تفاصيل التواصل للإدارة`)** field in `PayoutRequestModal.tsx` stored in `recipient_details.notes`.
  - Clearly state in the modal UI that the user cannot withdraw money directly/automatically from the app; submitting the request notifies the Admin via in-app notification and email so the Admin can contact the user and send the money through trusted channels.
  - Also remove the `wa.me` WhatsApp button/text from `frontend/src/app/[locale]/admin/winner-claims/page.tsx` per the Owner's instruction (`"I will remove WhatsApp"`).
- **FR-207 (P0 — Triple Admin Notification Delivery with Resilient Mail Fallback)**:
  - In `AffiliatePayoutService::requestPayout()`, notify all active administrators holding `manage_platform_settings` or `settle_affiliate_payout` (plus any `is_protected_owner` admin) via `AffiliatePayoutStatusNotification($payoutWithUser, 'requested_admin', null, $admin->id)`.
  - Wrap `$admin->notify(...)` in a resilient `try / catch (\Throwable)` that falls back to `$admin->notifyNow($notification, ['database'])` if outbound SMTP fails or times out, guaranteeing that the Admin **always** receives the in-app notification in their Notification Box (`مركز الإشعارات`) alongside the email attempt.
  - Include the requester's email, contact phone/account identifier, preferred payout method, and notes in `AffiliatePayoutStatusNotification` (both mail and database metadata) and display them clearly in `/[locale]/admin/payouts/page.tsx`.
- **FR-208 (P0 — 5-State UI Matrix & Bidirectional RTL/LTR Symmetry)**:
  - Enforce explicit rendering for `Idle`, `Loading`, `Success`, `Error`, and `Empty` states across the Wallet section and Withdrawal Modal, using 100% CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) and `<bdi dir="ltr">` for all `$ USD` amounts and `#KNZ-PAY-...` identifiers.

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### User Story 1: Cash Prize Lands in Wallet & Displays on `/tickets#wallet` (US-1)
- **Given** an Administrator grants a promotional cash award worth `$10.00 USD` (`valuation_usd_cents = 1000`, `award_title = "you won"`) to a learner (or the learner already has an existing promotional cash award in `promotional_awards`),
- **When** the learner clicks the notification in the Notification Box or visits `/[locale]/tickets`,
- **Then** the notification CTA reads `"عرض المحفظة والجائزة النقدية"` (`"View Wallet & Cash Prize"`), routes to `/[locale]/tickets#wallet`, and the **My Cash Wallet & Prizes** section displays an Available Cash Balance of **`$10.00 USD`** along with the `"you won"` (`$10.00 USD`) prize card.

### User Story 2: Admin-Coordinated Cash Withdrawal Request Without WhatsApp (US-2)
- **Given** a learner has `$10.00 USD` in their Cash Wallet from a promotional prize,
- **When** the learner clicks `"طلب سحب الرصيد النقدي والتواصل مع الإدارة"` (`"Request Cash Withdrawal & Contact Admin"`),
- **Then** the Withdrawal Request Modal opens with `$10.00` eligible for withdrawal (not blocked by the `$15.00` sales commission threshold), displays trusted channels without any WhatsApp references, and allows the learner to submit their withdrawal amount, preferred channel, full legal name, contact phone/email/account identifier, and note to the Admin.

### User Story 3: Admin In-App Notification Box, Email Alert & Payout Settlement (US-3)
- **Given** a learner submits a `$10.00 USD` withdrawal request (`KNZ-PAY-...`),
- **When** the backend processes `POST /api/v1/affiliate/payouts/request`,
- **Then** the learner's available balance is atomically debited by `$10.00 USD`, the Admin receives an in-app notification in their Notification Box (`مركز الإشعارات`) and an email notification with the withdrawal details, and the Admin can view the learner's full contact details and settle or reject the request at `/[locale]/admin/payouts`.

---

## 5. Explicitly Out of Scope

- Direct automated bank/Stripe Connect instant payouts to user bank accounts without Admin review and manual transfer coordination.
- WhatsApp integration or `wa.me` deep links (explicitly removed per Owner instruction).
- Displaying Iraqi Dinar (`IQD`) in the learner wallet UI (all wallet balances and prizes are displayed in `$ USD` backed by integer cents).

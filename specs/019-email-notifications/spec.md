# Feature Specification: Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

**Feature Branch**: `019-email-notifications`  
**Created**: 2026-10-17  
**Status**: Draft (Ready for Planning — Zero Application Code Modified)  
**Input**: 6 Pre-Coding Pillar documents in `docs/precode/019-email-notifications/01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`, `PROGRESS.md` (Commitment #1), `docs/precode/018-draw-tracks-and-marketing-ui/01-PRD.md` (`FR-201`), `DEC-007` (`MASTER.md`), and `DEC-012`.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Automated Pre-Draw Email Alert to Active Non-Expired Real Ticket Holders (Priority: P1)

Active learners who purchased course parts (`$2.00`, `1` ticket) or full bundles (`$10.00`, `12` tickets) and hold active, non-expired promotional tickets (`tickets.status = 'active'` and `source_type != 'admin_reserve'`) automatically receive a bilingual (`ar` / `en`) email and in-app notification via `notifications:evaluate-draw-alerts` (`EvaluateDrawAlertsCommand`) when a published draw (`status` in `['upcoming', 'active']`) is within 15 minutes of `ends_at`, showing their eligible ticket count, up to 5 sample `#KNZ-...` serials, and a direct CTA to `/draws` (`DEC-012` In-Platform 3-Track Programmatic Draw Arena).

**Why this priority**: Directly fulfills `FR-201` from `018-draw-tracks-and-marketing-ui` and fixes the defect in `EvaluateDrawAlertsCommand.php` line 51 where bare `->whereHas('tickets')` failed to exclude `'expired'` tickets from past draws and the 5,000 internal `#KNZ-ADM-*` (`admin_reserve`) tickets.

**Independent Test**: Seed a published draw with `ends_at = now()->addMinutes(10)` along with 3 users: User A (`tickets.status = 'active'`, `source_type = 'learner_purchase'`), User B (`tickets.status = 'expired'`), and User C (`tickets.status = 'active'`, `source_type = 'admin_reserve'`). Run `php artisan notifications:evaluate-draw-alerts` twice and verify User A receives exactly 1 `LiveDrawAlertNotification` (`database` + `mail`) linking to `/draws`, while Users B and C receive `0`.

**Acceptance Scenarios**:

1. **Given** a published draw (`is_published = true`, `status` in `['upcoming', 'active']`, `ends_at` within 15 minutes of `now()`), **When** `php artisan notifications:evaluate-draw-alerts` runs, **Then** every active user (who has not opted out of `prize_draw_promotions`) holding at least one ticket with `tickets.status = 'active'` and `source_type != 'admin_reserve'` receives one `LiveDrawAlertNotification` (`database` + `mail`) containing their active ticket count, up to 5 sample `#KNZ-...` serials, and an action button pointing to `/draws`.
2. **Given** a learner whose tickets from past draws all have `tickets.status = 'expired'` or `'voided'`, or an internal account holding only `source_type = 'admin_reserve'` tickets, **When** `php artisan notifications:evaluate-draw-alerts` runs for an upcoming draw, **Then** those accounts receive `0` pre-draw notifications.
3. **Given** a draw for which `LiveDrawAlertNotification` (`UUIDv5` `"draw_15m:{$draw->id}:{$user->id}"`) was already persisted in `notifications`, **When** `php artisan notifications:evaluate-draw-alerts` runs again on subsequent scheduler ticks, **Then** `0` duplicate emails or database notifications are created.

---

### User Story 2 - USD-Pure Transactional Email Suite: Orders, Tickets, Winners, Instant `40%` Commissions & Affiliate Payout Updates (Priority: P2)

Learners and affiliate promoters receive reliable, post-commit (`DB::afterCommit`), idempotent transactional emails formatted strictly in **100% USD (`$XX.XX`)** (`DEC-012`) across the complete lifecycle:
- **Order Confirmation (`OrderConfirmationNotification`)**: Displays `$2.00` (part) or `$10.00` (bundle) in USD with zero legacy `IQD` / `د.ع` leakage.
- **Ticket Issuance (`TicketIssuanceNotification`)**: Lists issued promotional tickets (`1` per part / `12` per full bundle) and links to `/tickets`.
- **Winner KYC Claim (`WinnerKycNotification`)**: Dispatches both when a draw completes (`DrawLifecycleService::complete`) and when an Admin selects or updates a real learner winner via `DrawLifecycleService::updateWinnerMetadata` (`targeted` or `random_real` mode), linking to `/account/kyc`.
- **Instant `40%` Promoter Commission Earned ("إشعار الفرحة الفوري" — `AffiliateCommissionEarnedNotification` — NEW)**: Dispatches inside `DB::afterCommit()` whenever `AffiliateCommissionService::creditSalesCommission()` mints a new `sales_commission` ledger entry (`$0.80` on a `$2.00` part or `$4.00` on a `$10.00` bundle), displaying the earned USD commission and updated available USD balance, linking to `/affiliate`.
- **Affiliate Payout Status (`AffiliatePayoutStatusNotification` — NEW)**: Dispatches when an Admin settles a payout (`settlePayout` $\rightarrow$ `settled`), rejects a payout with a reason (`rejectPayout` $\rightarrow$ `rejected` with balance reversal confirmation), or performs a 1-click manual balance zeroing (`zeroAffiliateBalance` $\rightarrow$ `manual_zeroed`), linking to `/affiliate`.

**Why this priority**: Completes `PROGRESS.md` Deferred Commitment #1 (*"Transactional emails (OTP, order receipts, draw winners, payout updates)"*) plus the client's **"إشعار الفرحة الفوري"** requirement (`WhatsApp Chat with @Prof.Ali.txt` lines 88, 178, 184) and closes the gap where `AffiliateCommissionService`, `AffiliatePayoutService`, and `DrawLifecycleService::updateWinnerMetadata()` mutated financial/winner state without notifying the user by email.

**Independent Test**: Execute `AffiliateCommissionService::creditSalesCommission()`, `AffiliatePayoutService::settlePayout()`, `rejectPayout()`, and `zeroAffiliateBalance()`, `DrawLifecycleService::updateWinnerMetadata()` (`random_real` and `targeted`), and `OrderService::fulfillOrder()` under `Notification::fake()`, verifying that each domain action dispatches its corresponding notification after commit with 100% USD (`$`) formatting and deterministic UUIDv5 idempotency.

**Acceptance Scenarios**:

1. **Given** an affiliate promoter with a pending payout request (`#KNZ-PAY-...`), **When** an Admin settles (`settlePayout`) or rejects (`rejectPayout`) the payout, **Then** `AffiliatePayoutStatusNotification` is dispatched via `database` and `mail` after transaction commit displaying the payout amount in USD (`$XX.XX`), the reference number or rejection reason, and zero `IQD` / `د.ع` text.
2. **Given** an affiliate promoter with available commission balance, **When** an Admin executes 1-click balance zeroing (`zeroAffiliateBalance`), **Then** a single consolidated `AffiliatePayoutStatusNotification` (`event_type = 'manual_zeroed'`) is dispatched after commit showing the total settled USD amount and reference number.
3. **Given** an Admin selecting a real learner's ticket via `DrawLifecycleService::updateWinnerMetadata()` (`selection_mode = 'targeted'` or `'random_real'`), **When** the transaction commits, **Then** `WinnerKycNotification` is dispatched to that learner with canonical UUIDv5 `"winner_kyc:{$winner->id}"`, while selecting an `admin_reserve` ticket dispatches `0` learner emails.
4. **Given** a completed order whose course record contains a legacy `IQD` or `د.ع` string in `display_price_label`, **When** `OrderConfirmationNotification::toMail()` builds the email, **Then** it renders the authoritative USD amount (`'$' . number_format($order->total_amount_cents / 100, 2)`) and strips any `IQD` / `د.ع` label (`DEC-012`).
5. **Given** a referred buyer whose completed `$2.00` part or `$10.00` bundle order has a `ReferralAttribution` record, **When** `AffiliateCommissionService::creditSalesCommission()` mints the `40%` `sales_commission` ledger entry (`$0.80` or `$4.00`) and commits, **Then** `AffiliateCommissionEarnedNotification` (UUIDv5 `"affiliate_commission_earned:{$entry->id}"`) is dispatched once to the promoter via `database` and `mail`, and idempotent replays of `creditSalesCommission()` dispatch `0` duplicate notifications.

---

### User Story 3 - Admin Email Subscriber Directory, 5-Segment Filtration & Safe UTF-8 BOM CSV Export (Priority: P3)

Authorized Administrators (`manage_platform_settings` capability) can open **Tab 2: Email Subscribers & CSV Export** inside `/[locale]/admin/broadcasts`, view live KPI counts across 5 canonical audience segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), filter and search subscribers by email, display name, or `#KNZ-...` learner code, and export any segment as a streamed UTF-8 BOM CSV file protected against spreadsheet formula injection.

**Why this priority**: Gives the marketing owner immediate visibility into verified subscriber emails and 1-click audience export for Meta Ads, TikTok Ads, Google Ads, and external email tools (`PROGRESS.md` Commitment #1 & `FR-201`).

**Independent Test**: Authenticate as an Admin with `manage_platform_settings`, call `GET /api/v1/admin/notifications/subscribers?segment=active_draw_ticket_holders` and `GET /api/v1/admin/notifications/subscribers/export?segment=active_draw_ticket_holders`, and verify accurate segment counts, UTF-8 BOM (`\xEF\xBB\xBF`) prefix, formula-injection sanitization (`'=SUM(...)`), and an immutable `notification.subscribers_exported` audit log entry.

**Acceptance Scenarios**:

1. **Given** an authorized Admin on `/[locale]/admin/broadcasts`, **When** they open the **Email Subscribers & CSV Export** tab and select any of the 5 segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`) or search by `#KNZ-...` / email, **Then** the table displays matching active users with their `learner_code`, `email`, `display_name`, `marketing_subscribed`, `active_tickets_count`, `completed_orders_count`, `total_spent_usd` (`$XX.XX`), and `created_at`.
2. **Given** an authorized Admin clicking **Export CSV**, **When** `GET /api/v1/admin/notifications/subscribers/export` streams the response, **Then** the file starts with `\xEF\xBB\xBF` (UTF-8 BOM), prefixes any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`, and writes a `notification.subscribers_exported` entry to `admin_audit_logs`.
3. **Given** an unauthenticated user or a user lacking `manage_platform_settings` capability, **When** they request `GET /api/v1/admin/notifications/subscribers` or `/export`, **Then** the API rejects the request with `401 Unauthorized` or `403 Forbidden`.

---

### User Story 4 - Multi-Channel Admin Bulk Broadcast Console (In-App + Queued Email) (Priority: P4)

Authorized Administrators (`manage_platform_settings`) can compose a bilingual (`ar` / `en`) campaign in **Tab 1: Compose & History** on `/[locale]/admin/broadcasts`, choose one of the 5 target segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), select delivery channels (`in_app`, `email`, or both `['in_app', 'email']`), dispatch the campaign asynchronously in background queue chunks (`ShouldQueue`), and inspect past broadcasts via `GET /api/v1/admin/notifications/broadcasts`.

**Why this priority**: Upgrades `AdminBroadcastController` with 5-segment targeting, campaign history inspection, and a dedicated Admin UI page accessible from the Admin Sidebar (`AdminNav.tsx`).

**Independent Test**: Submit `POST /api/v1/admin/notifications/broadcast` with `target_segment: "active_draw_ticket_holders"` and `channels: ["in_app", "email"]`, verify `201 Created`, confirm `AdminBroadcastNotification` is queued only for subscribed active non-reserve ticket holders, and verify `GET /api/v1/admin/notifications/broadcasts` returns the created campaign.

**Acceptance Scenarios**:

1. **Given** an authorized Admin submitting a broadcast with `channels: ["in_app", "email"]` and `target_segment: "active_draw_ticket_holders"`, **When** `POST /api/v1/admin/notifications/broadcast` executes, **Then** `AdminBroadcastNotification` is queued across both `database` and `mail` channels for subscribed users in that segment and returns `broadcast_id`, `sent_count`, `target_segment`, and `channels`.
2. **Given** an existing API caller (such as `AdminBroadcastAndPreferencesTest`) that omits `target_segment` in `POST /api/v1/admin/notifications/broadcast`, **When** the request is processed, **Then** `target_segment` defaults to `"all_learners"` so backward compatibility with existing tests is preserved.

---

### Edge Cases

- **Expired & Admin Reserve Ticket Isolation (Per-Tier Daily / Weekly / Monthly Window)**: `EvaluateDrawAlertsCommand` filters `whereHas('tickets', ...)` by `tickets.status = 'active'`, `source_type != 'admin_reserve'`, AND the draw's active window (`starts_at <= tickets.issued_at <= ends_at` matching `TicketController::index`), guaranteeing that Daily Draw alerts only notify active Daily Draw participants, Weekly Draw alerts only notify active Weekly Draw participants, Monthly Draw alerts only notify active Monthly Draw participants, and neither expired tickets from earlier windows nor the 5,000 `#KNZ-ADM-*` reserve tickets ever trigger pre-draw emails.
- **Winner Re-Selection via `updateWinnerMetadata()`**: Preserving `"winner_kyc:{$winner->id}"` as the `WinnerKycNotification` UUIDv5 seed while deleting any existing `winner_kyc:{$winner->id}` notification row when `winning_ticket_serial` changes ensures `DrawNotificationTest` stays 100% green while allowing re-selected winners to receive their KYC email.
- **1-Click Balance Zeroing with Open Payout Requests**: When `AffiliatePayoutService::zeroAffiliateBalance()` settles open payout requests internally before zeroing remaining balance, internal calls pass `$suppressNotification = true` to `settlePayout()` so the affiliate promoter receives exactly one consolidated `manual_zeroed` email instead of multiple partial emails.
- **CSV Formula Injection (`=CMD|...`)**: If a user registers with a display name starting with `=`, `+`, `-`, `@`, `\t`, or `\r`, `exportSubscribersCsv()` prefixes the cell with `'` so Excel/Google Sheets treats it strictly as plain text.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-1901**: `EvaluateDrawAlertsCommand` (`notifications:evaluate-draw-alerts`) MUST dispatch `LiveDrawAlertNotification` exclusively to active users (who have not opted out of `prize_draw_promotions`) holding `tickets.status = 'active'` with `source_type != 'admin_reserve'` whose `tickets.issued_at` falls within that draw's `[starts_at, ends_at]` window (so Daily, Weekly, and Monthly draws notify only their respective non-expired ticket holders).
- **FR-1902**: `LiveDrawAlertNotification` MUST include the recipient's active ticket count and up to 5 sample `#KNZ-...` serials, and MUST route its `action_url` strictly to `/draws` (`DEC-012`).
- **FR-1903**: Pre-draw alerts MUST preserve deterministic UUIDv5 idempotency (`"draw_15m:{$draw->id}:{$user->id}"`) so repeated scheduler runs never duplicate notifications.
- **FR-1904**: System MUST provide `AffiliatePayoutStatusNotification` (`ShouldQueue`, `via: ['database', 'mail']`, UUIDv5 `"affiliate_payout:{$payout->id}:{$eventType}"`) dispatched inside `DB::afterCommit()` in `AffiliatePayoutService::settlePayout()` (`settled`), `rejectPayout()` (`rejected`), and `zeroAffiliateBalance()` (`manual_zeroed`), AND `AffiliateCommissionEarnedNotification` (**"إشعار الفرحة الفوري"**, `ShouldQueue`, `via: ['database', 'mail']`, UUIDv5 `"affiliate_commission_earned:{$entry->id}"`) dispatched inside `DB::afterCommit()` in `AffiliateCommissionService::creditSalesCommission()` whenever a new `40%` `sales_commission` (`$0.80` or `$4.00`) is minted, all formatted in 100% USD (`$XX.XX`) (`DEC-012`).
- **FR-1905**: System MUST dispatch `WinnerKycNotification` inside `DB::afterCommit()` in `DrawLifecycleService::updateWinnerMetadata()` (UUIDv5 `"winner_kyc:{$winner->id}"`) whenever a real non-reserve ticket is selected, and MUST sanitize `OrderConfirmationNotification` to render authoritative USD (`$XX.XX`) with zero `IQD` / `د.ع` text.
- **FR-1906**: `POST /api/v1/admin/notifications/broadcast` (`AdminBroadcastController::store`) MUST support `target_segment` (default `'all_learners'`) and `GET /api/v1/admin/notifications/broadcasts` (`AdminBroadcastController::index`) MUST return paginated campaign history.
- **FR-1907**: Both broadcast dispatch and subscriber directory/export MUST support 5 canonical segments: `all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, and `affiliates`.
- **FR-1908**: `GET /api/v1/admin/notifications/subscribers` MUST return paginated subscriber records (`learner_code`, `email`, `display_name`, `status`, `marketing_subscribed`, `active_tickets_count`, `total_tickets_count`, `completed_orders_count`, `total_spent_cents`, `total_spent_usd`, `is_affiliate`, `created_at`) plus `segment_counts` for all 5 segments, guarded by `admin.capability:manage_platform_settings`.
- **FR-1909**: `GET /api/v1/admin/notifications/subscribers/export` MUST stream an RFC 4180 UTF-8 BOM (`\xEF\xBB\xBF`) CSV with OWASP formula-injection sanitization and write a `notification.subscribers_exported` audit record.
- **FR-1910**: System MUST create `frontend/src/app/[locale]/admin/broadcasts/page.tsx` with a two-tab `@/components/ui/tabs` workspace (**Tab 1: Compose & History**, **Tab 2: Email Subscribers & CSV Export**) and register `/admin/broadcasts` in `frontend/src/lib/admin/nav.ts` and `frontend/src/components/admin/AdminNav.tsx` under `manage_platform_settings`.

### Key Entities

- **`AdminBroadcast` (`admin_broadcasts` table)**: Extended with `target_segment` (`string(64)`, default `'all_learners'`) and composite index `admin_broadcasts_segment_created_idx`.
- **`Notification` (`notifications` table)**: Stores deterministic UUIDv5 primary keys and bilingual (`ar` / `en`) JSON payloads for `LiveDrawAlertNotification`, `OrderConfirmationNotification`, `TicketIssuanceNotification`, `WinnerKycNotification`, `AffiliateCommissionEarnedNotification`, `AffiliatePayoutStatusNotification`, and `AdminBroadcastNotification`.
- **`AffiliateLedgerEntry` & `AffiliatePayout` (`affiliate_ledger_entries` & `affiliate_payouts` tables)**: Authoritative financial entities (`amount_cents` in USD) driving `AffiliateCommissionEarnedNotification` (`sales_commission` `$0.80` / `$4.00`) and `AffiliatePayoutStatusNotification` across `settled`, `rejected`, and `manual_zeroed` transitions.
- **`AdminAuditLog` (`admin_audit_logs` table)**: Records immutable audit entries for `notification.broadcast_sent` and `notification.subscribers_exported`.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (Zero Expired or Reserve Ticket Leakage)**: `100%` of automated pre-draw emails target users with `tickets.status = 'active'` and `source_type != 'admin_reserve'`; `0` emails are sent to expired ticket holders or the 5,000 `#KNZ-ADM-*` admin reserve tickets.
- **SC-002 (100% Post-Commit Transactional Coverage)**: Order receipts, ticket issuances, instant `40%` referral commissions (`$0.80` / `$4.00`), draw winner selections (`complete` and `updateWinnerMetadata`), and affiliate payout updates (`settled`, `rejected`, `manual_zeroed`) all dispatch after database commit with `0` duplicate notifications on retry.
- **SC-003 (100% USD & Country-Free Purity — `DEC-012`)**: `0` occurrences of `IQD`, `د.ع`, `دينار`, or country names in any generated email subject, email body, CSV column, or Admin UI label.
- **SC-004 (CSV Export Integrity & Security)**: `100%` of exported CSV files begin with UTF-8 BOM (`\xEF\xBB\xBF`) and neutralize leading formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **SC-005 (Bilingual RTL/LTR, Design & Route Capability Compliance)**: `0` physical directional Tailwind classes, `0` `MASTER.md` Law 1/Law 2 violations across `/[locale]/admin/broadcasts`, and `52/52` admin routes passing `AdminRoutesCapabilityCoverageTest`.

---

## Assumptions

- Outbound email transport uses Laravel's configured mailer (`config/mail.php`, SMTP/Resend/SES in production and `log`/`array` in local/testing environments) without requiring any proprietary third-party CRM SDK.
- All active KNZiN learners register or check out with a verified email address (`users.email`), and marketing email opt-out preferences are stored in `notification_preferences`.

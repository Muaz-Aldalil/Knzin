# 01 — Product Requirements Document (PRD): Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

## 1. Executive Summary & Vision

**Feature Name**: Automated Pre-Draw Ticket-Holder Email Alerts, Transactional Email Suite Completion (OTP, Order Receipts, Draw Winners, Affiliate Payout Updates) & Admin Marketing Broadcast / Subscriber List (`019-email-notifications`)  
**Product**: KNZiN (`كنزين`) — Bilingual (`ar` / `en`) E-Learning, Promotional Raffle Draw & Affiliate Platform  
**Status**: Pre-Code Specification (Brownfield Extension — Zero Application Code Modified in This Phase)  
**Canonical Scope Alignment**: Fulfills `PROGRESS.md` Deferred Feature Commitment #1 (*"Email Automation & Marketing Broadcast List (نظام الإشعارات والبريد الإلكتروني) — Transactional emails (OTP, order receipts, draw winners, payout updates) + Admin marketing broadcast list"*) and `docs/precode/018-draw-tracks-and-marketing-ui/01-PRD.md` (`FR-201`).

### Vision Statement
Complete KNZiN's end-to-end email communication architecture by uniting:
1. **Automated Pre-Draw Email & In-App Alerts (`EvaluateDrawAlertsCommand`)**: Upgrade the scheduled command `notifications:evaluate-draw-alerts` (`backend/app/Console/Commands/EvaluateDrawAlertsCommand.php`) so that when a published draw (`status` in `['upcoming', 'active']`) is within 15 minutes of `ends_at`, notifications are dispatched **exclusively to active users holding active, non-expired, real learner tickets** (`tickets.status = 'active'` and `source_type != 'admin_reserve'`), displaying their eligible ticket count, sample `#KNZ-...` serials, and a direct CTA to the in-platform 3-Track Programmatic Draw Arena (`/draws`, per `DEC-012`), while respecting `NotificationPreference` (`prize_draw_promotions`).
2. **Complete Transactional Email Suite (USD-Pure & Idempotent)**:
   - Enforce **100% USD (`$`)** formatting (`$2.00` per part / `$10.00` per full bundle) in `OrderConfirmationNotification`, eliminating any legacy `IQD` / `د.ع` label leakage (`DEC-012`), while preserving `OtpVerificationMail` and `TicketIssuanceNotification`.
   - Ensure `WinnerKycNotification` is reliably dispatched inside `DB::afterCommit()` both when a draw completes (`DrawLifecycleService::complete`) and when an Admin selects or updates a real learner winner via `DrawLifecycleService::updateWinnerMetadata` (`targeted` or `random_real` mode).
   - Introduce `AffiliatePayoutStatusNotification` (`database` + `mail`, `ShouldQueue`) so affiliate promoters receive immediate bilingual email and in-app confirmation in **100% USD (`$`)** whenever an Admin settles a payout (`settlePayout`), rejects a payout with a reason (`rejectPayout`), or performs a 1-click manual balance zeroing (`zeroAffiliateBalance`).
   - Introduce **"إشعار الفرحة الفوري" (`AffiliateCommissionEarnedNotification` — `database` + `mail`, `ShouldQueue`)** so `40%` affiliate promoters receive an instant celebratory email and in-app notification in **100% USD (`$`)** (`$0.80` on a `$2.00` part or `$4.00` on a `$10.00` bundle) inside `DB::afterCommit()` whenever `AffiliateCommissionService::creditSalesCommission()` mints a new `sales_commission` ledger entry.
3. **Admin Marketing Broadcast & Email Subscriber List Console (`/[locale]/admin/broadcasts`)**:
   - Create the dedicated Admin Broadcast & Subscriber Console (`frontend/src/app/[locale]/admin/broadcasts/page.tsx`) and link it in the Admin Sidebar (`AdminNav.tsx` / `nav.ts`) under `manage_platform_settings` (`AdminCapabilities::MANAGE_PLATFORM_SETTINGS`).
   - Extend `AdminBroadcastController` (`POST /api/v1/admin/notifications/broadcast`, `GET /api/v1/admin/notifications/broadcasts`, `GET /api/v1/admin/notifications/subscribers`, `GET /api/v1/admin/notifications/subscribers/export`) with 5 canonical audience segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), live subscriber search, `NotificationPreference` opt-out visibility, and streamed UTF-8 BOM CSV export with OWASP formula-injection protection.

---

## 2. Repository Evidence & Current State Audit

| Subsystem | Verified Repository File | Current State | Identified Gap (`019-email-notifications`) |
| :--- | :--- | :--- | :--- |
| **Pre-Draw Alert Command & Notification** | `backend/app/Console/Commands/EvaluateDrawAlertsCommand.php`, `backend/app/Notifications/LiveDrawAlertNotification.php`, `backend/routes/console.php` | `notifications:evaluate-draw-alerts` is scheduled every 5m in `routes/console.php` (line 27) and queries `Draw::where('is_published', true)->whereIn('status', ['upcoming', 'active'])->whereBetween('ends_at', [$now, $windowEnd])`. | **Defect in line 51**: Uses bare `->whereHas('tickets')`, which includes users whose tickets from past draws are `'expired'` AND the holder of the 5,000 `'admin_reserve'` (`#KNZ-ADM-*`) tickets! Also `LiveDrawAlertNotification` routes to `/draws/{id}/live` instead of `/draws` (`DEC-012`) and omits the user's eligible ticket count and sample serials. |
| **Order & Ticket Transactional Emails** | `backend/app/Notifications/OrderConfirmationNotification.php`, `TicketIssuanceNotification.php` | Dispatched after commit on `OrderService::fulfillOrder()` and `GenerateTicketsJob`. | `OrderConfirmationNotification` line 46 outputs `$this->order->display_price_label` directly (which in legacy records/tests can contain `'13,000 IQD'`); must enforce USD-only (`$XX.XX`) formatting (`DEC-012`). |
| **Winner KYC Transactional Email** | `backend/app/Notifications/WinnerKycNotification.php`, `backend/app/Services/Admin/DrawLifecycleService.php` | Dispatched in `DrawLifecycleService::complete()` (lines 262–271) with UUIDv5 `"winner_kyc:{$winner->id}"`. | `DrawLifecycleService::updateWinnerMetadata()` (lines 282–444) creates/updates `DrawWinner` without dispatching `WinnerKycNotification`. Must dispatch after commit when a real non-reserve ticket is selected, and clear any prior notification row if the winning serial changed. |
| **Affiliate Payout Status Emails** | `backend/app/Services/AffiliatePayoutService.php` (`settlePayout`, `rejectPayout`, `zeroAffiliateBalance`) | Updates `AffiliatePayout` and `AffiliateLedgerEntry` and writes audit logs, but dispatches **zero notifications** to the affiliate promoter. | Required by `PROGRESS.md` Line 11 (*"payout updates"*): create `AffiliatePayoutStatusNotification` (`database` + `mail`) in 100% USD (`$`) for `settled`, `rejected`, and `manual_zeroed` events. |
| **Instant `40%` Promoter Commission Email ("إشعار الفرحة الفوري")** | `backend/app/Services/AffiliateCommissionService.php` (`creditSalesCommission`, lines 24–67) | Mints `AffiliateLedgerEntry` (`entry_type = 'sales_commission'`, `4000` bps = `40%`, `$0.80` or `$4.00` USD) inside `DB::transaction()`, but dispatches **zero notifications** to the promoter. | Required by Client Specification (`WhatsApp Chat with @Prof.Ali.txt` lines 88, 178, 184): create `AffiliateCommissionEarnedNotification` (`database` + `mail`, UUIDv5 `"affiliate_commission_earned:{$entry->id}"`) dispatched inside `DB::afterCommit()` whenever a new `sales_commission` entry is minted. |
| **Admin Broadcast Model & Controller** | `backend/app/Models/AdminBroadcast.php`, `backend/app/Http/Controllers/Admin/AdminBroadcastController.php`, `backend/app/Notifications/AdminBroadcastNotification.php` | `POST /api/v1/admin/notifications/broadcast` (guarded by `admin.capability:manage_platform_settings`) creates an `AdminBroadcast` record (`channels` in `['in_app', 'email']`) and notifies active users respecting `NotificationPreference`. | Missing `target_segment` column/filter (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), missing `GET /api/v1/admin/notifications/broadcasts` history endpoint, missing `GET /api/v1/admin/notifications/subscribers` directory endpoint, missing `GET /api/v1/admin/notifications/subscribers/export` CSV endpoint, and missing Frontend UI page `frontend/src/app/[locale]/admin/broadcasts/page.tsx`. |

---

## 3. Target Personas & Formal User Stories

### 3.1 Target Personas
1. **Active Ticket Holder (Learner)**: Purchased at least one course part (`$2.00`, `1` promotional ticket) or full bundle (`$10.00`, `12` promotional tickets) and holds active, non-expired tickets (`tickets.status = 'active'`, `source_type != 'admin_reserve'`).
2. **Affiliate Promoter (`شريك الـ 40%`)**: Shares their referral link (`?ref=KNZ-...`), earns `40%` instant sales commission (`$0.80` on a `$2.00` part or `$4.00` on a `$10.00` bundle) and `20%` co-prize reward (`DEC-012`), and wants immediate email + in-app confirmation in USD (`$`) both when a referred buyer completes a purchase (**"إشعار الفرحة الفوري"**) and when their payout is settled, rejected (with reason), or manually zeroed.
3. **Platform Administrator**: Holds `manage_platform_settings` (`AdminCapabilities::MANAGE_PLATFORM_SETTINGS`) and needs a unified Admin Console (`/ar/admin/broadcasts` & `/en/admin/broadcasts`) to inspect/search email subscribers across 5 segments, export UTF-8 BOM CSV lists, and dispatch multi-channel (`in_app` + `email`) campaigns.

### 3.2 Formal User Stories with Acceptance Criteria

#### User Story 1 — Automated Pre-Draw Email Alert to Active Non-Expired Real Ticket Holders (Priority: P0)
As an **Active Learner Ticket Holder**, I want `notifications:evaluate-draw-alerts` to send me an automated email and in-app notification when a published draw is within 15 minutes of `ends_at` that shows how many active non-expired tickets I hold and links directly to `/draws`, so I can watch the 3-Track Programmatic Draw Arena live.
- **Given** a published draw (`is_published = true`, `status` in `['upcoming', 'active']`, `ends_at` within 15 minutes from `now()`),
- **When** `php artisan notifications:evaluate-draw-alerts` executes,
- **Then** every active user (who has not opted out of `prize_draw_promotions`) holding at least one ticket with `tickets.status = 'active'` and `source_type != 'admin_reserve'` receives exactly one `LiveDrawAlertNotification` (`database` + `mail`, UUIDv5 `"draw_15m:{$draw->id}:{$user->id}"`) containing their active ticket count, sample `#KNZ-...` serials, and `/draws` action URL, while users with only `'expired'` tickets or `'admin_reserve'` tickets receive `0` notifications.

#### User Story 2 — USD-Pure Order, Ticket, Winner, Instant `40%` Commission & Affiliate Payout Transactional Emails (Priority: P0)
As a **Learner or Affiliate Promoter**, I want all transactional emails (Order Confirmation, Ticket Issuance, Draw Winner KYC, Instant `40%` Referral Commission Earned **"إشعار الفرحة الفوري"**, and Affiliate Payout Settled/Rejected/Zeroed) to display amounts exclusively in USD (`$`) with zero `IQD` or country references (`DEC-012`), and to arrive reliably after database commit without duplicate emails.
- **Given** a completed order (including a referred purchase that mints a `40%` `sales_commission` in `AffiliateCommissionService::creditSalesCommission()`), a newly selected real winner in `DrawLifecycleService::updateWinnerMetadata()`, or an affiliate payout settled/rejected/zeroed in `AffiliatePayoutService`,
- **When** the database transaction commits (`DB::afterCommit`),
- **Then** the corresponding notification (`OrderConfirmationNotification`, `TicketIssuanceNotification`, `WinnerKycNotification`, `AffiliateCommissionEarnedNotification`, or `AffiliatePayoutStatusNotification`) is queued once using deterministic UUIDv5 and formats all monetary values strictly in USD (`$XX.XX`) with zero `IQD` or `د.ع` text.

#### User Story 3 — Admin Email Subscriber Directory & 5-Segment Filtration (Priority: P0)
As an **Authorized Admin (`manage_platform_settings`)**, I want to browse and filter the platform's verified email subscriber list across 5 canonical segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`) and search by email, display name, or learner code (`#KNZ-...`), so I know the exact reach of every segment before launching a campaign.
- **Given** an administrator authenticated with `manage_platform_settings` capability on `/[locale]/admin/broadcasts`,
- **When** they select a segment filter (such as `active_draw_ticket_holders` or `affiliates`) or enter a search query,
- **Then** `GET /api/v1/admin/notifications/subscribers` returns the matching paginated subscribers along with live `segment_counts` for all 5 segments.

#### User Story 4 — One-Click Segmented CSV Export for Ad Platforms (Priority: P0)
As an **Authorized Admin (`manage_platform_settings`)**, I want to export any filtered email segment as a UTF-8 BOM CSV file (`learner_code, email, display_name, status, marketing_subscribed, active_tickets_count, completed_orders_count, total_spent_usd, registered_at`), so I can upload custom audiences directly to Meta Ads, TikTok Ads, Google Ads, or external email tools without Arabic mojibake or spreadsheet formula-injection risks.
- **Given** an authorized administrator viewing a filtered subscriber segment,
- **When** they request `GET /api/v1/admin/notifications/subscribers/export?segment=active_draw_ticket_holders`,
- **Then** the server streams a UTF-8 BOM (`\xEF\xBB\xBF`) CSV file, prefixes any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`, and records `notification.subscribers_exported` in `admin_audit_logs`.

#### User Story 5 — Multi-Channel Admin Bulk Broadcast Console — In-App + Queued Email (Priority: P0)
As an **Authorized Admin (`manage_platform_settings`)**, I want to compose a bilingual (`ar` / `en`) broadcast on `/[locale]/admin/broadcasts`, target any of the 5 canonical segments, select delivery channels (`in_app`, `email`, or both `['in_app', 'email']`), and review past broadcast campaigns in an audit history table.
- **Given** an authorized administrator submitting a bilingual campaign via `POST /api/v1/admin/notifications/broadcast` with `channels: ["in_app", "email"]` and `target_segment: "active_draw_ticket_holders"`,
- **When** the request is processed,
- **Then** `AdminBroadcastNotification` is queued in chunks for subscribed active users in that segment, `AdminBroadcast` records `target_segment` and `sent_count`, and `GET /api/v1/admin/notifications/broadcasts` returns the paginated broadcast history.

---

## 4. Functional Requirements (`FR-1901` – `FR-1910`)

- **`FR-1901` (Pre-Draw Eligibility Filter & Reserve Isolation in `EvaluateDrawAlertsCommand`)**:
  Upgrade `EvaluateDrawAlertsCommand` (`notifications:evaluate-draw-alerts`) so eligible recipients are active users (`users.status = 'active'`) who have not opted out of `prize_draw_promotions` (`NotificationPreference`) and who hold at least one ticket in `tickets` with:
  1. `tickets.status = 'active'` (strictly excluding `'expired'`, `'voided'`, or `'won'` tickets from past draws), and
  2. `tickets.source_type IS NULL OR tickets.source_type != 'admin_reserve'` (strictly excluding the 5,000 internal `#KNZ-ADM-*` admin reserve tickets).
- **`FR-1902` (Pre-Draw Email Content & In-Platform `/draws` Routing)**:
  Upgrade `LiveDrawAlertNotification` to accept `int $activeTicketCount = 1` and `array $sampleSerials = []`, include the recipient's active ticket count and up to 5 sample `#KNZ-...` serials in `toMail()` and `toArray()['metadata']`, and route `action_url` strictly to `/draws` (`{FRONTEND_URL}/draws` in `toMail()`, `'/draws'` in `toArray()`, enforcing `DEC-012`).
- **`FR-1903` (Pre-Draw Idempotency Preservation)**:
  Preserve the canonical deterministic UUIDv5 key `Uuid::uuid5(Uuid::NAMESPACE_OID, "draw_15m:{$draw->id}:{$user->id}")` in `EvaluateDrawAlertsCommand` and `LiveDrawAlertNotification` so re-running `notifications:evaluate-draw-alerts` never sends duplicate notifications to the same user for the same draw.
- **`FR-1904` (Affiliate Payout Status & Instant `40%` Promoter Commission Transactional Emails)**:
  - Create `App\Notifications\AffiliatePayoutStatusNotification` implementing `ShouldQueue` (`via: ['database', 'mail']`) with deterministic UUIDv5 `"affiliate_payout:{$payout->id}:{$eventType}"` (`settled`, `rejected`, `manual_zeroed`) and 100% USD (`$XX.XX`) formatting (`DEC-012`), hooked inside `DB::afterCommit()` in `AffiliatePayoutService::settlePayout()`, `rejectPayout()`, and `zeroAffiliateBalance()`.
  - Create `App\Notifications\AffiliateCommissionEarnedNotification` (**"إشعار الفرحة الفوري"**) implementing `ShouldQueue` (`via: ['database', 'mail']`) with deterministic UUIDv5 `"affiliate_commission_earned:{$entry->id}"` and 100% USD (`$XX.XX`) formatting (`$0.80` on a `$2.00` part or `$4.00` on a `$10.00` bundle + live available USD balance), hooked inside `DB::afterCommit()` in `AffiliateCommissionService::creditSalesCommission()` whenever a new `sales_commission` ledger entry is minted.
- **`FR-1905` (Winner Selection Notification Completeness & USD Purity)**:
  - In `DrawLifecycleService::updateWinnerMetadata()`, whenever a winner record is created or updated and `$matchedTicket?->user` holds a real non-reserve ticket (`source_type != 'admin_reserve'`), dispatch `WinnerKycNotification` inside `DB::afterCommit()` using canonical UUIDv5 `"winner_kyc:{$winner->id}"` (clearing any prior `winner_kyc:{$winner->id}` notification row if `winning_ticket_serial` changed on an existing winner record).
  - In `OrderConfirmationNotification`, format the total price using authoritative USD (`'$' . number_format($this->order->total_amount_cents / 100, 2)`) whenever `display_price_label` is empty or contains `IQD`, `د.ع`, or `دينار` (`DEC-012`).
- **`FR-1906` (Segmented Multi-Channel Admin Broadcasts & History)**:
  Add nullable `target_segment` (default `'all_learners'`) to `admin_broadcasts`, update `POST /api/v1/admin/notifications/broadcast` (`AdminBroadcastController::store`) to filter recipients by `target_segment` (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), and add `GET /api/v1/admin/notifications/broadcasts` (`AdminBroadcastController::index`) to list past broadcast campaigns.
- **`FR-1907` (5 Canonical Audience Segments)**:
  Support 5 canonical audience segments across both Broadcast Dispatch and Subscriber List / CSV Export:
  1. `all_learners`: All active users (`status = 'active'`).
  2. `course_buyers`: Active users with at least one `orders.status = 'completed'`.
  3. `ticket_holders`: Active users holding at least one real ticket (`tickets.source_type != 'admin_reserve'`).
  4. `active_draw_ticket_holders`: Active users holding at least one **active, non-expired** real ticket (`tickets.status = 'active'` and `source_type != 'admin_reserve'`).
  5. `affiliates`: Active users who have referred at least one user (`referredUsers` / `referred_by_user_id`) or have at least one `affiliate_ledger_entries` record.
- **`FR-1908` (Admin Email Subscriber List Endpoint)**:
  Provide `GET /api/v1/admin/notifications/subscribers` guarded by `auth:sanctum` + `admin.principal` + `admin.capability:manage_platform_settings`, supporting `segment`, `search` (matching `email`, `display_name`, or `learner_code`), and `per_page` (`10`–`100`, default `20`), plus aggregate `segment_counts` for KPI summary cards.
- **`FR-1909` (Sanitized UTF-8 BOM CSV Export Endpoint)**:
  Provide `GET /api/v1/admin/notifications/subscribers/export` guarded by `admin.capability:manage_platform_settings`, streaming an RFC 4180 CSV with UTF-8 BOM (`\xEF\xBB\xBF`), OWASP formula-injection neutralization (prefixing cells starting with `=`, `+`, `-`, `@`, `\t`, `\r` with `'`), and an `AdminAuditLog` record (`notification.subscribers_exported`).
- **`FR-1910` (Admin Broadcasts & Subscribers UI Page + Sidebar Navigation)**:
  Create `frontend/src/app/[locale]/admin/broadcasts/page.tsx` with a two-tab `@/components/ui/tabs` workspace (**Tab 1: Compose & History**, **Tab 2: Email Subscribers & CSV Export**) and register `/admin/broadcasts` in `frontend/src/lib/admin/nav.ts` and `frontend/src/components/admin/AdminNav.tsx` under `manage_platform_settings`.

---

## 5. Explicitly Out of Scope (`Related != Included`)

- **Excluded**: Third-party marketing automation SaaS SDKs (e.g., Mailchimp/Brevo webhook sync daemons). KNZiN provides native queued SMTP/Laravel Mail delivery plus standards-compliant CSV export.
- **Excluded**: Modifying `020-installable-pwa` Web Push Notification service workers (tracked separately in `020-installable-pwa`).
- **Excluded**: Any reference to `IQD`, `د.ع`, or country names in email templates, CSV headers (`total_spent_usd` is strictly USD), or UI labels (`DEC-012`).

---

## 6. Success Metrics & Acceptance Criteria

1. **Zero Expired or Reserve Ticket Leakage**: `100%` of automated pre-draw emails (`notifications:evaluate-draw-alerts`) target active users with `tickets.status = 'active'` and `source_type != 'admin_reserve'`.
2. **100% Transactional Lifecycle Coverage**: OTP, Order Confirmation (`$2.00` / `$10.00` USD), Ticket Issuance (`1` / `12` tickets), Draw Winner KYC (`complete` and `updateWinnerMetadata`), and Affiliate Payout Status (`settled`, `rejected`, `manual_zeroed`) all dispatch deterministically after database commit.
3. **100% Idempotency Under Retry**: Running `php artisan notifications:evaluate-draw-alerts` twice for the same draw or retrying `AffiliatePayoutStatusNotification` / `WinnerKycNotification` produces **zero duplicate emails or database notifications**.
4. **CSV Security & Encoding Integrity**: Exported CSV files open cleanly in Microsoft Excel with Arabic names intact (`UTF-8 BOM`) and neutralize leading formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`).
5. **100% Route & Capability Coverage**: `AdminRoutesCapabilityCoverageTest` passes (`52` admin routes, all guarded by `admin.principal` and `admin.capability:manage_platform_settings`).

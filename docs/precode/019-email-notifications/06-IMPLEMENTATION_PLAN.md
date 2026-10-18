# 06 — Implementation Plan & Verification Matrix (`019-email-notifications`)

## 1. Self-Directing Engineering Execution Prompt

When transitioning from `/web-precode` to implementation, execute under the following locked engineering directives:

> **Execution Prompt (`019-email-notifications`)**:
> Build the **Email Automation, Transactional Notification Suite & Admin Marketing Broadcast / Subscriber List (`019-email-notifications`)** feature across `backend/` (Laravel 12) and `frontend/` (Next.js 16) in strict compliance with `DEC-007` (`MASTER.md`), `DEC-012` (`100% USD ($)`, zero `IQD`/`د.ع` or country references, in-platform `/draws` arena), and the Enforced Skill Governance Hierarchy (`/impeccable` for UI, `/muaz-skill` for responsiveness, `/taste-design`, `/feature-febe`, `/shadcn-ui`, `/test-guard`):
> 1. **Database & Model Layer**: Add `target_segment` to `admin_broadcasts` (`database/migrations/2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php`) and update `App\Models\AdminBroadcast`.
> 2. **Automated Pre-Draw Email Engine**: Upgrade `EvaluateDrawAlertsCommand` (`notifications:evaluate-draw-alerts`) to filter exclusively `tickets.status = 'active'` and `source_type != 'admin_reserve'` (while respecting `NotificationPreference`), and upgrade `LiveDrawAlertNotification` to include eligible active ticket count + sample `#KNZ-...` serials and link strictly to `/draws` (`DEC-012`).
> 3. **Transactional Email Suite Completion**:
>    - Create `AffiliatePayoutStatusNotification` (`database` + `mail`, 100% USD `$`) and dispatch inside `DB::afterCommit()` in `AffiliatePayoutService::settlePayout()`, `rejectPayout()`, and `zeroAffiliateBalance()`.
>    - Create `AffiliateCommissionEarnedNotification` (**"إشعار الفرحة الفوري"**, `database` + `mail`, 100% USD `$0.80` / `$4.00`) and dispatch inside `DB::afterCommit()` in `AffiliateCommissionService::creditSalesCommission()` whenever a new `sales_commission` ledger entry is minted.
>    - Hook `WinnerKycNotification` inside `DB::afterCommit()` in `DrawLifecycleService::updateWinnerMetadata()` (preserving canonical UUIDv5 `"winner_kyc:{$winner->id}"` and clearing any prior notification row if the winning serial changed) when a real non-reserve learner ticket is selected.
>    - Enforce USD-only price formatting in `OrderConfirmationNotification` so legacy `IQD`/`د.ع` labels never leak.
> 4. **Admin Marketing Broadcasts & Email Subscriber List**:
>    - Extend `AdminBroadcastController` (`POST /api/v1/admin/notifications/broadcast`, `GET /api/v1/admin/notifications/broadcasts`, `GET /api/v1/admin/notifications/subscribers`, `GET /api/v1/admin/notifications/subscribers/export`) under `admin.capability:manage_platform_settings` with 5 canonical segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), UTF-8 BOM CSV streaming, OWASP formula-injection protection, and `AdminAuditLog` recording.
>    - Update `AdminRoutesCapabilityCoverageTest.php` from `49` to `52` admin routes.
>    - Create `frontend/src/app/[locale]/admin/broadcasts/page.tsx` using `@/components/ui/tabs` (**Tab 1: Compose & History**, **Tab 2: Email Subscribers & CSV Export**) styled strictly with `MASTER.md` tokens (`#000000` / `#0a0d14` / `#121622` and `'Tajawal'`) and register `/admin/broadcasts` in `frontend/src/lib/admin/nav.ts` and `frontend/src/components/admin/AdminNav.tsx`.

---

## 2. Dependency-Ordered Task Breakdown (`T001` – `T017`)

### Phase 1: Database Schema & Model Foundation
- [ ] **`T001`** [Backend Migration]: Create `backend/database/migrations/2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php` adding `target_segment` (default `'all_learners'`) and index `admin_broadcasts_segment_created_idx` to `admin_broadcasts`.
- [ ] **`T002`** [Backend Model]: Update `backend/app/Models/AdminBroadcast.php` to include `'target_segment'` in `$fillable`.

### Phase 2: Automated Pre-Draw Email Engine (`FR-1901` – `FR-1903`)
- [ ] **`T003`** [Notification Upgrade]: Update `backend/app/Notifications/LiveDrawAlertNotification.php` to accept `int $activeTicketCount = 1` and `array $sampleSerials = []`, display them in `toMail()` and `toArray()['metadata']`, and route `action_url` strictly to `/draws` (`DEC-012`).
- [ ] **`T004`** [Console Command Upgrade]: Update `backend/app/Console/Commands/EvaluateDrawAlertsCommand.php` (`notifications:evaluate-draw-alerts`) to filter active users holding `tickets.status = 'active'`, `source_type != 'admin_reserve'`, and `starts_at <= tickets.issued_at <= ends_at` for that draw (so Daily, Weekly, and Monthly draws notify only their respective non-expired ticket holders), respect `NotificationPreference` (`prize_draw_promotions`), and pass `$activeCount` + `$sampleSerials` to `LiveDrawAlertNotification`.
- [ ] **`T005`** [Existing Draw Notification Test Alignment]: Update `backend/tests/Feature/DrawNotificationTest.php` (`test_evaluate_draw_alerts_uses_fallback_url_when_broadcast_url_is_null`) to assert the `/draws` in-platform arena URL (`DEC-012`) and add assertions verifying `'expired'` and `'admin_reserve'` tickets are excluded.

### Phase 3: Transactional Email Suite Completion (`FR-1904` – `FR-1905`)
- [ ] **`T006`** [Affiliate Payout Notification]: Create `backend/app/Notifications/AffiliatePayoutStatusNotification.php` implementing `ShouldQueue` (`via: ['database', 'mail']`) with deterministic UUIDv5 `"affiliate_payout:{$payout->id}:{$eventType}"` and 100% USD (`$XX.XX`) formatting (`settled`, `rejected`, `manual_zeroed`).
- [ ] **`T007`** [Affiliate Payout Service Hooks]: Update `backend/app/Services/AffiliatePayoutService.php` (`settlePayout`, `rejectPayout`, `zeroAffiliateBalance`) to dispatch `AffiliatePayoutStatusNotification` inside `DB::afterCommit()` (adding `bool $suppressNotification = false` on internal `settlePayout` calls from `zeroAffiliateBalance` so 1-click zeroing sends a single consolidated notification).
- [ ] **`T008`** [Winner Metadata Notification Hook]: Update `backend/app/Services/Admin/DrawLifecycleService.php` (`complete` and `updateWinnerMetadata`) to guard `$matchedTicket->source_type !== 'admin_reserve'` and dispatch `WinnerKycNotification` inside `DB::afterCommit()` whenever `$matchedTicket?->user` holds a real non-reserve ticket (deleting any prior `winner_kyc:{$winner->id}` notification row only when `winning_ticket_serial` changed).
- [ ] **`T009`** [Order Confirmation USD Purity]: Update `backend/app/Notifications/OrderConfirmationNotification.php` so `toMail()` formats the order total strictly in USD (`'$' . number_format($this->order->total_amount_cents / 100, 2)`) whenever `display_price_label` is empty or contains any legacy `IQD` / `د.ع` / `دينار` substring (`DEC-012`).
- [ ] **`T010`** [Instant `40%` Promoter Commission Notification ("إشعار الفرحة الفوري")]: Create `backend/app/Notifications/AffiliateCommissionEarnedNotification.php` implementing `ShouldQueue` (`via: ['database', 'mail']`, UUIDv5 `"affiliate_commission_earned:{$entry->id}"`) with 100% USD (`$0.80` / `$4.00`) formatting and `/affiliate` CTA, and update `backend/app/Services/AffiliateCommissionService.php` (`creditSalesCommission`) to dispatch it inside `DB::afterCommit()` whenever a new `sales_commission` ledger entry is minted.

### Phase 4: Admin Segmented Broadcasts & Subscriber CSV API (`FR-1906` – `FR-1909`)
- [ ] **`T011`** [Admin Broadcast & Subscriber Controller]: Update `backend/app/Http/Controllers/Admin/AdminBroadcastController.php` to:
  - Support all 5 canonical segments (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`) in `store()`, `subscribers()`, and `exportSubscribersCsv()`.
  - Add `index(Request $request): JsonResponse` returning paginated `AdminBroadcast` records.
  - Add `subscribers(Request $request): JsonResponse` returning paginated subscribers (`withCount` for active/total tickets and completed orders, `withSum` for completed order cents in USD) plus `segment_counts`.
  - Add `exportSubscribersCsv(Request $request): StreamedResponse` streaming UTF-8 BOM CSV with formula-injection protection and recording `notification.subscribers_exported` in `AdminAuditLog`.
- [ ] **`T012`** [Admin API Routes & Route Count Guard]: Register `GET /api/v1/admin/notifications/broadcasts`, `GET /api/v1/admin/notifications/subscribers`, and `GET /api/v1/admin/notifications/subscribers/export` in `backend/routes/api.php` under `admin.capability:manage_platform_settings`, and update `backend/tests/Feature/Admin/AdminRoutesCapabilityCoverageTest.php` from `49` to `52` routes.

### Phase 5: Admin Broadcast & Email Subscriber UI (`FR-1910` — `/impeccable`, `/muaz-skill`, `/taste-design`, `/feature-febe`)
- [ ] **`T013`** [Bilingual i18n Dictionary & Admin Navigation]: Add Arabic and English keys in `frontend/src/messages/ar.json` and `frontend/src/messages/en.json` and register `/admin/broadcasts` (`Megaphone` icon, `requiredCapabilities: ['manage_platform_settings']`) in `frontend/src/lib/admin/nav.ts` and `frontend/src/components/admin/AdminNav.tsx`.
- [ ] **`T014`** [Admin Broadcast & Subscriber Workspace]: Create `frontend/src/app/[locale]/admin/broadcasts/page.tsx` with `@/components/ui/tabs` and `MASTER.md` tokens (`#000000` / `#0a0d14` / `#121622`, `'Tajawal'`): **Tab 1: Compose & History** with `in_app` + `email` channel checkboxes, 5 segments, and solid `bg-amber-500` Send CTA; **Tab 2: Email Subscribers & CSV Export** with 5 clickable segment KPI cards (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`), logical `start-3.5` + `ps-10` search input, responsive truncated table (`max-w-[180px] truncate` + tooltip), and solid `bg-emerald-600` UTF-8 CSV download trigger.

### Phase 6: Automated Verification & Quality Gates (`/impeccable`, `/muaz-skill`, `/test-guard`)
- [ ] **`T015`** [Backend Feature Tests — Pre-Draw & Transactional Suite]: Create and run `backend/tests/Feature/TransactionalEmailSuiteTest.php` (covering `AffiliatePayoutStatusNotification`, `AffiliateCommissionEarnedNotification` `$0.80` / `$4.00` joy alert, `WinnerKycNotification` on `updateWinnerMetadata`, and USD-pure `OrderConfirmationNotification`) and run `backend/tests/Feature/DrawNotificationTest.php`.
- [ ] **`T016`** [Backend Feature Tests — Subscribers, CSV & Segmented Broadcasts]: Update `backend/tests/Feature/AdminBroadcastAndPreferencesTest.php` (or create `backend/tests/Feature/AdminEmailSubscribersAndBroadcastTest.php`) testing 5-segment filtering, search, RBAC `403`, and UTF-8 BOM CSV export with formula sanitization.
- [ ] **`T017`** [Frontend Invariant & Guard Verification]: Create and run `frontend/src/tests/AdminBroadcastsSubscribersInvariants.test.ts` and execute `.agents/skills/impeccable/scripts/impeccable.cmd detect --json`, `/muaz-skill`, `/rtl-logical-guard`, and `MASTER.md` anti-slop checks.

---

## 3. Risk-Proportional Verification Matrix

| Requirement ID | Verification Target | Test File / Command | Pass Criteria |
| :--- | :--- | :--- | :--- |
| **`FR-1901` – `FR-1903`** | Pre-draw email eligibility (`tickets.status = 'active'`, `source_type != 'admin_reserve'`), `/draws` URL, and UUIDv5 idempotency | `php artisan test --filter=DrawNotificationTest` | Active real ticket holders receive `LiveDrawAlertNotification` (`database` + `mail`) with `/draws` CTA; expired ticket holders and `admin_reserve` receive `0`; re-running command sends `0` duplicates. |
| **`FR-1904` – `FR-1905`** | Transactional email suite (`AffiliatePayoutStatusNotification` on settle/reject/zero, `AffiliateCommissionEarnedNotification` on `creditSalesCommission()` for `$0.80` / `$4.00`, `WinnerKycNotification` on `updateWinnerMetadata`, USD-only `OrderConfirmationNotification`) | `php artisan test --filter=TransactionalEmailSuiteTest` | All payout lifecycle actions, instant `40%` referral commission minting (`$0.80` and `$4.00`), and `updateWinnerMetadata` dispatch notifications after commit with `$ USD` formatting, zero duplicates on idempotent replay, and zero `IQD` strings. |
| **`FR-1906` – `FR-1909`** | 5-segment filtering, multi-channel broadcast (`in_app` + `email`), subscriber pagination/search, RBAC `403`, UTF-8 BOM CSV export with formula sanitization, and `52` admin routes | `php artisan test --filter="AdminEmailSubscribersAndBroadcastTest|AdminBroadcastAndPreferencesTest|AdminRoutesCapabilityCoverageTest"` | `200/201` for authorized admin, `403` for unauthorized user, CSV starts with `\xEF\xBB\xBF` and prefixes `=SUM(...)` display names with `'=SUM(...)`. |
| **`FR-1910`** | Admin Broadcast & Subscriber UI 5 states, RTL/LTR logical properties, and `MASTER.md` Laws 1 & 2 | `npm --prefix frontend test` | All tabs, segment filters, channel toggles, and CSV export states pass with zero `left-`/`right-` overlap violations. |

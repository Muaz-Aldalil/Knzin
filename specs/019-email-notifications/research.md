# Phase 0 Research: Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

**Date**: 2026-10-17  
**Branch**: `019-email-notifications`

---

## 1. Automated Pre-Draw Ticket-Holder Eligibility (`EvaluateDrawAlertsCommand`)

- **Decision**: Upgrade the existing `App\Console\Commands\EvaluateDrawAlertsCommand` (`notifications:evaluate-draw-alerts`, scheduled every 5 minutes in `backend/routes/console.php` line 27) and `App\Notifications\LiveDrawAlertNotification` rather than creating a duplicate console command.
- **Rationale**:
  - Direct inspection of `EvaluateDrawAlertsCommand.php` (line 51) revealed that it currently queries `User::query()->where('status', 'active')->whereHas('tickets')`. Because `018-draw-tracks-and-marketing-ui` expires tickets after each draw (`tickets.status = 'expired'`) and seeds 5,000 internal reserve tickets (`tickets.source_type = 'admin_reserve'`), bare `->whereHas('tickets')` erroneously includes expired ticket holders and the admin reserve owner!
  - Constraining `whereHas('tickets', fn ($q) => $q->where('status', 'active')->where(fn ($sub) => $sub->whereNull('source_type')->orWhere('source_type', '!=', 'admin_reserve')))`, respecting `NotificationPreference` (`prize_draw_promotions`), passing `$activeCount` + `$sampleSerials` into `LiveDrawAlertNotification`, and updating `LiveDrawAlertNotification` to route to `/draws` (`DEC-012`) fixes the defect directly while preserving the existing `"draw_15m:{$draw->id}:{$user->id}"` UUIDv5 idempotency key tested in `DrawNotificationTest.php`.
- **Alternatives Considered**:
  - *Creating a second command `draws:send-pre-draw-alerts`*: Rejected under Constitutional Rule 3 (*"reuse -> extend -> refactor when justified"*) because `notifications:evaluate-draw-alerts` already exists in `routes/console.php` and `DrawNotificationTest.php`.

---

## 2. Transactional Email Completeness (`AffiliatePayoutService`, `AffiliateCommissionService` & `DrawLifecycleService`)

- **Decision**:
  1. Create `App\Notifications\AffiliatePayoutStatusNotification` (`ShouldQueue`, `via: ['database', 'mail']`, `/affiliate` CTA) with deterministic UUIDv5 `"affiliate_payout:{$payout->id}:{$eventType}"` (`settled`, `rejected`, `manual_zeroed`) and hook it inside `DB::afterCommit()` in `AffiliatePayoutService::settlePayout()`, `rejectPayout()`, and `zeroAffiliateBalance()`.
  2. Create `App\Notifications\AffiliateCommissionEarnedNotification` (**"إشعار الفرحة الفوري"**, `ShouldQueue`, `via: ['database', 'mail']`, `/affiliate` CTA) with deterministic UUIDv5 `"affiliate_commission_earned:{$entry->id}"` and hook it inside `DB::afterCommit()` in `AffiliateCommissionService::creditSalesCommission()` whenever a new `40%` `sales_commission` ledger entry (`$0.80` on a `$2.00` part or `$4.00` on a `$10.00` bundle) is minted.
  3. Hook `WinnerKycNotification` inside `DB::afterCommit()` in `DrawLifecycleService::updateWinnerMetadata()` (and guard `source_type !== 'admin_reserve'` across both `complete()` and `updateWinnerMetadata()`) preserving its canonical UUIDv5 `"winner_kyc:{$winner->id}"` (and deleting any prior notification row for `$winner->id` only when `winning_ticket_serial` changed).
  4. Sanitize `OrderConfirmationNotification::toMail()` so that if `$this->order->display_price_label` is empty or contains legacy `IQD` / `د.ع` / `دينار` substrings, it outputs `'$' . number_format($this->order->total_amount_cents / 100, 2)`.
- **Rationale**:
  - Preserving `"winner_kyc:{$winner->id}"` keeps `DrawNotificationTest::test_draw_completion_dispatches_winner_kyc_notification_to_winning_ticket_owner` (line 220) 100% green while ensuring `updateWinnerMetadata()` also dispatches the winner email, and hooking `AffiliateCommissionEarnedNotification` right after `AffiliateLedgerEntry::create(...)` guarantees zero duplicate emails on idempotent replays.

---

## 3. Segmented Multi-Channel Admin Broadcasts, Route Capability Invariants & CSV Export

- **Decision**:
  1. Add `target_segment` (`string(64)`, default `'all_learners'`) to `admin_broadcasts` via `2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php` and `AdminBroadcast::$fillable`.
  2. Extend `AdminBroadcastController` under `/api/v1/admin/notifications/*` (guarded by `admin.capability:manage_platform_settings` in `backend/routes/api.php` line 205) with `index()` (`GET /api/v1/admin/notifications/broadcasts`), `subscribers()` (`GET /api/v1/admin/notifications/subscribers`), and `exportSubscribersCsv()` (`GET /api/v1/admin/notifications/subscribers/export`), and update `AdminRoutesCapabilityCoverageTest.php` from `49` to `52` routes.
  3. Stream CSV exports via `response()->streamDownload(...)` with a 3-byte UTF-8 BOM (`\xEF\xBB\xBF`), `chunkById(200)`, and OWASP CSV formula-injection neutralization (prefixing cells starting with `=`, `+`, `-`, `@`, `\t`, `\r` with `'`).
- **Rationale**:
  - Aligns 100% with `AdminCapabilities::MANAGE_PLATFORM_SETTINGS`, `AdminBroadcastAndPreferencesTest.php`, and `AdminRoutesCapabilityCoverageTest.php`.

---

## 4. Shadcn UI Workspace & Admin Sidebar Navigation

- **Decision**: Create `frontend/src/app/[locale]/admin/broadcasts/page.tsx` using `@/components/ui/tabs` (`Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`) and register `/admin/broadcasts` in `frontend/src/lib/admin/nav.ts` and `frontend/src/components/admin/AdminNav.tsx` (`Megaphone` icon, `requiredCapabilities: ['manage_platform_settings']`).
- **Rationale**: Provides 1-click access from the Admin Sidebar while keeping campaign composition, history, subscriber search, and CSV export inside a single cohesive workspace obeying `MASTER.md` Laws 1 & 2.

# 02 — Technical Requirements Document (TRD): Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

## 1. System Architecture & Brownfield Integration

### 1.1 Existing Stack Baseline
- **Backend**: Laravel 12 (`PHP 8.3+`), MySQL/MariaDB (SQLite in-memory for Pest/PHPUnit), Laravel Sanctum auth, capability-based Admin RBAC (`AdminCapabilities::MANAGE_PLATFORM_SETTINGS`), `AdminAuditWriter`, and `NotificationPreference` (`course_announcements`, `prize_draw_promotions`, `admin_broadcasts`, `unsubscribed_at`).
- **Notification Pipeline**: Laravel `Notification` system (`notifications` table with deterministic UUIDv5 primary keys + `ShouldQueue` mail channel) and `MailMessage` builder.
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `next-intl` (`ar` default RTL, `en` LTR), `AdminGuard` (`requiredCapability="manage_platform_settings"`), and `@/components/ui/*` shadcn/ui primitives (`frontend/.agy/mcp.json` and `frontend/components.json` registries `@acme`, `@shadcnstudio`, `@shadcnspace`).

### 1.2 Architectural Data Flow
```mermaid
flowchart TD
    subgraph Scheduler["Laravel Scheduler (routes/console.php — Every 5 Minutes)"]
        CRON["notifications:evaluate-draw-alerts (EvaluateDrawAlertsCommand)"]
        CRON -->|"Published draws (upcoming/active) with ends_at in [now, now + 15m]"| ELIG["Query active users with tickets.status = 'active' AND source_type != 'admin_reserve'"]
        ELIG -->|"UUIDv5 draw_15m:{draw_id}:{user_id} + chunkById(250)"| LIVE_NOTIF["LiveDrawAlertNotification (database + mail -> /draws)"]
    end

    subgraph Transactional["Transactional Domain Events (DB::afterCommit)"]
        ORD["OrderService::fulfillOrder()"] -->|"UUIDv5 order_confirmed:{order_id}:{user_id}"| ORD_MAIL["OrderConfirmationNotification ($ USD Only)"]
        TCK["GenerateTicketsJob"] -->|"UUIDv5 ticket_issuance:{order_id}:{user_id}"| TCK_MAIL["TicketIssuanceNotification (1 or 12 Tickets)"]
        COM["AffiliateCommissionService::creditSalesCommission()"] -->|"UUIDv5 affiliate_commission_earned:{entry_id}"| COM_MAIL["AffiliateCommissionEarnedNotification ($0.80 / $4.00 40% Joy Alert)"]
        WIN["DrawLifecycleService::complete() & updateWinnerMetadata()"] -->|"UUIDv5 winner_kyc:{winner_id}"| WIN_MAIL["WinnerKycNotification (/account/kyc)"]
        PAY["AffiliatePayoutService::settlePayout() / rejectPayout() / zeroAffiliateBalance()"] -->|"UUIDv5 affiliate_payout:{payout_id}:{event}"| PAY_MAIL["AffiliatePayoutStatusNotification ($ USD Only)"]
    end

    subgraph AdminUI["Admin Broadcast & Subscriber Console (/[locale]/admin/broadcasts)"]
        TAB1["Tab 1: Compose Campaign & History"]
        TAB2["Tab 2: Email Subscribers & CSV Export"]
    end

    subgraph AdminAPI["Laravel 12 Admin API (/api/v1/admin/notifications/*)"]
        POST_BC["POST /api/v1/admin/notifications/broadcast"]
        GET_BC["GET /api/v1/admin/notifications/broadcasts"]
        GET_SUB["GET /api/v1/admin/notifications/subscribers"]
        EXP_CSV["GET /api/v1/admin/notifications/subscribers/export"]
    end

    TAB1 -->|"channels: ['in_app','email'], target_segment"| POST_BC
    TAB1 -->|"Paginated history"| GET_BC
    TAB2 -->|"segment, search, page"| GET_SUB
    TAB2 -->|"Download UTF-8 BOM CSV"| EXP_CSV
    POST_BC -->|"Chunk 250 users -> ShouldQueue"| BC_NOTIF["AdminBroadcastNotification (database + mail)"]
```

---

## 2. Backend Technical Specifications

### 2.1 Upgraded Pre-Draw Evaluator (`App\Console\Commands\EvaluateDrawAlertsCommand`)
- **Command Signature**: `notifications:evaluate-draw-alerts` (already registered in `backend/routes/console.php` line 27: `Schedule::command('notifications:evaluate-draw-alerts')->everyFiveMinutes()->withoutOverlapping(5);`).
- **Eligibility Query & Reserve Isolation**:
  1. Queries `Draw::query()->where('is_published', true)->whereIn('status', ['upcoming', 'active'])->whereBetween('ends_at', [$now, $windowEnd])->get()`.
  2. Streams eligible active ticket holders in chunks of `250`, strictly filtering out `'expired'` tickets, `'admin_reserve'` tickets, and users who opted out of `prize_draw_promotions`:
     ```php
     User::query()
         ->where('status', 'active')
         ->whereHas('tickets', function ($q) use ($draw) {
             $q->where('status', 'active')
               ->where(function ($sub) {
                   $sub->whereNull('source_type')
                       ->orWhere('source_type', '!=', 'admin_reserve');
               });
             if ($draw->starts_at) {
                 $q->where('issued_at', '>=', $draw->starts_at);
             }
             if ($draw->ends_at) {
                 $q->where('issued_at', '<=', $draw->ends_at);
             }
         })
         ->with('notificationPreferences')
         ->chunkById(250, function ($users) use ($draw, &$dispatchedCount) {
             foreach ($users as $user) {
                 $prefs = $user->notificationPreferences;
                 if ($prefs && ($prefs->unsubscribed_at !== null || $prefs->prize_draw_promotions === false)) {
                     continue;
                 }
                 $notificationId = Uuid::uuid5(Uuid::NAMESPACE_OID, "draw_15m:{$draw->id}:{$user->id}")->toString();
                 if (DB::table('notifications')->where('id', $notificationId)->exists()) {
                     continue;
                 }
                 $activeTicketsQuery = Ticket::where('user_id', $user->id)
                     ->where('status', 'active')
                     ->where(fn ($sub) => $sub->whereNull('source_type')->orWhere('source_type', '!=', 'admin_reserve'));
                 if ($draw->starts_at) {
                     $activeTicketsQuery->where('issued_at', '>=', $draw->starts_at);
                 }
                 if ($draw->ends_at) {
                     $activeTicketsQuery->where('issued_at', '<=', $draw->ends_at);
                 }
                 $activeCount = (clone $activeTicketsQuery)->count();
                 $sampleSerials = (clone $activeTicketsQuery)->limit(5)->pluck('serial_number')->all();
                 $user->notify(new LiveDrawAlertNotification($draw, $user, $activeCount, $sampleSerials));
                 $dispatchedCount++;
             }
         });
     ```

### 2.2 Upgraded `LiveDrawAlertNotification` (`backend/app/Notifications/LiveDrawAlertNotification.php`)
- **Constructor**:
  ```php
  public function __construct(
      public Draw $draw,
      public ?User $user = null,
      public int $activeTicketCount = 1,
      public array $sampleSerials = []
  )
  ```
- **Action URL (`DEC-012` Compliance)**:
  - Routes `toMail()` CTA to `rtrim(config('app.frontend_url', config('app.url')), '/') . '/draws'` and `toArray()['action_url']` to `'/draws'` (replacing external `broadcast_url` and legacy `/draws/{id}/live` per `DEC-012`).
- **Email & Payload Metadata**:
  - Includes `active_ticket_count` and `sample_serials` in `toArray()['metadata']` and renders the learner's active ticket count and sample `#KNZ-...` serials in `toMail()`.

### 2.3 Transactional Email Suite Completion & USD Purity (`DEC-012`)

#### A. `AffiliatePayoutStatusNotification` (`backend/app/Notifications/AffiliatePayoutStatusNotification.php`) — NEW
- Implements `ShouldQueue` (`via: ['database', 'mail']`).
- **Constructor**:
  ```php
  public function __construct(
      public AffiliatePayout $payout,
      public string $eventType // 'settled' | 'rejected' | 'manual_zeroed'
  ) {
      $this->id = Uuid::uuid5(
          Uuid::NAMESPACE_OID,
          "affiliate_payout:{$payout->id}:{$eventType}"
      )->toString();
  }
  ```
- **Currency Formatting (`DEC-012`)**:
  - Computes `$amountUsd = '$' . number_format($this->payout->amount_cents / 100, 2);` — **never** outputs `amount_iqd` or `IQD` / `د.ع`.
- **Service Hooks in `AffiliatePayoutService.php` (`DB::afterCommit`)**:
  1. `settlePayout(..., bool $suppressNotification = false)`: After transaction commit (when `!$suppressNotification`), checks `!DB::table('notifications')->where('id', $notifId)->exists()` and notifies `$locked->user` with `new AffiliatePayoutStatusNotification($locked, 'settled')`.
  2. `rejectPayout(...)`: After transaction commit, notifies `$locked->user` with `new AffiliatePayoutStatusNotification($locked, 'rejected')`, including `$reason` and confirming the compensating `reversal_credit` restored `$amountUsd` to their available balance.
  3. `zeroAffiliateBalance(...)`: Calls `$this->settlePayout(..., suppressNotification: true)` for any open payout requests and, after transaction commit, if `$totalZeroedCents > 0` and `$lastPayout !== null`, notifies `$lockedUser` once with `new AffiliatePayoutStatusNotification($lastPayout, 'manual_zeroed')`.

#### B. `AffiliateCommissionEarnedNotification` (`backend/app/Notifications/AffiliateCommissionEarnedNotification.php`) — NEW ("إشعار الفرحة الفوري")
- Implements `ShouldQueue` (`via: ['database', 'mail']`).
- **Constructor**:
  ```php
  public function __construct(
      public AffiliateLedgerEntry $entry,
      public Order $order,
      public int $availableBalanceCents = 0
  ) {
      $this->id = Uuid::uuid5(
          Uuid::NAMESPACE_OID,
          "affiliate_commission_earned:{$entry->id}"
      )->toString();
  }
  ```
- **Currency Formatting (`DEC-012`)**:
  - Formats `$commissionUsd = '$' . number_format($this->entry->amount_cents / 100, 2);` (`$0.80` on a `$2.00` part or `$4.00` on a `$10.00` bundle), `$orderTotalUsd = '$' . number_format($this->order->total_amount_cents / 100, 2);`, and `$availableBalanceUsd = '$' . number_format($this->availableBalanceCents / 100, 2);` strictly in USD (`$`).
- **Service Hook in `AffiliateCommissionService::creditSalesCommission()` (`DB::afterCommit`)**:
  - Inside `AffiliateCommissionService::creditSalesCommission(Order $order)`, right after `AffiliateLedgerEntry::create(...)` mints a new `sales_commission` entry (and never on an idempotent replay when `$existing !== null`), registers a `DB::afterCommit()` callback that computes the referrer's live available balance (`AffiliateLedgerEntry::where('user_id', $entry->user_id)->matureAvailable()->sum('amount_cents')`), checks `!DB::table('notifications')->where('id', $notifId)->exists()`, and dispatches `$referrer->notify(new AffiliateCommissionEarnedNotification($entry, $order, max(0, (int) $availableCents)))`.

#### C. `WinnerKycNotification` Hook in `DrawLifecycleService::updateWinnerMetadata()` & `complete()`
- Preserves the canonical UUIDv5 seed `"winner_kyc:{$winner->id}"` in `WinnerKycNotification::__construct` so `DrawNotificationTest` remains 100% compatible.
- In `DrawLifecycleService::complete()` and `DrawLifecycleService::updateWinnerMetadata()`:
  - Strictly guards `$matchedTicket && $matchedTicket->user && $matchedTicket->source_type !== 'admin_reserve'` (and in `updateWinnerMetadata()`'s `random_real` fallback query, excludes `source_type = 'admin_reserve'` so an internal reserve ticket is never accidentally selected when randomizing real tickets).
  - When `updateWinnerMetadata()` updates an existing `$winner` row and `$before['winning_ticket_serial'] !== $winner->winning_ticket_serial`, deletes any prior notification row with `id = Uuid::uuid5(Uuid::NAMESPACE_OID, "winner_kyc:{$winner->id}")->toString()` so the newly selected winner receives their KYC email, whereas metadata-only edits (`stream_recording_url` / `prize_delivered`) when `winning_ticket_serial` is unchanged preserve the existing notification without re-sending.
  - Registers a `DB::afterCommit()` callback that checks `!DB::table('notifications')->where('id', $notifId)->exists()` and dispatches `$matchedTicket->user->notify(new WinnerKycNotification($winner, $draw))`.

#### D. `OrderConfirmationNotification` USD Label Sanitization (`DEC-012`)
- In `OrderConfirmationNotification::toMail()`, computes `$formattedUsd = '$' . number_format($this->order->total_amount_cents / 100, 2);` and uses `$formattedUsd` whenever `$this->order->display_price_label` is empty or contains `IQD`, `د.ع`, or `دينار`.

### 2.4 Audience Segment Resolver & Subscriber Endpoints (`AdminBroadcastController`)
Extract shared segment query builder `applySegmentScope(Builder $query, string $segment): Builder`:
- `'all_learners'`: `where('status', 'active')`
- `'course_buyers'`: `where('status', 'active')->whereHas('orders', fn ($q) => $q->where('status', 'completed'))`
- `'ticket_holders'`: `where('status', 'active')->whereHas('tickets', fn ($q) => $q->whereNull('source_type')->orWhere('source_type', '!=', 'admin_reserve'))`
- `'active_draw_ticket_holders'`: `where('status', 'active')->whereHas('tickets', fn ($q) => $q->where('status', 'active')->where(fn ($sq) => $sq->whereNull('source_type')->orWhere('source_type', '!=', 'admin_reserve')))`
- `'affiliates'`: `where('status', 'active')->where(fn ($q) => $q->whereHas('referredUsers')->orWhereHas('affiliateLedgerEntries'))`

---

## 3. Security, RBAC & Data Integrity

1. **RBAC & Route Coverage Invariants**:
   - All Admin broadcast and subscriber routes live inside the `api/v1/admin` group (`auth:sanctum`, `admin.principal`, `throttle:admin`, `admin.request_id`, `admin.audit_failures`) and inside `Route::middleware('admin.capability:manage_platform_settings')`.
   - Adding `GET /api/v1/admin/notifications/broadcasts`, `GET /api/v1/admin/notifications/subscribers`, and `GET /api/v1/admin/notifications/subscribers/export` increases total `api/v1/admin` routes from `49` to `52` (updated in `AdminRoutesCapabilityCoverageTest.php`).
2. **CSV Formula Injection Prevention (OWASP CSV Injection)**:
   Every string cell exported by `GET /api/v1/admin/notifications/subscribers/export` is sanitized by `sanitizeCsvCell(?string $val): string`:
   ```php
   if ($val !== null && $val !== '' && in_array($val[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
       return "'" . $val;
   }
   ```
3. **Queue Chunking & Memory Safety**:
   - Broadcast dispatches iterate over `chunkById(250)` so memory usage remains $O(1)$.
   - CSV export uses `Symfony\Component\HttpFoundation\StreamedResponse` (`response()->streamDownload(...)`) with `chunkById(200)` and writes an `AdminAuditLog` record (`notification.subscribers_exported`).

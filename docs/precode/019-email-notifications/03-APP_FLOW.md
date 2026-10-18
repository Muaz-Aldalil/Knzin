# 03 — Application Flow & 5-State UI Matrix (`019-email-notifications`)

## 1. End-to-End User & System Journeys

### Master Interaction Flowchart (`flowchart TD`)
```mermaid
flowchart TD
    A["System / Admin / Domain Trigger"] --> B{"Trigger Type?"}
    B -->|"15m Before Published Draw ends_at"| C["EvaluateDrawAlertsCommand (notifications:evaluate-draw-alerts)"]
    C --> D["Filter active users with tickets.status='active' AND source_type!='admin_reserve'"]
    D --> E["Queue LiveDrawAlertNotification (database + mail -> /draws)"]

    B -->|"Order / Winner / Affiliate Payout"| F["DB::afterCommit Domain Hook"]
    F --> G["Queue OrderConfirmation / TicketIssuance / WinnerKyc / AffiliatePayoutStatus ($ USD Only)"]

    B -->|"Admin /[locale]/admin/broadcasts"| H{"Selected Tab?"}
    H -->|"Tab 1: Compose & History"| I["Select Segment + Channels (in_app / email) -> POST /api/v1/admin/notifications/broadcast"]
    H -->|"Tab 2: Subscribers & CSV"| J["Filter 5 Segments / Search -> GET /api/v1/admin/notifications/subscribers or /export"]
```

### Journey A: Automated Pre-Draw Email Alert Flow (System Scheduler -> Active Ticket Holder)
```mermaid
sequenceDiagram
    autonumber
    participant Scheduler as Laravel Scheduler (Every 5m)
    participant Cmd as EvaluateDrawAlertsCommand
    participant DB as MySQL / MariaDB
    participant Queue as Laravel Queue Worker
    participant Mail as Learner Inbox & In-App Bell

    Scheduler->>Cmd: Run notifications:evaluate-draw-alerts
    Cmd->>DB: SELECT draws WHERE is_published=1 AND status IN ('upcoming','active') AND ends_at BETWEEN now AND now+15m
    alt No draw in 15m window
        DB-->>Cmd: Empty set (Exit 0)
    else Published draw found
        Cmd->>DB: Query active users with tickets.status='active' AND source_type!='admin_reserve' (chunkById 250)
        loop For each eligible learner (not opted out of prize_draw_promotions)
            Cmd->>Queue: Queue LiveDrawAlertNotification (UUIDv5 draw_15m:{draw_id}:{user_id})
        end
        Queue->>Mail: Deliver Email + In-App Notification with ticket count, serials & CTA -> /draws
    end
```

### Journey B: Transactional Email Flows (Order, Tickets, Instant 40% Commission, Winner KYC & Affiliate Payout Updates)
```mermaid
sequenceDiagram
    autonumber
    participant Actor as Learner / Promoter / Admin
    participant Service as Domain Service (Order / AffiliateCommission / DrawLifecycle / AffiliatePayout)
    participant DB as MySQL Transaction + DB::afterCommit
    participant Queue as Notification Queue (database + mail)

    alt Order Fulfilled, Tickets Minted & 40% Referral Commission Credited
        Actor->>Service: OrderService::fulfillOrder() + GenerateTicketsJob + AffiliateCommissionService::creditSalesCommission()
        Service->>DB: Commit Order ($2.00 or $10.00 USD), Tickets (1 or 12) & AffiliateLedgerEntry ($0.80 or $4.00 USD)
        DB->>Queue: OrderConfirmationNotification ($ USD Only) + TicketIssuanceNotification + AffiliateCommissionEarnedNotification (40% Joy Alert)
    else Winner Selected (Draw Complete OR Admin updateWinnerMetadata)
        Actor->>Service: DrawLifecycleService::complete() OR updateWinnerMetadata()
        Service->>DB: Commit DrawWinner (real learner ticket)
        DB->>Queue: WinnerKycNotification (UUIDv5 winner_kyc:{winner_id} -> /account/kyc)
    else Affiliate Payout Updated (Settle / Reject / 1-Click Zero Balance)
        Actor->>Service: AffiliatePayoutService::settlePayout() / rejectPayout() / zeroAffiliateBalance()
        Service->>DB: Commit AffiliatePayout & AffiliateLedgerEntry
        DB->>Queue: AffiliatePayoutStatusNotification (settled | rejected | manual_zeroed in $ USD)
    end
```

### Journey C: Admin Email Subscriber Inspection, CSV Export & Multi-Channel Campaign Dispatch
```mermaid
sequenceDiagram
    autonumber
    participant Admin as Authorized Admin (/[locale]/admin/broadcasts)
    participant API as AdminBroadcastController
    participant DB as MySQL / MariaDB
    participant Queue as Laravel Queue Worker

    Admin->>API: GET /api/v1/admin/notifications/subscribers?segment=active_draw_ticket_holders&search=
    API->>DB: Query active users with active non-reserve tickets + segment KPI counts
    DB-->>Admin: Paginated subscriber rows + segment_counts
    Admin->>API: GET /api/v1/admin/notifications/subscribers/export?segment=active_draw_ticket_holders
    API->>DB: Stream chunkById(200) + write AdminAuditLog (notification.subscribers_exported)
    DB-->>Admin: Download UTF-8 BOM CSV (knzin-subscribers-active_draw_ticket_holders-YYYYMMDD.csv)
    Admin->>API: POST /api/v1/admin/notifications/broadcast (target_segment, channels: ['in_app','email'], title_ar/en, body_ar/en)
    API->>DB: Create AdminBroadcast + chunk recipients (250)
    DB->>Queue: Dispatch AdminBroadcastNotification (via database + mail)
    API-->>Admin: 201 Created (broadcast_id, sent_count, target_segment, channels)
```

---

## 2. Route & Navigation Map

| Route / Endpoint | Actor | Shell / Guard | Purpose |
| :--- | :--- | :--- | :--- |
| `/[locale]/admin/broadcasts` | Admin | Admin Sticky Shell (`AdminGuard` `manage_platform_settings`) | Two-tab workspace: **Tab 1** (Compose Multi-Channel Broadcast & Campaign History) and **Tab 2** (Email Subscribers Directory, 5-Segment Filter & CSV Export). |
| `POST /api/v1/admin/notifications/broadcast` | Admin | `auth:sanctum`, `admin.principal`, `admin.capability:manage_platform_settings` | Dispatches bilingual broadcast via `['in_app']`, `['email']`, or `['in_app', 'email']` to 1 of 5 segments. |
| `GET /api/v1/admin/notifications/broadcasts` | Admin | `auth:sanctum`, `admin.principal`, `admin.capability:manage_platform_settings` | Lists paginated `AdminBroadcast` campaign history (`title_ar`, `title_en`, `target_segment`, `channels`, `sent_count`, `created_at`). |
| `GET /api/v1/admin/notifications/subscribers` | Admin | `auth:sanctum`, `admin.principal`, `admin.capability:manage_platform_settings` | Lists paginated email subscribers filtered by `segment` and `search`, plus `segment_counts` summary. |
| `GET /api/v1/admin/notifications/subscribers/export` | Admin | `auth:sanctum`, `admin.principal`, `admin.capability:manage_platform_settings` | Streams RFC 4180 UTF-8 BOM CSV for the selected `segment` and `search` filter and logs `notification.subscribers_exported`. |
| `/[locale]/draws` | Learner | Public / Learner App Shell | Destination of the Pre-Draw Email CTA button (`DEC-012` In-Platform 3-Track Programmatic Draw Arena). |
| `/[locale]/account/kyc` | Learner | Authenticated Learner Shell | Destination of the Winner KYC Email CTA button. |
| `/[locale]/affiliate` | Promoter | Authenticated Learner Shell | Destination of the Affiliate Payout Status Email CTA button. |

---

## 3. Comprehensive 5-State UI Matrix (`Idle`, `Loading`, `Empty`, `Error`, `Success`)

Every interactive surface in `/[locale]/admin/broadcasts` and learner notification views MUST implement all 5 deterministic UI states (`Idle`, `Loading`, `Empty`, `Error`, `Success`):

| View / Component | 1. Idle State | 2. Loading State | 3. Empty State | 4. Error State | 5. Success / Populated State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tab 1: Multi-Channel Broadcast Composer** (`/[locale]/admin/broadcasts`) | Clean form with default segment `all_learners`, checked channels (`in_app` + `email`), and live recipient preview counter ready for input. | Submit button locks (`disabled`) and renders spinner (`جاري إرسال الحملة...` / `Dispatching campaign...`); segment counter pills show `animate-pulse` while initial metadata loads. | Unfilled inputs display accessible placeholder guidance (`أدخل عنوان الإشعار بالعربية...` / `Enter English title...`). | Inline field-level error message (red border + `role="alert"`) if `title_ar`, `title_en`, `body_ar`, `body_en` are empty, if zero channels are checked, or if API returns `422/500`. | Green confirmation alert banner + `Sonner` toast displaying exact `sent_count`, active channels (`in_app` + `email`), and `broadcast_id`, while resetting form inputs. |
| **Tab 1: Broadcast Campaign History Table** | Table initialized and awaiting first page fetch or filter change. | 3-row table skeleton (`h-12 bg-surface-elevated rounded-lg animate-pulse`). | Centered empty card: `"لا توجد حملات مرسلة بعد"` / `"No broadcast campaigns sent yet"` with a quick action to focus the composer form. | Inline retry banner if `/api/v1/admin/notifications/broadcasts` fails (`"تعذر تحميل سجل الحملات"` / `"Failed to load broadcast history"` + Retry button). | Responsive table showing Campaign Title (`truncate`), Segment label, Delivery Channels (`in_app` / `email`), Sent Count (`tabular-nums`), Admin Email, and Timestamp (`created_at`). |
| **Tab 2: Email Subscribers Directory & Segment KPIs** | Default segment `all_learners` active with search input (`ps-10`) ready for typing. | 5 KPI summary skeletons + 6-row subscriber table skeleton (`animate-pulse`). | Empty state card when a segment or search query matches `0` users: `"لا يوجد مشتركون مطابقون لهذا الفلتر"` / `"No subscribers match this filter"` + `"إعادة ضبط الفلتر"` / `"Reset Filter"` button. | Error alert banner with Retry CTA if `/api/v1/admin/notifications/subscribers` returns `4xx/5xx`. | 5 clickable segment KPI cards (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`) and populated subscriber rows (`email`, `display_name`, `learner_code`, `marketing_subscribed`, `active_tickets_count`, `completed_orders_count`, `total_spent_usd`, `registered_at`). |
| **Tab 2: CSV Export Action Button** | Primary action button ready and displaying exact count to export (`"تصدير CSV (148 مشترك)"` / `"Export CSV (148 subscribers)"`). | Button shows loading spinner (`"جاري تجهيز ملف CSV..."` / `"Preparing CSV..."`) during stream download. | Disabled (`opacity-50 cursor-not-allowed`) when current filtered total is `0` subscribers. | Inline error banner if export stream fails (`"تعذر تصدير ملف CSV"` / `"Failed to export CSV"`). | Browser downloads `knzin-subscribers-{segment}-{date}.csv` with UTF-8 BOM (`\xEF\xBB\xBF`) and displays brief completion feedback. |

# Backend Schema & Data Model: 038-fullstack-performance-optimization

## 1. Storage Architecture & Strategy
- **Database Engine**: MySQL 8.0+ (External Managed Aiven MySQL with TLS/SSL in Render staging/production) and MariaDB 10.11+ / SQLite (local automated test runner compatibility).
- **ORM / Driver**: Laravel 12 Eloquent ORM & Query Builder over `pdo_mysql` with persistent SSL-enabled connections (`PDO::ATTR_PERSISTENT` opt-in via `DB_PERSISTENT=true` + `MYSQL_ATTR_SSL_CA` persisted into `.env` prior to `php artisan config:cache`).
- **Migration Strategy**: **Phase-1 Expand-Only (Zero-Downtime)**. No existing columns, foreign keys, or constraints are dropped or renamed. All new composite indexes check existing index metadata idempotently (`Schema::getIndexes(...)`) before creation so migrations succeed cleanly on fresh databases, partially indexed databases, Aiven MySQL, and SQLite test suites.
- **Chronological Migration Bug Repair**: `2026_04_20_000001_harden_payment_expires_and_indexes.php` carried an April timestamp earlier than `2026_09_29_000004_create_orders_table.php`, causing `Schema::hasTable('orders')` to evaluate to `false` on fresh deployments and silently skipping `idx_orders_status_created`. Our new `2026_11_01_000001` migration guarantees `idx_orders_status_created` exists on every deployment.

---

## 2. Entity Relationship Diagram (ERD — Hot-Path Performance Tables)

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ TICKETS : "holds"
    USERS ||--o{ COURSE_ENTITLEMENTS : "owns"
    USERS ||--o{ LESSON_PROGRESS : "records"
    USERS ||--o{ AFFILIATE_LEDGER_ENTRIES : "earns"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ ANALYTICS_SESSIONS : "initiates"

    COURSES ||--o{ COURSE_PARTS : "contains"
    COURSES ||--o{ ORDER_ITEMS : "sold_in"
    COURSES ||--o{ COURSE_ENTITLEMENTS : "grants"

    ORDERS ||--o{ ORDER_ITEMS : "includes"
    ORDERS ||--o{ TICKETS : "mints"
    ORDERS ||--o{ AFFILIATE_LEDGER_ENTRIES : "credits"

    DRAWS ||--o| PRIZES : "awards"
    DRAWS ||--o| DRAW_WINNERS : "resolves"
    TICKETS ||--o{ DRAW_WINNERS : "wins_via_serial"

    ANALYTICS_SESSIONS ||--o{ ANALYTICS_PAGEVIEWS : "tracks"
    UPLOADED_MEDIA_ASSETS ||--o{ UPLOADED_MEDIA_CHUNKS : "persists_in_batches"

    COURSES {
        uuid id PK
        string slug UK
        boolean is_active
        int sort_order
        int sales_base_count
        bigint bundle_price_cents
        datetime created_at
    }

    COURSE_PARTS {
        uuid id PK
        uuid course_id FK
        int part_number
        boolean is_active
        bigint part_price_cents
    }

    ORDERS {
        uuid id PK
        string order_number UK
        uuid user_id FK
        string status
        string tickets_status
        bigint total_amount_cents
        int promotional_tickets_granted
        datetime created_at
    }

    ORDER_ITEMS {
        bigint id PK
        uuid order_id FK
        uuid course_id FK
        string item_type
        bigint price_cents
    }

    TICKETS {
        uuid id PK
        uuid user_id FK
        uuid order_id FK
        string serial_number UK
        string source_type
        string status
        datetime created_at
    }

    DRAWS {
        uuid id PK
        string tier
        string execution_type
        string status
        boolean is_published
        datetime starts_at
        datetime ends_at
    }

    DRAW_WINNERS {
        uuid id PK
        uuid draw_id FK
        string winning_ticket_serial
        string selection_mode
        datetime drawn_at
    }

    NOTIFICATIONS {
        uuid id PK
        string notifiable_type
        uuid notifiable_id
        string category
        json data
        datetime read_at
        datetime created_at
    }

    AFFILIATE_LEDGER_ENTRIES {
        bigint id PK
        uuid user_id FK
        uuid order_id FK
        string entry_type
        string status
        bigint amount_cents
        datetime matures_at
        datetime created_at
    }

    ANALYTICS_SESSIONS {
        uuid id PK
        uuid user_id FK
        char country_code
        string device_type
        boolean is_bounce
        datetime started_at
        datetime last_activity_at
    }

    ANALYTICS_PAGEVIEWS {
        uuid id PK
        uuid session_id FK
        string path
        int duration_ms
        datetime created_at
    }

    UPLOADED_MEDIA_ASSETS {
        uuid id PK
        string path UK
        string mime_type
        bigint size_bytes
        int chunk_count
    }

    UPLOADED_MEDIA_CHUNKS {
        bigint id PK
        uuid asset_id FK
        int chunk_index
        longtext payload_base64
    }
```

---

## 3. Schema DDL / Migration Definitions (`2026_11_01_000001_add_fullstack_performance_indexes.php`)

```sql
-- 1. Repair skipped orders(status, created_at) & pending ticket lookup index
CREATE INDEX idx_orders_status_created ON orders (status, created_at);
CREATE INDEX idx_orders_user_status_tickets ON orders (user_id, status, tickets_status);

-- 2. Order items aggregation index for AdminAnalyticsController (bundle vs part sales)
CREATE INDEX idx_order_items_order_type_price ON order_items (order_id, item_type, price_cents);

-- 3. Draws rolling-window, imminent 60s/3h alert, and automated lifecycle indexes
CREATE INDEX idx_draws_pub_status_ends ON draws (is_published, status, ends_at);
CREATE INDEX idx_draws_pub_exec_ends ON draws (is_published, execution_type, status, ends_at);

-- 4. Draw winners concluded-feed & audit-table ordering index
CREATE INDEX idx_draw_winners_drawn_at ON draw_winners (drawn_at);
CREATE INDEX idx_draw_winners_draw_drawn ON draw_winners (draw_id, drawn_at);

-- 5. Tickets paid-vs-reserve analytics & user count indexes
CREATE INDEX idx_tickets_status_source_created ON tickets (status, source_type, created_at);
CREATE INDEX idx_tickets_user_status ON tickets (user_id, status);

-- 6. Courses catalog active sorting index & course_parts active pricing lookup
CREATE INDEX idx_courses_active_sort_sales ON courses (is_active, sort_order, sales_base_count, created_at);
CREATE INDEX idx_course_parts_course_active_num ON course_parts (course_id, is_active, part_number);

-- 7. Notifications denormalized indexed category column + chronological composite index
-- Eliminates full-user JSON_EXTRACT(data, '$."category"') scans and filesorts every 20s
ALTER TABLE notifications ADD COLUMN category VARCHAR(40) NULL AFTER notifiable_id;
UPDATE notifications SET category = JSON_UNQUOTE(JSON_EXTRACT(data, '$.category')) WHERE category IS NULL;
CREATE INDEX idx_notifications_user_read_cat_created
    ON notifications (notifiable_type, notifiable_id, read_at, category, created_at);
CREATE INDEX idx_notifications_user_cat_created
    ON notifications (notifiable_type, notifiable_id, category, created_at);

-- 8. Affiliate ledger analytics & single-pass wallet balance index
CREATE INDEX idx_affiliate_ledger_type_status_created
    ON affiliate_ledger_entries (entry_type, status, created_at);
CREATE INDEX idx_affiliate_ledger_user_type_status
    ON affiliate_ledger_entries (user_id, entry_type, status);

-- 9. First-party telemetry time-range & bounce composite indexes
CREATE INDEX idx_analytics_sessions_started_bounce
    ON analytics_sessions (started_at, is_bounce);
CREATE INDEX idx_analytics_pageviews_created_path
    ON analytics_pageviews (created_at, path);
```

> **Note on `notifications.category` Dual-Write & Backward Compatibility**:
> Laravel's `DatabaseChannel` writes `id`, `type`, `notifiable_type`, `notifiable_id`, `data`, `read_at`, `created_at`, `updated_at`. By adding a lightweight `DatabaseNotification` model observer / custom channel override (or MySQL virtual/stored sync on insert + fallback `COALESCE(category, data->category)`), every new notification automatically populates `category` while existing notification rows are backfilled in chunks during migration—guaranteeing 100% compatibility across MySQL 8, MariaDB, and SQLite tests.

---

## 4. Indexing Strategy & Query Consolidation Rules
- **Index Invariant**: Every `WHERE`, `JOIN`, and `ORDER BY` predicate executed on public hot paths (`/catalog/courses`, `/draws/active`, `/draws/concluded`, `/draws/live-belt`, `/activity/recent`, `/notifications/unread-count`, `/user/tickets`) and Admin Analytics (`/admin/analytics`) MUST resolve via an index scan rather than full-table scan or unindexed JSON extraction.
- **Query Consolidation (Anti-Round-Trip Amplification over SSL)**:
  1. **Catalog Index (`CatalogController::index`)**: Fetch `parts_max_part_price_cents` directly via Eloquent `withMax('parts as max_part_price_cents', 'part_price_cents')` inside the primary `courses` query (cutting 2 queries down to 1).
  2. **Notification Unread Count (`NotificationController::unreadCount`)**: Replace 2 separate `COUNT(*)` queries with 1 single grouped/conditional query (`COUNT(*) as total_unread, SUM(CASE WHEN category IN ('admin_sales', 'admin_ops') THEN 1 ELSE 0 END) as admin_unread`).
  3. **Wallet Summary (`TicketController` & `AffiliatePayoutService`)**: Add `?summary=1` mode for `HeaderHUD` (`Ticket::where('user_id', $user->id)->count()` + cached draw timestamps in `<= 2` queries), and consolidate the 5 separate `AffiliateLedgerEntry` `SUM()` calls into 1 conditional aggregate query when full wallet details are requested.
  4. **Admin Analytics (`AdminAnalyticsController::buildAnalyticsPayload`)**: Consolidate the 5 separate `orders` aggregate queries (`sum(total_amount_cents)`, `count()`, `count(distinct user_id)`, `sum(promotional_tickets_granted)`) into 1 `selectRaw` query; consolidate the 4 `order_items` bundle/part queries into 1 `GROUP BY item_type` query; consolidate the 4 `affiliate_ledger_entries` queries into 1 conditional aggregate; and consolidate `analytics_sessions` count + bounce count into 1 `selectRaw` query.
  5. **Batched Media Chunks (`UploadedMediaAsset::persistFromFile`)**: Buffer 8 chunks (`~2MB` raw / `~2.7MB` base64, safely well below MySQL's default 16MB–64MB `max_allowed_packet`) per `DB::table('uploaded_media_chunks')->insert($batch)` call, cutting a 64MB upload from 256 `INSERT` round-trips down to 32 (or 16 at 16 chunks/batch).

---

## 5. Data Integrity & Lifecycle Rules
- **Foreign Key Cascades**: All existing `RESTRICT` rules on financial/order/ticket tables (`orders`, `tickets`, `affiliate_ledger_entries`, `affiliate_payouts`) and `CASCADE` rules on `uploaded_media_chunks` and `analytics_pageviews` remain 100% preserved.
- **ACID Financial Invariants**: Zero changes to order fulfillment locking (`SELECT ... FOR UPDATE`), Stripe idempotency keys, or double-entry integer-cent wallet math.
- **Cache Coherency & Instant Invalidation**: Short-TTL caches (`draws_active` 5s, `draws_concluded` 30s, `live_belt_imminent` 3s, `admin_analytics` 15s) are explicitly invalidated (`Cache::forget(...)`) inside `AdminDrawController`, `AdminDrawWinnerController`, `DrawLifecycleService`, `OrderService::fulfillOrder`, and `AffiliatePayoutService` so administrative actions reflect immediately (`t=0ms` staleness after write).

# 05 — Backend Schema & Data Model (`029-draws-cards-belt-theme-and-db-ticker`)

## 1. Storage Engine & Driver

- **Database Engine**: MySQL 8.0 (`knzin_db`) with **Laravel 11 Eloquent ORM**, transactional locking (`DB::transaction()`, `lockForUpdate()`), and Phase-1 Expand schema migration (`up()` + `down()`).

---

## 2. Mermaid Entity-Relationship Diagram (`erDiagram`)

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "places (user_id)"
    USERS ||--o{ TICKETS : "owns (user_id)"
    ORDERS ||--o{ ORDER_ITEMS : "contains (order_id)"
    COURSES ||--o{ ORDER_ITEMS : "purchased_in (course_id)"
    DRAWS ||--o| PRIZES : "awards (draw_id)"
    DRAWS ||--o| DRAW_WINNERS : "resolves (draw_id)"
    PRIZES ||--o{ DRAW_WINNERS : "linked_to (prize_id)"
    TICKETS ||--o{ DRAW_WINNERS : "matches (ticket_id / winning_ticket_serial)"

    DRAWS {
        uuid id PK
        string tier "hourly | daily | weekly | monthly"
        string execution_type "automated_electronic | live_broadcast"
        string title_ar
        string title_en
        string status "upcoming | active | locked | completed"
        boolean is_published
        datetime starts_at
        datetime ends_at
        int total_eligible_tickets
        string server_seed_hash
    }

    PRIZES {
        uuid id PK
        uuid draw_id FK
        string title_ar
        string title_en
        string description_ar
        string description_en
        string category "cash | merchandise"
        int valuation_usd_cents
        string display_iqd_label
        string image_url
    }

    DRAW_WINNERS {
        uuid id PK
        uuid draw_id FK
        uuid prize_id FK
        uuid ticket_id FK
        uuid user_id FK
        string winning_ticket_serial
        string selection_mode "targeted | random_real"
        string winner_masked_name
        string winner_governorate
        boolean prize_delivered
        string stream_recording_url
        smallint belt_spin_seconds "UNSIGNED DEFAULT 12 (3..120)"
        datetime drawn_at
    }

    ORDERS {
        uuid id PK
        uuid user_id FK
        string order_number UK
        int total_amount_cents
        int promotional_tickets_granted
        string status "pending | completed | failed"
        datetime created_at
        datetime updated_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid course_id FK
        string item_type "bundle | part"
        int promotional_tickets_granted
    }

    COURSES {
        uuid id PK
        string title_ar
        string title_en
        int bundle_price_cents
        int bundle_promotional_tickets
        boolean is_active
    }
```

---

## 3. DDL / Migration Specification

### 3.1 Phase-1 Expand Migration: `2026_10_19_000001_add_belt_spin_seconds_to_draw_winners_table.php`
```sql
ALTER TABLE `draw_winners`
ADD COLUMN `belt_spin_seconds` SMALLINT UNSIGNED NOT NULL DEFAULT 12
AFTER `stream_recording_url`;
```
- **Nullable / Default**: Defaults to `12` seconds so all pre-existing `draw_winners` rows remain valid with zero backfill downtime.
- **Validation Constraint**: [`UpdateWinnerMetadataRequest.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Requests/Admin/UpdateWinnerMetadataRequest.php) enforces `integer|min:3|max:120`.

---

## 4. Indexing Strategy

- `draw_winners.draw_id` (`FOREIGN KEY` index for `1:1` lookup on `Draw::with('winner')` and `DrawWinner::where('draw_id', $draw->id)`).
- `draw_winners.drawn_at` (used by `DrawWinner::orderByDesc('drawn_at')->limit(5)` in [`ActivityController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/ActivityController.php) and [`DrawController::concluded()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/DrawController.php)).
- `orders(status, created_at)` (used by `Order::where('status', 'completed')->orderByDesc('created_at')->limit(10)` in [`ActivityController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/ActivityController.php)).
- `draws(is_published, status, ends_at)` (used by `Draw::published()->whereIn('status', ['upcoming', 'active', 'locked'])->where('ends_at', '>', now())->orderBy('ends_at')`).

---

## 5. Data Integrity, Lifecycle & Cache Invalidation Rules

1. **Read-Only `GET /api/v1/admin/draws/{id}/belt-pool`**:
   - [`DrawLifecycleService::buildBeltPool()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php#L527-L629) queries `DrawWinner` and `Ticket` without inserting or updating any database rows.
2. **Schedule Edit Boundary ([`DrawLifecycleService::update()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php#L72-L135))**:
   - Updating `starts_at` or `ends_at` is permitted when `draws.status IN ('upcoming', 'active', 'locked')` (unless a canonical winner exists on a non-active draw where `status NOT IN ('active', 'locked')`, preserving `Invariant D4` in [`AdminDrawEditingBoundariesTest.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/tests/Feature/Admin/AdminDrawEditingBoundariesTest.php#L94-L98)).
3. **Cache Invalidation (`knzin_activity_feed`)**:
   - `Cache::forget('knzin_activity_feed')` is triggered automatically on:
     - [`OrderService::fulfillOrder()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/OrderService.php) (when an order becomes `completed`)
     - [`DrawLifecycleService::update()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php)
     - [`DrawLifecycleService::updateWinnerMetadata()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php)
     - [`DrawLifecycleService::executeLiveDraw()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php)

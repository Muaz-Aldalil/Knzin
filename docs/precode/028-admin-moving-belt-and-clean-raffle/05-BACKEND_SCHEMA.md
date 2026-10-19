# 05 — Backend Schema & Data Model (`028-admin-moving-belt-and-clean-raffle`)

## 1. Storage Engine & Driver

- **Database Engine**: MySQL 8.0 (`knzin_db` in development/production) accessed via **Laravel 11 Eloquent ORM** with `DB::transaction()` and pessimistic row locking (`lockForUpdate()`).
- **Schema Evolution Strategy**: Reuses the authoritative `draws`, `draw_winners`, `prizes`, `tickets`, and `users` tables without requiring destructive DDL migrations.

---

## 2. Mermaid Entity-Relationship Diagram (`erDiagram`)

```mermaid
erDiagram
    USERS ||--o{ TICKETS : "owns (user_id)"
    DRAWS ||--o| PRIZES : "awards (draw_id)"
    DRAWS ||--o| DRAW_WINNERS : "resolves (draw_id)"
    PRIZES ||--o{ DRAW_WINNERS : "linked_to (prize_id)"
    TICKETS ||--o{ DRAW_WINNERS : "matches (serial_number = winning_ticket_serial)"

    DRAWS {
        uuid id PK
        string tier "daily | weekly | monthly | hourly"
        string execution_type "scheduled | live_broadcast"
        string title_ar
        string title_en
        string status "upcoming | active | locked | completed"
        boolean is_published
        datetime starts_at
        datetime ends_at
        int total_eligible_tickets
        string server_seed_hash
    }

    DRAW_WINNERS {
        uuid id PK
        uuid draw_id FK
        uuid prize_id FK
        string winning_ticket_serial "Indexed (idx_draw_winners_serial)"
        string selection_mode "targeted | random_real"
        string winner_masked_name
        string winner_governorate
        boolean prize_delivered
        datetime drawn_at
    }

    TICKETS {
        uuid id PK
        uuid user_id FK "Nullable for admin_reserve"
        uuid order_id FK "Nullable for admin_reserve"
        string serial_number UK "#KNZ-..."
        string source_type "course_bundle | course_part | admin_reserve"
        string status "active | voided"
    }

    PRIZES {
        uuid id PK
        uuid draw_id FK
        string title_ar
        string title_en
        int valuation_usd_cents "Accessor: valuation_usd"
    }
```

---

## 3. Table Definitions & Authoritative Columns Used

### 3.1 `tickets` Table (Source of Unique Moving-Belt Serials)
- `id` (`CHAR(36) PRIMARY KEY`)
- `user_id` (`CHAR(36) NULL FOREIGN KEY -> users.id`)
- `serial_number` (`VARCHAR(64) NOT NULL UNIQUE`) — e.g. `#KNZ-2026-4819`, `#KNZ-ADM-0042`
- `source_type` (`VARCHAR(32) NOT NULL`) — `'course_bundle'`, `'course_part'`, or `'admin_reserve'`
- `status` (`VARCHAR(32) NOT NULL DEFAULT 'active'`)

### 3.2 `draws`, `prizes` & `draw_winners` Tables (Source of Pre-Configured Winner & Last 10 Winners)
- `draws.id` (`CHAR(36) PRIMARY KEY`)
- `draws.tier` (`VARCHAR(32) NOT NULL`) — `'daily'`, `'weekly'`, `'monthly'`
- `draws.status` (`VARCHAR(32) NOT NULL`) — `'upcoming'`, `'active'`, `'locked'`, `'completed'`
- `prizes.valuation_usd_cents` (`INT UNSIGNED NOT NULL`) — exposed via `Prize::getValuationUsdAttribute()` (`valuation_usd_cents / 100`)
- `draw_winners.draw_id` (`CHAR(36) NOT NULL FOREIGN KEY -> draws.id`)
- `draw_winners.winning_ticket_serial` (`VARCHAR(64) NOT NULL INDEX idx_draw_winners_serial`)
- `draw_winners.selection_mode` (`VARCHAR(32) NOT NULL DEFAULT 'targeted'`) — `'targeted'` or `'random_real'`
- `draw_winners.winner_masked_name` (`VARCHAR(120) NOT NULL`)
- `draw_winners.winner_governorate` (`VARCHAR(120) NULL DEFAULT ''`) — exposed as both `governorate` and 2-letter ISO `country_code` in `DrawWinnerResource`
- `draw_winners.drawn_at` (`TIMESTAMP NOT NULL`)

---

## 4. Indexing Strategy & Query Optimization

1. **Unique Belt Pool Query (`DrawLifecycleService::buildBeltPool`)**:
   - Queries `Ticket::where('status', 'active')->where('serial_number', '!=', $winningSerial)->inRandomOrder()->limit(90)->pluck('serial_number')` using the unique index on `tickets.serial_number`, supplemented deterministically if total DB rows `< 84`, ensuring **100% unique serial numbers** (`84` cards total) with `winning_ticket_serial` placed exclusively at `LANDING_INDEX = 64`.
2. **Last 10 Winners Query (`DrawController::concluded`)**:
   - Queries `Draw::with(['prize', 'winner.ticket.user'])->published()->concluded()->whereHas('winner')` ordered by latest draw execution timestamp (`orderByDesc(DrawWinner::select('drawn_at')->whereColumn('draw_winners.draw_id', 'draws.id')->limit(1))` and `orderBy('ends_at', 'desc')`) with `limit(10)` so newly executed live draws immediately appear at **`#1` in the `Last 10 Cash Draw Winners` table**.

---

## 5. Data Integrity & Lifecycle Rules

1. **Idempotent Live Draw Execution & Active Tier Continuity (`POST /api/v1/admin/draws/{drawId}/execute-live`)**:
   - Wrapped in `DB::transaction()` with `Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail()`.
   - Resolves the draw's configured `DrawWinner` (from `/admin/draws/[id]` `targeted` or `random_real`, or auto-selects via `updateWinnerMetadata` if not yet configured) and stamps `drawn_at = now()`.
   - **Non-Destructive Active Tier Preservation**:
     - Because `Draw::scopeRollingWindow()` requires `status != 'completed'` (`PublicDrawVisibilityTest`), if `$draw` is currently an active future-ending tier draw (`status === 'active'` and `ends_at > now()`), `executeLiveDraw()` keeps `$draw` in `status = 'active'` (so the `$6,000` Daily, `$30,000` Weekly, and `$100,000` Monthly cards remain live on `/api/v1/draws/active`, `/ar/raffle`, and `HeroGrandPrizeCountdown`) while atomically upserting a completed historical `Draw` + `Prize` + `DrawWinner` broadcast record (`status = 'completed'`, `is_published = true`, `ends_at = now()`, `drawn_at = now()`) for that tier cycle.
     - If the Admin clicks `Spin Again` (`إعادة السحب`) to re-record a broadcast take, `executeLiveDraw()` updates that same completed broadcast snapshot idempotently (`drawn_at = now()`) rather than inserting duplicate rows into the `Last 10 Cash Draw Winners` table.

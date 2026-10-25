# 05 — Backend Schema & Data Model (`05-BACKEND_SCHEMA.md`): Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

## 1. Storage Engine & Driver

- **Database Engine**: MySQL 8.0+ in production/development (SQLite in-memory/file supported for automated PHPUnit/Pest feature tests) via Laravel 12 Eloquent ORM.
- **Data Sources**:
  1. **Authoritative Financial & Commercial Tables (Existing)**: `users`, `orders`, `order_items`, `courses`, `course_parts`, `tickets`, `draws`, `prizes`, `draw_winners`, `referral_attributions`, `affiliate_ledger_entries`, `affiliate_payouts`.
  2. **First-Party Web Traffic Telemetry Tables (New Expand-Only Migration)**: `analytics_sessions` and `analytics_pageviews` created via `backend/database/migrations/2026_10_24_000001_create_analytics_tables.php`.

---

## 2. Mermaid Entity-Relationship Diagram (`erDiagram`)

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ TICKETS : "holds"
    USERS ||--o{ AFFILIATE_LEDGER_ENTRIES : "earns_40_percent"
    ORDERS ||--|{ ORDER_ITEMS : "contains_bundle_or_part"
    ORDERS ||--o{ TICKETS : "mints_promotional_tickets"
    COURSES ||--o{ ORDER_ITEMS : "purchased_in"
    DRAWS ||--o{ DRAW_WINNERS : "records_winner"
    PRIZES ||--o{ DRAW_WINNERS : "valued_in_usd_cents"
    ANALYTICS_SESSIONS ||--|{ ANALYTICS_PAGEVIEWS : "tracks_anonymous_views"

    ANALYTICS_SESSIONS {
        char_36 id PK
        varchar_64 session_hash UK
        varchar_64 visitor_hash
        varchar_8 country_code
        varchar_64 region_name
        varchar_24 device_type
        varchar_32 browser
        varchar_32 os
        int page_count
        int duration_seconds
        boolean is_bounce
        timestamp started_at
        timestamp last_seen_at
        timestamp created_at
        timestamp updated_at
    }

    ANALYTICS_PAGEVIEWS {
        char_36 id PK
        char_36 session_id FK
        varchar_255 page_path
        varchar_16 locale
        varchar_32 target_type
        varchar_128 target_slug
        varchar_128 referrer_domain
        int duration_seconds
        timestamp visited_at
        timestamp created_at
        timestamp updated_at
    }
```

---

## 3. DDL / Table Definitions (`2026_10_24_000001_create_analytics_tables.php`)

### 3.1 Table: `analytics_sessions`
| Column | Type | Nullable | Default | Constraints & Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `uuid` (`char(36)`) | `NO` | — | Primary Key (`PK`) |
| `session_hash` | `string(64)` | `NO` | — | Unique index (`UK`) — SHA-256 hash of client session token + daily salt |
| `visitor_hash` | `string(64)` | `NO` | — | Indexed — Daily-salted SHA-256 hash of `IP + UserAgent + APP_KEY + Date` (zero raw IP stored) |
| `country_code` | `string(8)` | `NO` | `'IQ'` | Indexed — ISO country code (`IQ`, `SD`, `SA`, `AE`, `EG`, `JO`, `US`, `OTHER`) |
| `region_name` | `string(64)` | `YES` | `NULL` | Regional hub name (e.g., `Baghdad`, `Khartoum`, `Riyadh`, `Dubai`, `Cairo`) |
| `device_type` | `string(24)` | `NO` | `'mobile'` | `'mobile'`, `'desktop'`, or `'tablet'` |
| `browser` | `string(32)` | `NO` | `'Chrome'` | `'Chrome'`, `'Safari'`, `'Firefox'`, `'Edge'`, `'Other'` |
| `os` | `string(32)` | `NO` | `'Android'` | `'Android'`, `'iOS'`, `'Windows'`, `'macOS'`, `'Linux'`, `'Other'` |
| `page_count` | `unsignedInteger` | `NO` | `1` | Total pageviews in session |
| `duration_seconds` | `unsignedInteger` | `NO` | `0` | Cumulative session duration in seconds |
| `is_bounce` | `boolean` | `NO` | `true` | `true` when `page_count === 1` and `duration_seconds < 10`, flips to `false` on 2nd pageview |
| `started_at` | `timestamp` | `NO` | — | Session start timestamp (indexed) |
| `last_seen_at` | `timestamp` | `NO` | — | Last heartbeat/pageview timestamp (indexed for 5-minute Live Visitors query) |
| `created_at` / `updated_at` | `timestamps` | `YES` | `NULL` | Standard Eloquent audit timestamps |

### 3.2 Table: `analytics_pageviews`
| Column | Type | Nullable | Default | Constraints & Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `uuid` (`char(36)`) | `NO` | — | Primary Key (`PK`) |
| `session_id` | `uuid` (`char(36)`) | `NO` | — | Foreign Key (`FK`) $\rightarrow$ `analytics_sessions.id` `ON DELETE CASCADE` |
| `page_path` | `string(255)` | `NO` | `'/'` | Normalized route path (e.g., `/ar/courses/english-mastery`, `/ar/draws`) |
| `locale` | `string(16)` | `NO` | `'ar'` | Active locale (`'ar'` or `'en'`) |
| `target_type` | `string(32)` | `YES` | `NULL` | Domain category (`'home'`, `'course'`, `'draws'`, `'checkout'`, `'affiliate'`, `'other'`) |
| `target_slug` | `string(128)` | `YES` | `NULL` | Course slug or draw tier when viewing a specific course or draw track |
| `referrer_domain` | `string(128)` | `YES` | `NULL` | Sanitized external referrer host (`direct`, `google.com`, `t.me`, etc.) |
| `duration_seconds` | `unsignedInteger` | `NO` | `0` | Time spent on page in seconds |
| `visited_at` | `timestamp` | `NO` | — | Indexed timestamp of pageview |
| `created_at` / `updated_at` | `timestamps` | `YES` | `NULL` | Standard Eloquent audit timestamps |

---

## 4. Indexing Strategy

1. `analytics_sessions`:
   - `UNIQUE (session_hash)` for atomic upsert on repeat pageviews within the same session.
   - `INDEX idx_analytics_sessions_started_at (started_at)` for fast period range filtering (`24h`, `7d`, `15d`, `30d`, `month`).
   - `INDEX idx_analytics_sessions_last_seen_at (last_seen_at)` for sub-10ms **Active Live Visitors** (`last_seen_at >= now()->subMinutes(5)`) lookup.
   - `INDEX idx_analytics_sessions_visitor_hash (visitor_hash)` for `DISTINCT visitor_hash` unique visitor counts.
   - `INDEX idx_analytics_sessions_country (country_code)` for geographic distribution grouping.
2. `analytics_pageviews`:
   - `FOREIGN KEY (session_id) REFERENCES analytics_sessions(id) ON DELETE CASCADE`.
   - `INDEX idx_analytics_pageviews_visited_at (visited_at)` for time-series pageview aggregation.
   - `INDEX idx_analytics_pageviews_target (target_type, target_slug)` for course and draw track pageview engagement ranking.

---

## 5. Data Integrity & Lifecycle Rules

- **Expand-Only Zero-Downtime Migration**: Adding `analytics_sessions` and `analytics_pageviews` does not alter or lock any existing financial or user table.
- **Cascade Policy**: Deleting an `analytics_sessions` record cascades (`ON DELETE CASCADE`) to its child `analytics_pageviews`.
- **Zero PII Guarantee**: Neither `analytics_sessions` nor `analytics_pageviews` stores `user_id`, email, full name, or raw IP address.

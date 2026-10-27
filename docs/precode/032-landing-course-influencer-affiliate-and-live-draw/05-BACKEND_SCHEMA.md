# 05 — Backend Schema & Data Model (`05-BACKEND_SCHEMA.md`): Main Page Reordering, Simplified Course & Part Player, Influencer Permissions, Permanent Affiliate Attribution & Live Draw Belt (`032-landing-course-influencer-affiliate-and-live-draw`)

## 1. Storage Engine & Driver

- **Database Engine**: MySQL 8.0+ / MariaDB 10.11 in production (SQLite in-memory/file for automated feature tests) via Laravel 12 Eloquent ORM.
- **Schema Evolution Strategy (`Reuse -> Extend`)**:
  1. **Reused Existing Columns**:
     - `courses.sort_order` (`unsignedInteger`, default `0`) and `courses.bundle_price_cents` (`unsignedBigInteger`) are already present in `courses` (`2026_10_01_000002_create_courses_table.php`) and reused for Admin Course Sorting and Free Course Top Pinning.
     - `orders.affiliate_referrer_id` and `orders.commission_rate_bps` are already present in `orders` (`2026_10_01_000004_create_orders_table.php`).
     - `affiliate_ledger_entries` (`2026_10_02_000005_create_affiliate_ledger_entries_table.php`) already stores immutable `amount_cents`.
  2. **Targeted New Migrations (2 Migrations)**:
     - **Migration 1 (`2026_10_27_000001_drop_duration_minutes_from_course_parts_table.php`)**: Drops `duration_minutes` from `course_parts` per the Owner's explicit requirement: *"let's remove the timer completely from the frontend, backend, and database, and leave the part number and the ticket."*
     - **Migration 2 (`2026_10_27_000002_add_influencer_and_permanent_referral_lock_to_users_table.php`)**: Adds `is_influencer` (`boolean`, default `false`), `referred_by_user_id` (`uuid`, nullable FK $\rightarrow$ `users.id`), `locked_commission_rate_bps` (`unsignedSmallInteger`, nullable), and `custom_commission_rate_bps` (`unsignedSmallInteger`, nullable) to `users` to guarantee Influencer course exploration and permanent multi-year commission rate locking.

---

## 2. Mermaid Entity-Relationship Diagram (`erDiagram`)

```mermaid
erDiagram
    USERS ||--o{ USERS : "refers_permanently (referred_by_user_id)"
    USERS ||--o{ ORDERS : "places_order (user_id)"
    USERS ||--o{ ORDERS : "earns_commission (affiliate_referrer_id)"
    USERS ||--o{ AFFILIATE_LEDGER_ENTRIES : "receives_immutable_commission"
    USERS ||--o{ USER_ADMIN_CAPABILITIES : "holds_capability"
    COURSES ||--|{ COURSE_PARTS : "contains_ordered_parts"
    COURSES ||--o{ ORDERS : "purchased_as_bundle_or_part"

    USERS {
        char_36 id PK
        varchar_32 learner_code UK
        varchar_120 display_name
        varchar_255 email UK
        varchar_24 role
        boolean is_influencer
        char_36 referred_by_user_id FK
        smallint_unsigned locked_commission_rate_bps
        smallint_unsigned custom_commission_rate_bps
        timestamp created_at
        timestamp updated_at
    }

    COURSES {
        char_36 id PK
        varchar_120 slug UK
        varchar_255 title_ar
        varchar_255 title_en
        bigint_unsigned bundle_price_cents
        int_unsigned sort_order
        boolean is_published
        timestamp created_at
        timestamp updated_at
    }

    COURSE_PARTS {
        char_36 id PK
        char_36 course_id FK
        smallint_unsigned part_number
        varchar_255 title_ar
        varchar_255 title_en
        text syllabus_ar
        text syllabus_en
        bigint_unsigned price_cents
        boolean is_free_preview
        varchar_512 video_url
        varchar_512 audio_file_path
        varchar_512 pdf_file_path
        timestamp created_at
        timestamp updated_at
    }

    ORDERS {
        char_36 id PK
        varchar_32 order_number UK
        char_36 user_id FK
        char_36 course_id FK
        char_36 affiliate_referrer_id FK
        smallint_unsigned commission_rate_bps
        bigint_unsigned total_cents
        varchar_24 status
        timestamp paid_at
    }

    AFFILIATE_LEDGER_ENTRIES {
        bigint id PK
        char_36 user_id FK
        char_36 order_id FK
        varchar_32 entry_type
        bigint amount_cents
        varchar_24 status
        varchar_128 idempotency_key UK
        timestamp created_at
    }
```

---

## 3. DDL / Table Definitions & Modifications

### 3.1 `course_parts` — Drop `duration_minutes` (`2026_10_27_000001_drop_duration_minutes_from_course_parts_table.php`)
| Action | Column | Previous Type | Rationale |
| :--- | :--- | :--- | :--- |
| `DROP COLUMN` | `duration_minutes` | `unsignedSmallInteger` | Explicitly requested by Owner to remove the part timer (`45 دقيقة`) from Frontend, Backend, and Database, leaving only `part_number` and the ticket badge. |

### 3.2 `users` — Add Influencer & Permanent Commission Lock Columns (`2026_10_27_000002_add_influencer_and_permanent_referral_lock_to_users_table.php`)
| Column | Type | Nullable | Default | Constraints & Description |
| :--- | :--- | :--- | :--- | :--- |
| `is_influencer` | `boolean` | `NO` | `false` | Grants Influencer permission to explore/open all courses and parts without purchasing (no raffle tickets minted). |
| `referred_by_user_id` | `uuid` (`char(36)`) | `YES` | `NULL` | Foreign Key (`FK`) $\rightarrow$ `users.id` `ON DELETE SET NULL`. Permanently binds a referred follower to their referrer across years and devices. |
| `locked_commission_rate_bps` | `unsignedSmallInteger` | `YES` | `NULL` | Basis points (e.g., `4000` = `40.00%`) locked at the moment the follower was attributed, guaranteeing that future global rate changes never reduce the promised commission for that follower. |
| `custom_commission_rate_bps` | `unsignedSmallInteger` | `YES` | `NULL` | Optional referrer-level locked commission rate in basis points (defaults to `4000` when granted Influencer status). |

### 3.3 `courses` — Existing Sorting & Free Course Columns (`2026_10_01_000002_create_courses_table.php`)
- `bundle_price_cents` (`unsignedBigInteger`): When `0`, the course is free and automatically pinned first via `ORDER BY CASE WHEN bundle_price_cents = 0 THEN 0 ELSE 1 END ASC, sort_order ASC, created_at ASC`.
- `sort_order` (`unsignedInteger`, default `0`): Mutated by `AdminCourseService::reorderCourse()` (`up`, `down`, `top`, `bottom`).

---

## 4. Indexing Strategy

1. `users`:
   - `INDEX idx_users_is_influencer (is_influencer)` for fast admin filtering.
   - `INDEX idx_users_referred_by (referred_by_user_id)` for fast multi-year referral attribution lookup.
2. `courses`:
   - Existing `INDEX (is_published, sort_order)` supports sub-5ms ordered catalog queries.

---

## 5. Data Integrity & Lifecycle Rules

- **Immutable Past Commissions**: `AffiliateLedgerEntry` blocks `updating` and `deleting` of `amount_cents`, `user_id`, `order_id`, and `entry_type` via `ImmutableLedgerException`.
- **Permanent Multi-Year Attribution Resolution Chain**:
  When a buyer creates an order in `OrderService::createOrder()`:
  1. Checks explicit request/cookie/header referral code (`?ref=` / `knzin_ref` / `X-Referral-Code`) via `AffiliateAttributionService::resolveReferrer()`.
  2. If no cookie is present (e.g., buyer switched browsers 2 years after signing up via an influencer's link), falls back to `$buyer->referred_by_user_id`!
  3. Resolves the commission rate in basis points using:
     `$lockedRateBps = $buyer->locked_commission_rate_bps ?? $referrer->custom_commission_rate_bps ?? $currentGlobalRateBps;`
     ensuring the influencer's commission rate stays exactly as promised even if the global setting changes later.

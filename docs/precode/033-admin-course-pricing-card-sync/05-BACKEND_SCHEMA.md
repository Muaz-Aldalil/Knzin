# 05 — Backend Schema & Data Model (`05-BACKEND_SCHEMA.md`): Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

## 1. Storage Engine & Driver

- **Database Engine**: MySQL 8.0+ / MariaDB 10.11 in production (SQLite in-memory/file for automated PHPUnit feature tests) via Laravel 12 Eloquent ORM.
- **Authoritative Pricing Invariant**:
  - `courses.bundle_price_cents` (`unsignedBigInteger`) is the single authoritative price input for a course.
  - `courses.compare_at_price_cents` (`unsignedInteger`, default `0`) stores the optional struck-through original bundle price (`0` when unset).
  - `course_parts.part_price_cents` (`unsignedBigInteger`) is a derived column satisfying:
    $$\sum_{i=1}^{N} \text{part\_price\_cents}_i = \text{bundle\_price\_cents}$$
    where $\text{part\_price\_cents}_i = \lfloor \text{bundle\_price\_cents} / N \rfloor + (\mathbb{I}[i \le (\text{bundle\_price\_cents} \bmod N)])$.

---

## 2. Mermaid Entity-Relationship Diagram (`erDiagram`)

```mermaid
erDiagram
    COURSES ||--|{ COURSE_PARTS : "redistributes_bundle_price_across"
    COURSES ||--o{ ORDERS : "authoritative_bundle_price"
    COURSE_PARTS ||--o{ ORDERS : "derived_part_price"
    USERS ||--o{ ADMIN_AUDIT_LOGS : "records_pricing_redistribution"

    COURSES {
        char_36 id PK
        varchar_120 slug UK
        varchar_255 title_ar
        varchar_255 title_en
        bigint_unsigned bundle_price_cents
        int_unsigned compare_at_price_cents
        int_unsigned bundle_promotional_tickets
        varchar_64 display_price_label
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    COURSE_PARTS {
        char_36 id PK
        char_36 course_id FK
        smallint_unsigned part_number
        varchar_255 title_ar
        varchar_255 title_en
        bigint_unsigned part_price_cents
        int_unsigned part_promotional_tickets
        varchar_64 display_price_label
        boolean is_free
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    ORDERS {
        char_36 id PK
        char_36 user_id FK
        char_36 course_id FK
        char_36 course_part_id FK
        varchar_16 purchase_type
        bigint_unsigned total_amount_cents
        varchar_24 status
        timestamp created_at
    }

    ADMIN_AUDIT_LOGS {
        char_36 id PK
        char_36 actor_user_id FK
        varchar_64 action
        varchar_64 target_type
        varchar_64 target_id
        json before_state
        json after_state
        varchar_32 outcome
        timestamp created_at
    }
```

---

## 3. DDL / Table Definitions & Invariants

### 3.1 `courses` Table
| Column | Type | Nullable | Default | Constraint / Rule |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `char(36)` (UUID) | `NO` | — | Primary Key (`PK`) |
| `slug` | `varchar(120)` | `NO` | — | Unique Key (`UK`) |
| `bundle_price_cents` | `unsignedBigInteger` | `NO` | `1000` | `CHECK (bundle_price_cents >= 0)` — Authoritative bundle price in USD cents |
| `compare_at_price_cents` | `unsignedInteger` | `NO` | `0` | Optional struck-through comparison price (`0` = hidden; when `> 0`, must be `> bundle_price_cents`) |
| `bundle_promotional_tickets` | `unsignedInteger` | `NO` | `12` | Included promotional draw tickets for full bundle |
| `display_price_label` | `varchar(64)` | `NO` | `'$10.00'` | Formatted USD label (`$13.00`) |

### 3.2 `course_parts` Table
| Column | Type | Nullable | Default | Constraint / Rule |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `char(36)` (UUID) | `NO` | — | Primary Key (`PK`) |
| `course_id` | `char(36)` (UUID) | `NO` | — | Foreign Key (`FK`) $\rightarrow$ `courses.id` `ON DELETE CASCADE` |
| `part_number` | `unsignedSmallInteger` | `NO` | `1` | `UNIQUE (course_id, part_number)` |
| `part_price_cents` | `unsignedBigInteger` | `NO` | `0` | `CHECK (part_price_cents >= 0)` — Derived automatically via `redistributeCoursePricing()` |
| `part_promotional_tickets` | `unsignedInteger` | `NO` | `1` | Included promotional draw tickets for standalone part |
| `display_price_label` | `varchar(64)` | `NO` | `'$0.00'` | Formatted USD label (`$2.17`) |

---

## 4. Indexing Strategy

- `courses`:
  - `UNIQUE idx_courses_slug (slug)`
  - `INDEX idx_courses_active_sort (is_active, sort_order)`
- `course_parts`:
  - `UNIQUE idx_course_parts_course_number (course_id, part_number)`
  - `INDEX idx_course_parts_course_active (course_id, is_active)`

---

## 5. Data Integrity & Lifecycle Rules

1. **Migration `2026_10_29_000001_redistribute_course_part_pricing.php`**:
   - Resets legacy seeded `compare_at_price_cents = 1200` (where `bundle_price_cents = 1000`) to `0` and redistributes `part_price_cents` across all existing courses.
2. **Seeder Alignment (`CourseCatalogSeeder.php`)**:
   - Sets `$cData['compare_at_price_cents'] = 0` by default and computes each seeded part's `part_price_cents` using `intdiv($bundleCents, $partCount) + ($idx < ($bundleCents % $partCount) ? 1 : 0)` so running `php artisan db:seed` preserves the exact redistribution invariant.
3. **Audit Logging (`admin_audit_logs`)**:
   - Every redistribution triggered by an admin mutation records `action = 'course_pricing_redistributed'` with `before_state` and `after_state` maps of `{ part_id: part_price_cents }`.

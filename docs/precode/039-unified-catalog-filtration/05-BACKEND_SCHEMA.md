# 05 — Backend Schema & Data Model (`05-BACKEND_SCHEMA.md`): Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

## 1. Storage Engine & Driver

- **Database Engine**: MySQL 8.0+ / MariaDB 10.11 in production (`utf8mb4_unicode_ci`, InnoDB ACID transactions; SQLite in automated PHPUnit tests) via Laravel Eloquent ORM.
- **Zero-Migration Brownfield Advantage**:
  - Inspection of `backend/database/migrations/` confirms that all required columns and foreign-key indexes **already exist** in production (`courses`, `course_parts`, `orders`, `order_items`).
  - **Zero destructive or locking schema migrations** are required for Feature `039-unified-catalog-filtration`.
- **Authoritative Purchase Count Formula**:
  $$\text{purchase\_count}(c) = \text{courses.sales\_base\_count}(c) + \left|\left\{\, oi \in \text{order\_items} \;\middle|\; oi.\text{course\_id} = c.\text{id} \;\land\; oi.\text{order}.\text{status} = \text{'completed'} \,\right\}\right|$$

---

## 2. Mermaid Entity-Relationship Diagram (`erDiagram`)

```mermaid
erDiagram
    COURSES ||--|{ COURSE_PARTS : "has_modular_parts"
    COURSES ||--o{ ORDER_ITEMS : "counted_when_order_completed"
    ORDERS ||--|{ ORDER_ITEMS : "contains_purchased_items"
    USERS ||--o{ ORDERS : "places_completed_orders"

    COURSES {
        char_36 id PK
        varchar_100 slug UK
        varchar_255 title_ar
        varchar_255 title_en
        varchar_120 category_ar
        varchar_120 category_en
        json categories
        bigint bundle_price_cents
        int compare_at_price_cents
        int bundle_promotional_tickets
        int sort_order
        int sales_base_count
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    COURSE_PARTS {
        char_36 id PK
        char_36 course_id FK
        smallint_unsigned part_number
        bigint part_price_cents
        boolean is_active
        timestamp created_at
    }

    ORDERS {
        char_36 id PK
        varchar_40 order_number UK
        char_36 user_id FK
        bigint total_amount_cents
        varchar_24 status
        timestamp created_at
        timestamp updated_at
    }

    ORDER_ITEMS {
        bigint_unsigned id PK
        char_36 order_id FK
        char_36 course_id FK
        char_36 course_part_id FK
        enum item_type
        bigint price_cents
        int promotional_tickets_granted
        timestamp created_at
    }
```

---

## 3. DDL / Table Definitions & Verified Column Contracts

### 3.1 `courses` Table (Existing — Verified)
| Column | Type | Nullable | Default | Role in Unified Filtration (`039`) |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `char(36)` (UUID) | `NO` | — | Primary Key (`PK`), joined by `order_items.course_id` |
| `slug` | `varchar(100)` | `NO` | — | Unique Key (`uq_courses_slug`), deterministic sort tie-breaker & `useSavedCourses` bookmark key |
| `categories` | `json` | `YES` | `NULL` | Multi-category tag array (`[{name_ar, name_en}]`) powering Row 2 Category Tabs |
| `bundle_price_cents` | `bigint` | `NO` | `1000` | Powers `featured` free-course pinning (`=== 0`), `price_asc` (`ASC`), and `price_desc` (`DESC`) |
| `compare_at_price_cents` | `int` | `YES` | `0` | Optional struck-through original bundle price (`original_bundle_price_cents`) |
| `bundle_promotional_tickets` | `int` | `NO` | `12` | Powers `most_tickets` (`DESC`) ordering |
| `sort_order` | `int` | `NO` | `0` | Powers `featured` Admin-curated ordering (`ASC`) and tie-breaking |
| `sales_base_count` | `int` | `NO` | `2397` | Admin-configured starting social-proof count; added to `completed_purchases_count` |
| `is_active` | `boolean` | `NO` | `true` | Catalog visibility filter (`WHERE is_active = 1`) |
| `created_at` | `timestamp` | `YES` | — | Powers `newest` (`DESC`) ordering, serialized as ISO-8601 in `CourseResource` |

### 3.2 `order_items` & `orders` Tables (Existing — Verified)
| Table.Column | Type | Nullable | Constraint / Role |
| :--- | :--- | :--- | :--- |
| `order_items.id` | `bigint unsigned` | `NO` | Primary Key (`PK`) |
| `order_items.order_id` | `char(36)` | `NO` | Foreign Key (`FK`) $\rightarrow$ `orders.id` `ON DELETE CASCADE` (`idx_order_items_order`) |
| `order_items.course_id` | `char(36)` | `NO` | Foreign Key (`FK`) $\rightarrow$ `courses.id` `ON DELETE RESTRICT` (`idx_order_items_course`) |
| `orders.id` | `char(36)` | `NO` | Primary Key (`PK`) |
| `orders.status` | `varchar(24)` | `NO` | Authoritative financial state; **only** `status = 'completed'` increments `completed_purchases_count` |

---

## 4. Indexing Strategy & Query Execution Plan

- **Verified Existing Indexes**:
  - `courses`: `PRIMARY (id)`, `UNIQUE uq_courses_slug (slug)`, `INDEX idx_courses_active (is_active)`
  - `order_items`: `PRIMARY (id)`, `INDEX idx_order_items_order (order_id)`, `INDEX idx_order_items_course (course_id)`
  - `orders`: `PRIMARY (id)`
- **Correlated `withCount` Subquery Efficiency**:
  - Eloquent generates:
    ```sql
    SELECT `courses`.*,
      (SELECT COUNT(*) FROM `course_parts` WHERE `courses`.`id` = `course_parts`.`course_id`) AS `parts_count`,
      (SELECT COUNT(*) FROM `order_items`
        WHERE `courses`.`id` = `order_items`.`course_id`
          AND EXISTS (SELECT * FROM `orders` WHERE `order_items`.`order_id` = `orders`.`id` AND `orders`.`status` = 'completed')
      ) AS `completed_purchases_count`
    FROM `courses`
    WHERE `is_active` = 1
    ```
  - Uses `idx_courses_active` on outer scan, `idx_order_items_course` on `order_items`, and `PRIMARY (id)` lookup on `orders`, cached for `60s` per allowlisted sort key and busted atomically on `OrderService::fulfillOrder()` and `AdminCourseService` updates.

---

## 5. Data Integrity & Lifecycle Rules

1. **Cascade & Historical Preservation**:
   - `order_items.course_id` enforces `ON DELETE RESTRICT` (`courses` cannot be hard-deleted once purchased), and `order_items.order_id` enforces `ON DELETE CASCADE`.
2. **Separation of `sales_base_count` vs `purchase_count` in `CourseResource`**:
   - `sales_base_count` always serializes as the raw `courses.sales_base_count` column so Admin Course forms never double-add `completed_purchases_count` when an Admin edits and re-saves a course!
   - `completed_purchases_count` serializes as `(int) ($this->completed_purchases_count ?? 0)`.
   - `purchase_count` and `sales_count` serialize as `sales_base_count + completed_purchases_count`.
3. **Cache Invalidation Symmetry**:
   - `CatalogController::flushCatalogCache()` clears `catalog_courses_index` and all `catalog_courses_index_{sort}_{limit}` keys across `CatalogController::ALLOWED_SORTS` (`featured`, `most_purchased`, `bestselling`, `newest`, `most_tickets`, `price_asc`, `price_desc`), invoked by both `AdminCourseService::clearCatalogCache()` and `OrderService::fulfillOrder()`.

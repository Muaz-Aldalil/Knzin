# 05 - Backend Schema & Data Model (BACKEND_SCHEMA.md)
**Feature / Scope:** Data Persistence, Relational Architecture & Landing Entities  
**Database Engine:** MySQL 8.0+ (Hosted on Aiven Cloud with SSL/TLS Required)  
**ORM / Data Layer:** Laravel 11 Eloquent ORM (PHP 8.3+)  
**Status:** APPROVED / IMPLEMENTED  
**Date:** 2026-10-11  

---

## 1. Storage Engine & Database Topology

The KNZiN platform relies on an enterprise-grade relational schema running on MySQL 8.0 with InnoDB storage engine, guaranteeing strict ACID compliance for financial orders, course entitlements, and promotional sweepstakes ticket minting.

* **Connection Driver:** `pdo_mysql` with utf8mb4 encoding (`utf8mb4_unicode_ci`) to ensure full fidelity for Arabic script, diacritics, and emoji characters.
* **Primary Key Strategy:** Standardized UUIDv7 / UUIDv4 (`CHAR(36)`) for distributed idempotency, security against ID enumeration, and zero-collision public IDs.
* **Timezone Standard:** Strict `UTC` across all timestamps (`created_at`, `updated_at`, `starts_at`, `ends_at`), converted to `Asia/Baghdad` (UTC+3) at the presentation boundary.

---

## 2. Mermaid Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    USERS ||--o{ TICKETS : owns
    USERS ||--o{ LESSON_PROGRESS : tracks
    USERS ||--o| AFFILIATE_PROFILES : operates

    COURSES ||--|{ COURSE_PARTS : contains
    COURSES ||--o{ ORDER_ITEMS : purchased_in

    COURSE_PARTS ||--o{ ORDER_ITEMS : purchased_in
    COURSE_PARTS ||--o{ LESSON_PROGRESS : records

    DRAWS ||--|{ PRIZES : awards
    DRAWS ||--o{ TICKETS : enters
    DRAWS ||--o{ DRAW_WINNERS : determines

    ORDERS ||--|{ ORDER_ITEMS : includes
    ORDERS ||--|{ PAYMENT_TRANSACTIONS : processes
    ORDERS ||--o{ TICKETS : mints

    CMS_SECTIONS ||--o{ CMS_AUDIT_LOGS : records_change

    USERS {
        char(36) id PK
        string full_name
        string phone_number UK
        string email UK
        enum status
        timestamp created_at
    }

    COURSES {
        char(36) id PK
        string slug UK
        string title_ar
        string title_en
        text description_ar
        string cover_image_url
        unsigned_bigint bundle_price_cents
        unsigned_int bundle_promotional_tickets
        boolean is_active
        json outcomes
        timestamp created_at
    }

    COURSE_PARTS {
        char(36) id PK
        char(36) course_id FK
        unsigned_int part_number
        string title_ar
        string title_en
        unsigned_bigint price_cents
        unsigned_int promotional_tickets
        string duration_minutes
        boolean is_active
    }

    DRAWS {
        char(36) id PK
        enum tier
        enum execution_type
        string title_ar
        enum status
        boolean is_published
        timestamp starts_at
        timestamp ends_at
        char(64) server_seed_hash
        text server_seed_encrypted
        string server_seed_revealed
        unsigned_bigint total_eligible_tickets
    }

    PRIZES {
        char(36) id PK
        char(36) draw_id FK
        string title_ar
        string title_en
        unsigned_bigint estimated_value_cents
        string image_url
        unsigned_int rank_order
    }

    TICKETS {
        char(36) id PK
        string ticket_number UK
        char(36) user_id FK
        char(36) draw_id FK
        char(36) order_id FK
        enum source_type
        enum status
        timestamp minted_at
    }

    ORDERS {
        char(36) id PK
        char(36) user_id FK
        unsigned_bigint total_amount_cents
        string currency
        enum payment_status
        enum order_status
        string idempotency_key UK
        timestamp created_at
    }

    ORDER_ITEMS {
        char(36) id PK
        char(36) order_id FK
        char(36) course_id FK
        char(36) course_part_id FK
        unsigned_bigint price_cents
        unsigned_int promotional_tickets
    }

    CMS_SECTIONS {
        char(36) id PK
        string section_key UK
        string title
        json content_payload
        boolean is_published
        unsigned_int version
        timestamp updated_at
    }
```

---

## 3. Explicit DDL & Table Specifications

### 3.1 `courses` (Vocational Syllabi Catalog)

```sql
CREATE TABLE courses (
    id CHAR(36) NOT NULL PRIMARY KEY,
    slug VARCHAR(191) NOT NULL UNIQUE,
    title_ar VARCHAR(255) NOT NULL,
    title_en VARCHAR(255) NULL,
    description_ar TEXT NOT NULL,
    description_en TEXT NULL,
    cover_image_url VARCHAR(500) NULL,
    bundle_price_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
    bundle_promotional_tickets INT UNSIGNED NOT NULL DEFAULT 1,
    display_price_label VARCHAR(50) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    outcomes JSON NULL,
    curriculum_summary_ar TEXT NULL,
    curriculum_summary_en TEXT NULL,
    content_version INT UNSIGNED NOT NULL DEFAULT 1,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    INDEX idx_courses_active_slug (is_active, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 3.2 `course_parts` (Modular Course Units & Ticket Stubs)

```sql
CREATE TABLE course_parts (
    id CHAR(36) NOT NULL PRIMARY KEY,
    course_id CHAR(36) NOT NULL,
    part_number INT UNSIGNED NOT NULL,
    title_ar VARCHAR(255) NOT NULL,
    title_en VARCHAR(255) NULL,
    price_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
    promotional_tickets INT UNSIGNED NOT NULL DEFAULT 1,
    duration_minutes INT UNSIGNED NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_parts_course FOREIGN KEY (course_id) 
        REFERENCES courses(id) ON DELETE CASCADE,
    UNIQUE KEY uq_course_part (course_id, part_number),
    INDEX idx_parts_lookup (course_id, is_active, part_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 3.3 `draws` (Promotional Grand Prize Sweepstakes)

```sql
CREATE TABLE draws (
    id CHAR(36) NOT NULL PRIMARY KEY,
    tier ENUM('level_1', 'level_2', 'level_3') NOT NULL DEFAULT 'level_3',
    execution_type ENUM('automated', 'live_broadcast', 'hybrid') NOT NULL DEFAULT 'automated',
    title_ar VARCHAR(255) NOT NULL,
    title_en VARCHAR(255) NULL,
    status ENUM('draft', 'scheduled', 'open', 'drawing', 'completed', 'cancelled') NOT NULL DEFAULT 'draft',
    is_published TINYINT(1) NOT NULL DEFAULT 0,
    published_at TIMESTAMP NULL,
    published_by_user_id CHAR(36) NULL,
    starts_at TIMESTAMP NOT NULL,
    ends_at TIMESTAMP NOT NULL,
    broadcast_url VARCHAR(500) NULL,
    total_eligible_tickets BIGINT UNSIGNED NOT NULL DEFAULT 0,
    server_seed_hash CHAR(64) NOT NULL,
    server_seed_encrypted TEXT NOT NULL,
    server_seed_revealed VARCHAR(255) NULL,
    seed_committed_at TIMESTAMP NULL,
    seed_revealed_at TIMESTAMP NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    INDEX idx_draws_public_status (is_published, status, ends_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 3.4 `prizes` (Grand & Tiered Draw Rewards)

```sql
CREATE TABLE prizes (
    id CHAR(36) NOT NULL PRIMARY KEY,
    draw_id CHAR(36) NOT NULL,
    title_ar VARCHAR(255) NOT NULL,
    title_en VARCHAR(255) NULL,
    estimated_value_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
    currency VARCHAR(10) NOT NULL DEFAULT 'IQD',
    image_url VARCHAR(500) NULL,
    rank_order INT UNSIGNED NOT NULL DEFAULT 1,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_prizes_draw FOREIGN KEY (draw_id) 
        REFERENCES draws(id) ON DELETE CASCADE,
    INDEX idx_prizes_draw_rank (draw_id, rank_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 3.5 `tickets` (Cryptographically Bound Sweepstakes Entries)

```sql
CREATE TABLE tickets (
    id CHAR(36) NOT NULL PRIMARY KEY,
    ticket_number VARCHAR(64) NOT NULL UNIQUE,
    user_id CHAR(36) NOT NULL,
    draw_id CHAR(36) NOT NULL,
    order_id CHAR(36) NOT NULL,
    source_type ENUM('course_part', 'course_bundle', 'affiliate_referral', 'free_promotional') NOT NULL,
    status ENUM('active', 'winner', 'voided') NOT NULL DEFAULT 'active',
    minted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_tickets_user FOREIGN KEY (user_id) 
        REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_tickets_draw FOREIGN KEY (draw_id) 
        REFERENCES draws(id) ON DELETE RESTRICT,
    CONSTRAINT fk_tickets_order FOREIGN KEY (order_id) 
        REFERENCES orders(id) ON DELETE RESTRICT,
    INDEX idx_tickets_user_draw (user_id, draw_id, status),
    INDEX idx_tickets_draw_status (draw_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 3.6 `landing_cms_sections` (Dynamic Marketing Surface Configuration)

```sql
CREATE TABLE landing_cms_sections (
    id CHAR(36) NOT NULL PRIMARY KEY,
    section_key VARCHAR(100) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    content_payload JSON NOT NULL,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    version INT UNSIGNED NOT NULL DEFAULT 1,
    updated_by_user_id CHAR(36) NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    INDEX idx_cms_lookup (section_key, is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Indexing & Query Optimization Strategy

### 4.1 Landing Page Read Optimization
The public landing page (`/ar`) must render in `< 150ms` TTFB from the API. The following composite indexes eliminate file-sort and table scans during public queries:

1. **Active Course Listing:**
   ```sql
   CREATE INDEX idx_courses_catalog_feed ON courses (is_active, bundle_price_cents, created_at DESC);
   ```
2. **Promotional Marquee Query (`HeroGrandPrizeCountdown`):**
   ```sql
   CREATE INDEX idx_draws_marquee ON draws (is_published, status, ends_at ASC);
   ```
   *Query:* `SELECT * FROM draws WHERE is_published = 1 AND status = 'open' ORDER BY ends_at ASC LIMIT 1;`
3. **Public CMS Payload Feed (`/content/site-wide`):**
   ```sql
   CREATE INDEX idx_cms_published ON landing_cms_sections (is_published, section_key);
   ```

---

## 5. Data Integrity, Foreign Key & Lifecycle Invariants

### 5.1 Financial & Audit Immutability (`ON DELETE RESTRICT`)
* **Strict Rule:** `orders`, `tickets`, and `payment_transactions` CANNOT be cascade deleted under any circumstances.
* Foreign keys linking `users` → `orders` and `orders` → `tickets` enforce `ON DELETE RESTRICT`. A user account cannot be erased if active sweepstakes tickets or financial orders are attached; it must be flagged with `status = 'suspended'` or anonymized via GDPR erasure protocols.

### 5.2 Content Cascade (`ON DELETE CASCADE`)
* Deleting a draft `course` cascades to its `course_parts` and `lesson_progress` stubs.
* Deleting an unpublished `draw` cascades to its `prizes`.

### 5.3 Audit Timestamps & Versioning
* All landing CMS sections carry an incrementing `version` field. When an admin updates `/admin/cms/landing/{section}`, the backend increments `version`, emits a WebSocket broadcast, and flushes the Redis key `cms:site-wide`.

---

## 6. Caching & Invalidation Architecture

```
[Browser Request: GET /content/site-wide]
              │
              ▼
    [Redis Cache Layer]
      Key: "cms:site-wide:ar" (TTL: 3600s)
              │
        ┌─────┴─────┐
     Hit│           │Miss
        ▼           ▼
[Return JSON]   [MySQL Query]
                    │
                    ▼
              [Write to Redis]
```

* **Cache Invalidation Seam:** Any modification via Laravel CMS Controller automatically calls:
  ```php
  Cache::tags(['landing', 'cms'])->flush();
  ```
  This immediately clears cached landing state across all edge nodes.

# 05 — Backend Schema & Data Model: Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)

## 1. Storage Engine & Persistence Strategy
KNZiN's persistence architecture separates **Server-Authoritative Relational Truth** from **Client-Side Standalone PWA Shell Storage**:
1. **Server-Authoritative Database (MySQL 8+ / MariaDB, `InnoDB`, `utf8mb4_unicode_ci`)**:
   - Managed via **Laravel 11 Eloquent Models** (`User`, `Course`, `CoursePart`, `CourseEntitlement`, `Order`, `Ticket`, `PlatformSetting`).
   - All financial state, order fulfillment, promotional ticket minting, course unlock entitlements (`course_entitlements`), and site-wide CMS settings (`platform_settings` where `key = 'landing.affiliate_portal'`) remain **100% server-authoritative** and are queried over `NetworkOnly` `/api/v1/*` endpoints.
   - **Zero Destructive Migrations Required**: `020-installable-pwa` reads existing `courses`, `course_parts` (`pdf_url`, `audio_url`, `is_free`), `course_entitlements` (`status = 'active'`), and stores the Admin-editable referral share message templates (`share_message_template_ar`, `share_message_template_en`) inside the existing JSON `value` column of `platform_settings` (`key = 'landing.affiliate_portal'`).
2. **Client-Side Browser Storage (`CacheStorage` & `localStorage`)**:
   - **`CacheStorage` (`knzin-shell-v1`)**: Stores only the static PWA app shell (`/offline.html`, `/manifest.webmanifest`, `/icons/*`, and `/_next/static/*` bundles). Course PDFs and audio files are **never** downloaded or cached into offline device files.
   - **`localStorage`**: Tracks install prompt dismissal cooldown (`knzin_pwa_prompt_dismissed_v1`) and standalone installation flag (`knzin_pwa_installed_v1`).

---

## 2. Mermaid ERD (`erDiagram`) — Verified Laravel/MySQL Entities (`courses`, `course_parts`, `course_entitlements`, `platform_settings`)

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    USERS ||--o{ COURSE_ENTITLEMENTS : holds
    USERS ||--o{ TICKETS : owns
    USERS ||--o{ PLATFORM_SETTINGS : updates
    COURSES ||--o{ COURSE_PARTS : contains
    COURSES ||--o{ COURSE_ENTITLEMENTS : covers
    COURSE_PARTS ||--o{ COURSE_ENTITLEMENTS : unlocks
    ORDERS ||--o{ COURSE_ENTITLEMENTS : grants
    ORDERS ||--o{ TICKETS : mints

    USERS {
        char36 id PK
        varchar email UK
        varchar learner_code UK
        varchar display_name
        varchar auth_provider
        varchar status
        timestamp email_verified_at
    }

    COURSES {
        char36 id PK
        varchar slug UK
        varchar title_ar
        varchar title_en
        int bundle_price_cents
        int bundle_promotional_tickets
        boolean is_active
        int content_version
    }

    COURSE_PARTS {
        char36 id PK
        char36 course_id FK
        int part_number
        varchar title_ar
        varchar title_en
        int part_price_cents
        int part_promotional_tickets
        varchar video_url
        varchar pdf_url
        varchar audio_url
        boolean is_active
        boolean is_free
    }

    COURSE_ENTITLEMENTS {
        char36 id PK
        char36 user_id FK
        char36 course_id FK
        char36 course_part_id FK
        char36 order_id FK
        varchar status
        char36 superseded_by_entitlement_id FK
        timestamp created_at
    }

    PLATFORM_SETTINGS {
        bigint id PK
        varchar key UK
        json value
        varchar description
        char36 updated_by_user_id FK
        timestamp updated_at
    }

    ORDERS {
        char36 id PK
        varchar order_number UK
        char36 user_id FK
        int total_amount_cents
        int promotional_tickets_granted
        varchar status
        varchar tickets_status
        timestamp created_at
    }

    TICKETS {
        char36 id PK
        varchar serial_number UK
        char36 user_id FK
        char36 order_id FK
        int order_ticket_index
        timestamp issued_at
    }
```

---

## 3. DDL & Storage Contracts

### 3.1 Existing MySQL Authoritative Tables (`course_parts`, `course_entitlements`, `platform_settings`)
Verified directly against `backend/app/Models/CoursePart.php`, `backend/app/Models/CourseEntitlement.php`, and `backend/app/Models/PlatformSetting.php`:

```sql
-- Authoritative Course Parts Table (Supplies pdf_url and audio_url for embedded in-platform playback via playback-auth)
CREATE TABLE IF NOT EXISTS `course_parts` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `course_id` CHAR(36) NOT NULL,
  `part_number` INT UNSIGNED NOT NULL,
  `title_ar` VARCHAR(255) NOT NULL,
  `title_en` VARCHAR(255) NULL,
  `part_price_cents` INT UNSIGNED NOT NULL DEFAULT 200,
  `part_promotional_tickets` INT UNSIGNED NOT NULL DEFAULT 1,
  `video_url` VARCHAR(2048) NULL,
  `pdf_url` VARCHAR(2048) NULL,
  `pdf_title_ar` VARCHAR(255) NULL,
  `pdf_title_en` VARCHAR(255) NULL,
  `audio_url` VARCHAR(2048) NULL,
  `audio_title_ar` VARCHAR(255) NULL,
  `audio_title_en` VARCHAR(255) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `is_free` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  CONSTRAINT `fk_course_parts_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  UNIQUE KEY `uk_course_parts_course_number` (`course_id`, `part_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Authoritative Course Entitlements Table (Evaluated via CourseEntitlement::scopeEffective)
CREATE TABLE IF NOT EXISTS `course_entitlements` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `user_id` CHAR(36) NOT NULL,
  `course_id` CHAR(36) NOT NULL,
  `course_part_id` CHAR(36) NULL COMMENT 'NULL = full 6-part bundle entitlement',
  `order_id` CHAR(36) NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'active',
  `superseded_by_entitlement_id` CHAR(36) NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  CONSTRAINT `fk_ce_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ce_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ce_part` FOREIGN KEY (`course_part_id`) REFERENCES `course_parts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ce_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE RESTRICT,
  INDEX `idx_ce_effective_lookup` (`user_id`, `course_id`, `status`, `course_part_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Authoritative Platform Settings Table (Stores landing.affiliate_portal JSON including share_message_template_ar/en)
CREATE TABLE IF NOT EXISTS `platform_settings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `key` VARCHAR(128) NOT NULL UNIQUE,
  `value` JSON NOT NULL,
  `description` VARCHAR(255) NULL,
  `updated_by_user_id` CHAR(36) NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 3.2 Client-Side PWA Storage Keys (`CacheStorage` & `localStorage`)

| Storage Engine | Key / Cache Name | Value Schema | Purpose & Eviction Lifecycle |
|---|---|---|---|
| `CacheStorage` | `knzin-shell-v1` | `Request -> Response` | Pre-caches `/offline.html`, `/manifest.webmanifest`, `/icons/*`, and static `/_next/static/*` chunks. Automatically evicted when SW version increments (`knzin-shell-v2`). |
| `localStorage` | `knzin_pwa_prompt_dismissed_v1` | `string` (Epoch ms timestamp) | Suppresses automatic mobile install banner for 7 days (`604800000` ms) after user dismissal while keeping manual install active in `/profile` and `MobileNavSheet`. |
| `localStorage` | `knzin_pwa_installed_v1` | `'true'` | Persists installation confirmation when `appinstalled` fires. |

---

## 4. Indexing Strategy
- **MySQL Entitlement Lookup (`idx_ce_effective_lookup`)**: The composite index on `course_entitlements (user_id, course_id, status, course_part_id)` backs `CourseEntitlement::scopeEffective()` so verifying whether a paid part (`part >= 2`) is unlocked during `POST /api/v1/lessons/{courseSlug}/parts/{partNumber}/playback-auth` executes in $< 5\text{ms}$.
- **MySQL CMS Key Lookup (`platform_settings.key` UNIQUE)**: Serves and updates `landing.affiliate_portal` in $O(1)$ with a 5-minute application cache invalidated immediately on `PUT /api/v1/admin/cms/landing/affiliate_portal`.

---

## 5. Data Integrity & Cascade Rules
- **Database Referential Integrity**: `orders` use `ON DELETE RESTRICT` to protect financial audit history, while `course_entitlements` cascade on user/course deletion.
- **Service Worker Version Eviction**: During the `activate` event in `public/sw.js`, any cache key not in the active allowlist (`['knzin-shell-v1']`) is deleted via `caches.delete()`.
- **Strict API & Course Media Non-Caching Invariant**: `/api/v1/*`, `/storage/*`, and `/media/*` responses are never written to `CacheStorage` or `localStorage`.

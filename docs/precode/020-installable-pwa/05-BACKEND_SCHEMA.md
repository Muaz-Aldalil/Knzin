# 05 — Backend Schema & Data Model: Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)

## 1. Storage Engine & Persistence Strategy
KNZiN's persistence architecture separates **Server-Authoritative Relational Truth** from **Client-Side Standalone PWA Storage**:
1. **Server-Authoritative Database (MySQL 8+ / MariaDB, `InnoDB`, `utf8mb4_unicode_ci`)**:
   - Managed via **Laravel 11 Eloquent Models** (`User`, `Course`, `CoursePart`, `CourseEntitlement`, `Order`, `Ticket`).
   - All financial state, order fulfillment, promotional ticket minting, and course unlock entitlements (`course_entitlements`) remain **100% server-authoritative** and are queried exclusively over `NetworkOnly` `/api/v1/*` endpoints.
   - **Zero Destructive Migrations Required**: `020-installable-pwa` reads existing `courses`, `course_parts` (`pdf_url`, `audio_url`, `is_free`), and `course_entitlements` (`status = 'active'`) without altering any MySQL table structure.
2. **Client-Side Browser Storage (`CacheStorage` & `localStorage`)**:
   - **`CacheStorage` (`knzin-shell-v1`)**: Stores the PWA app shell (`/offline.html`, `/manifest.webmanifest`, `/icons/*`, and `/_next/static/*` bundles).
   - **`CacheStorage` (`knzin-course-media-v1`)**: Stores full `200 OK` responses for unlocked course PDF workbooks (`pdf_url`) and MP3 audio summaries (`audio_url`) when explicitly saved by the learner in `LessonAudioPdfStage.tsx`.
   - **`localStorage`**: Tracks install prompt dismissal cooldown (`knzin_pwa_prompt_dismissed_v1`), standalone installation flag (`knzin_pwa_installed_v1`), and the index of offline-saved course part URLs (`knzin_offline_saved_parts_v1`).

---

## 2. Mermaid ERD (`erDiagram`) — Verified Laravel/MySQL Entities & Client PWA Vault

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    USERS ||--o{ COURSE_ENTITLEMENTS : holds
    USERS ||--o{ TICKETS : owns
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

### 3.1 Existing MySQL Authoritative Tables (`course_parts` & `course_entitlements`)
Verified directly against `backend/app/Models/CoursePart.php` and `backend/app/Models/CourseEntitlement.php`:

```sql
-- Authoritative Course Parts Table (Supplies pdf_url and audio_url for unlocked offline study)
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
```

### 3.2 Client-Side PWA Storage Keys (`CacheStorage` & `localStorage`)

| Storage Engine | Key / Cache Name | Value Schema | Purpose & Eviction Lifecycle |
|---|---|---|---|
| `CacheStorage` | `knzin-shell-v1` | `Request -> Response` | Pre-caches `/offline.html`, `/manifest.webmanifest`, `/icons/*`, and static `/_next/static/*` chunks. Automatically evicted when SW version increments (`knzin-shell-v2`). |
| `CacheStorage` | `knzin-course-media-v1` | `Request -> Response (200 OK)` | Stores unlocked course PDF (`pdfUrl`) and MP3 (`audioUrl`) files explicitly saved by the learner via `LessonAudioPdfStage.tsx`. Can be removed per-part by the learner at any time. |
| `localStorage` | `knzin_pwa_prompt_dismissed_v1` | `string` (Epoch ms timestamp) | Suppresses automatic mobile install banner for 7 days (`604800000` ms) after user dismissal while keeping manual install active in `/profile` and `MobileNavSheet`. |
| `localStorage` | `knzin_pwa_installed_v1` | `'true'` | Persists installation confirmation when `appinstalled` fires. |
| `localStorage` | `knzin_offline_saved_parts_v1` | `string` (JSON `Record<string, { savedAt: string; urls: string[] }>`) | Tracks which course parts (`${courseTitle}-${partNumber}` or asset URLs) have been saved into `knzin-course-media-v1` for instant UI badge state. |

---

## 4. Indexing Strategy
- **MySQL Entitlement Lookup (`idx_ce_effective_lookup`)**: The composite index on `course_entitlements (user_id, course_id, status, course_part_id)` backs `CourseEntitlement::scopeEffective()` so verifying whether a part is unlocked before rendering `audio_url` / `pdf_url` executes in $< 5\text{ms}$.
- **Client Cache Lookup**: `caches.open('knzin-course-media-v1')` keys assets by their normalized URL path (`/storage/courses/audio/...`, `/storage/courses/pdfs/...`), providing $O(1)$ offline lookup in `public/sw.js`.

---

## 5. Data Integrity & Cascade Rules
- **Database Referential Integrity**: `orders` use `ON DELETE RESTRICT` to protect financial audit history, while `course_entitlements` cascade on user/course deletion.
- **Service Worker Version Eviction**: During the `activate` event in `public/sw.js`, any cache key not in the active allowlist (`['knzin-shell-v1', 'knzin-course-media-v1']`) is deleted via `caches.delete()`, preventing stale shell assets while preserving the learner's downloaded course PDFs and MP3s across minor shell updates.
- **Strict API Non-Caching Invariant**: `/api/v1/*` responses are never written to `CacheStorage` or `localStorage`.

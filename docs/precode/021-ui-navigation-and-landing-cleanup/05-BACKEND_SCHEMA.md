# 05 — Backend Schema, Relational ERD & Persistence Architecture: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

## 1. Persistence Strategy & Zero-Migration Invariant
Feature `021-ui-navigation-and-landing-cleanup` is a frontend presentation, navigation, layout, and interaction refinement that consumes existing **Laravel 11 + MySQL 8** authoritative endpoints (`/api/v1/auth/me`, `/api/v1/landing`, `/api/v1/courses`, `/api/v1/draws`, `/api/v1/notifications`) with **zero new database migrations required**.

All existing relational tables (`users`, `courses`, `course_parts`, `course_entitlements`, `draws`, `notifications`, `platform_settings`) remain the single source of truth.

---

## 2. Entity-Relationship Diagram (ERD) — Consumed Storefront & Navigation Entities

```mermaid
erDiagram
    users ||--o{ course_entitlements : "owns"
    users ||--o{ notifications : "receives"
    courses ||--|{ course_parts : "contains"
    courses ||--o{ course_entitlements : "grants_access"
    draws ||--o{ tickets : "tracks"

    users {
        bigint id PK "Primary Key"
        string name "Learner or Admin Display Name"
        string email UK "Unique Verified Email"
        string role "learner | admin"
        timestamp created_at
    }

    courses {
        bigint id PK "Primary Key"
        string slug UK "URL Slug"
        string title_ar "Arabic Course Title"
        string title_en "English Course Title"
        int price_cents "Full Bundle Price in Cents"
        boolean is_published "Catalog Visibility Flag"
    }

    course_parts {
        bigint id PK "Primary Key"
        bigint course_id FK "References courses(id)"
        int part_number "Part 1..6"
        boolean is_free_preview "Part 1 Free Preview"
        int price_cents "Individual Part Price in Cents"
    }

    course_entitlements {
        bigint id PK "Primary Key"
        bigint user_id FK "References users(id)"
        bigint course_id FK "References courses(id)"
        bigint course_part_id FK "Nullable References course_parts(id)"
        string access_type "bundle | single_part"
        string status "active | revoked"
    }

    draws {
        bigint id PK "Primary Key"
        string title_ar "Arabic Draw Title"
        string title_en "English Draw Title"
        bigint prize_value_cents "Grand Prize Value in Cents"
        string status "scheduled | open | closed | completed"
        timestamp draw_at "Scheduled Draw Timestamp"
    }

    notifications {
        uuid id PK "Primary Key (UUID)"
        bigint notifiable_id FK "References users(id)"
        string type "Notification Class"
        json data "Localized Title, Body & Action URL"
        timestamp read_at "Nullable Read Timestamp"
    }

    platform_settings {
        bigint id PK "Primary Key"
        string key UK "e.g. landing.hero, landing.footer"
        json value "Bilingual CMS Payload"
    }
```

---

## 3. Authoritative Relational DDL Reference (Existing Schema Consumed by `021`)

```sql
-- Authoritative users table (read by HeaderHUD for role-aware account dropdown vs visitor CTA)
CREATE TABLE `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `role` VARCHAR(32) NOT NULL DEFAULT 'learner',
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Authoritative notifications table (read by NotificationDrawer via /api/v1/notifications)
CREATE TABLE `notifications` (
    `id` CHAR(36) NOT NULL,
    `type` VARCHAR(255) NOT NULL,
    `notifiable_type` VARCHAR(255) NOT NULL,
    `notifiable_id` BIGINT UNSIGNED NOT NULL,
    `data` TEXT NOT NULL,
    `read_at` TIMESTAMP NULL DEFAULT NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    KEY `notifications_notifiable_type_notifiable_id_index` (`notifiable_type`, `notifiable_id`),
    CONSTRAINT `notifications_user_fk` FOREIGN KEY (`notifiable_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Authoritative course_entitlements table (read by CourseDetailClientView & CourseProgressBar)
CREATE TABLE `course_entitlements` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `course_id` BIGINT UNSIGNED NOT NULL,
    `course_part_id` BIGINT UNSIGNED NULL,
    `access_type` VARCHAR(32) NOT NULL,
    `status` VARCHAR(32) NOT NULL DEFAULT 'active',
    PRIMARY KEY (`id`),
    KEY `course_entitlements_user_course_idx` (`user_id`, `course_id`),
    CONSTRAINT `course_entitlements_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `course_entitlements_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Client State & Storage Invariants
- **Theme Preference**: Stored in `next-themes` (`localStorage.theme`), toggled from the compact Visitor Preferences dropdown or the Authenticated Account dropdown in `HeaderHUD.tsx`.
- **Locale Preference**: Routed via `next-intl` (`/[locale]/*`, `NEXT_LOCALE` cookie).
- **CMS Admin Compatibility**: Existing `landing.hero`, `landing.grand_prize`, `landing.ticket_ladder`, and `landing.footer` rows in `platform_settings` remain intact in the database so no admin endpoint or migration breaks; the storefront simply stops rendering the removed promotional sub-blocks per Requirements 3, 4, 5, and 6.

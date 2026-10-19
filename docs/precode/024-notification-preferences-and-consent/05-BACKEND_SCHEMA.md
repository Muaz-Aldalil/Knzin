# 05 — Backend Schema, Relational ERD & Persistence Architecture: Fix Notification Preference Persistence & Enforce User Consent (`024-notification-preferences-and-consent`)

## 1. Authoritative Persistence Model
Notification preferences are stored in the authoritative **MySQL 8 `notification_preferences`** table (`backend/database/migrations/2026_04_15_000001_create_notification_preferences_and_broadcasts_tables.php`). **Zero new SQL migrations are required**, as the existing schema already defines `course_announcements`, `prize_draw_promotions`, and `admin_broadcasts` with a `UNIQUE(user_id)` foreign key constraint.

---

## 2. Entity-Relationship Diagram (ERD) — User Notification Preferences & Delivery Channels

```mermaid
erDiagram
    users ||--o| notification_preferences : "configures"
    users ||--o{ notifications : "receives_in_app"
    users ||--o{ admin_broadcasts : "creates_as_admin"

    users {
        bigint id PK "Primary Key"
        string name "User Display Name"
        string email UK "Verified Email Address"
        string locale "ar | en"
        timestamp created_at
    }

    notification_preferences {
        bigint id PK "Primary Key"
        bigint user_id FK "Unique References users(id)"
        boolean course_announcements "Controls NewCourseNotification (default true)"
        boolean prize_draw_promotions "Controls NewPrizeNotification & LiveDrawAlertNotification (default true)"
        boolean admin_broadcasts "Controls AdminBroadcastNotification (default true)"
        timestamp created_at
        timestamp updated_at
    }

    notifications {
        uuid id PK "Primary Key (UUID)"
        string type "Notification Class Name"
        bigint notifiable_id FK "References users(id)"
        json data "Localized Notification Payload"
        timestamp read_at "Nullable Read Timestamp"
        timestamp created_at
    }

    admin_broadcasts {
        bigint id PK "Primary Key"
        bigint sender_user_id FK "References users(id)"
        string audience "all_users | buyers_only | affiliates"
        string subject_ar "Arabic Subject"
        string subject_en "English Subject"
        int recipients_count "Opted-In Recipients Count"
        timestamp sent_at
    }
```

---

## 3. Authoritative Relational DDL Reference

```sql
-- Authoritative notification_preferences table
CREATE TABLE `notification_preferences` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `course_announcements` TINYINT(1) NOT NULL DEFAULT 1,
    `prize_draw_promotions` TINYINT(1) NOT NULL DEFAULT 1,
    `admin_broadcasts` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `notification_preferences_user_id_unique` (`user_id`),
    CONSTRAINT `notification_preferences_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Authoritative notifications table (database channel target)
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
    CONSTRAINT `notifications_notifiable_user_fk` FOREIGN KEY (`notifiable_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Notification Category Mapping Matrix (Options `13A` & `13C`)

| Notification Class | Preference Category Column | Channels Controlled | Queue-Time (`via()`) & Delivery-Time (`shouldSend()`) Behavior |
|---|---|---|---|
| `NewCourseNotification` | `course_announcements` | `mail`, `database` | Suppressed (`[]` / `false`) when `course_announcements === false` |
| `NewPrizeNotification` | `prize_draw_promotions` | `mail`, `database` | Suppressed (`[]` / `false`) when `prize_draw_promotions === false` |
| `LiveDrawAlertNotification` | `prize_draw_promotions` (Option `13A`) | `mail`, `database` | Suppressed (`[]` / `false`) when `prize_draw_promotions === false` |
| `AdminBroadcastNotification` | `admin_broadcasts` | `mail`, `database` | Suppressed (`[]` / `false`) across **both** `mail` and `database` when `admin_broadcasts === false` |
| **8 Transactional / Operational Classes** (`OrderConfirmation`, `TicketIssuance`, `WinnerKyc`, `AffiliateCommissionEarned`, `AffiliatePayoutStatus`, `CourseContentUpdated`, `AbandonedOrderRecovery`, `MissionReminder`) | Mandatory Transactional (Option `13C`) | `mail`, `database` | Always delivered to protect financial receipts, draw tickets, KYC, and purchased course updates |

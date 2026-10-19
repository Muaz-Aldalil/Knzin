# 05 — Backend Schema & Data Model (`026-hero-stage-timer-contrast-and-ar-onboarding`)

## 1. Storage Engine & Driver

KNZiN uses **Laravel 11 Eloquent ORM** over **MySQL 8.0** (`InnoDB`, `utf8mb4_unicode_ci`) in development/production and **SQLite** in isolated automated test suites (`*_test`). Feature `026-hero-stage-timer-contrast-and-ar-onboarding` requires **zero new schema migrations** (`0` new migration files):
- The `platform_settings` table already stores JSON payloads for `landing.hero` and `landing.site_shell`.
- The `draws` table `tier` column was already expanded to support `'hourly'`, `'daily'`, `'weekly'`, and `'monthly'` in migration `2026_10_15_000001_add_universal_catalog_and_media_columns.php`.

---

## 2. Mermaid ERD (`erDiagram`)

```mermaid
erDiagram
    users ||--o{ platform_settings : "updates (updated_by_user_id)"
    users ||--o{ admin_activity_logs : "records (actor_user_id)"
    users ||--o{ draws : "publishes (published_by_user_id)"
    draws ||--|| prizes : "has_one (draw_id)"
    draws ||--o| draw_winners : "concludes_with (draw_id)"

    users {
        uuid id PK "PRIMARY KEY"
        string email UK "Verified Email"
        string display_name "Learner / Admin Name"
        string status "active | suspended"
        timestamp created_at
    }

    platform_settings {
        bigint id PK "PRIMARY KEY AUTO_INCREMENT"
        string key UK "UNIQUE KEY (e.g. landing.hero, landing.site_shell)"
        json value "Canonical CMS Section JSON Payload"
        string description "Human-Readable Section Description"
        uuid updated_by_user_id FK "REFERENCES users(id) ON DELETE SET NULL"
        timestamp created_at
        timestamp updated_at
    }

    admin_activity_logs {
        uuid id PK "PRIMARY KEY"
        uuid actor_user_id FK "REFERENCES users(id)"
        string action "e.g. cms.landing_updated, draw.created"
        string target_type "e.g. cms_section, draw"
        string target_id "e.g. landing.hero"
        json before_state "Snapshot Before Mutation"
        json after_state "Snapshot After Mutation"
        string outcome "success | failure"
        timestamp created_at
    }

    draws {
        uuid id PK "PRIMARY KEY"
        string tier "hourly | daily | weekly | monthly"
        string execution_type "automated_electronic | live_broadcast"
        string title_ar "Arabic Draw Title"
        string title_en "English Draw Title"
        string status "upcoming | active | locked | completed"
        boolean is_published "Public Visibility Flag"
        uuid published_by_user_id FK "REFERENCES users(id) ON DELETE SET NULL"
        timestamp starts_at
        timestamp ends_at
    }

    prizes {
        uuid id PK "PRIMARY KEY"
        uuid draw_id FK "REFERENCES draws(id) ON DELETE CASCADE"
        string title_ar "Arabic Prize Title"
        string title_en "English Prize Title"
        decimal valuation_usd "USD Valuation (100000, 30000, 6000)"
        string image_url "Prize Image URL"
    }

    draw_winners {
        uuid id PK "PRIMARY KEY"
        uuid draw_id FK "REFERENCES draws(id) ON DELETE CASCADE"
        uuid prize_id FK "REFERENCES prizes(id) ON DELETE CASCADE"
        string winning_ticket_serial "Winning Ticket Serial (#KNZ-...)"
        timestamp drawn_at
    }
```

---

## 3. DDL Definitions & Canonical CMS JSON Payloads

### 3.1 `platform_settings` & `draws` DDL Reference

```sql
CREATE TABLE platform_settings (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `key` VARCHAR(255) NOT NULL UNIQUE,
    `value` JSON NOT NULL,
    description VARCHAR(500) NULL,
    updated_by_user_id CHAR(36) NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_platform_settings_user
        FOREIGN KEY (updated_by_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE draws (
    id CHAR(36) PRIMARY KEY,
    tier VARCHAR(32) NOT NULL COMMENT 'Allowed: hourly, daily, weekly, monthly',
    execution_type VARCHAR(32) NOT NULL,
    title_ar VARCHAR(255) NOT NULL,
    title_en VARCHAR(255) NOT NULL,
    starts_at TIMESTAMP NOT NULL,
    ends_at TIMESTAMP NOT NULL,
    broadcast_url VARCHAR(500) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'upcoming',
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    published_by_user_id CHAR(36) NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_draws_published_by
        FOREIGN KEY (published_by_user_id) REFERENCES users(id) ON DELETE SET NULL
);
```

### 3.2 Canonical `landing.hero` JSON Default (`LandingCmsService.php`)
- `hero_image_url`: Updated from `""` to `"/images/hero/hero-direction-1-architectural-stage.jpg"`.
- Preserves `heading_en` (`"KNZiN: Where Economic Advisors' Expertise Meets the Opportunity to Fund Your Venture"`), `heading_ar`, `subheading_ar`, and `subheading_en` for backward compatibility with `AdminLandingCmsTest`.

### 3.3 Canonical `landing.site_shell.how_it_works_steps` JSON Default (`LandingCmsService.php`)
Expanded from 3 steps to 4 steps to match the 4-step `HowItWorksModal`:
1. **Step 1**: `اختر دورتك التطبيقية (6 أجزاء)` / `Select Your 6-Part Applied Course` (`$2` per part or `$10` full course)
2. **Step 2**: `استلم 12 تذكرة سحب مع الباقة الكاملة` / `Receive 12 Draw Tickets with Full Bundle` (`12` included draw tickets)
3. **Step 3**: `تابع مسارات السحب الثلاثة المباشرة` / `Watch the 3 Live Programmatic Draw Tracks` (`Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`)
4. **Step 4**: `شركاء الـ 40% — عمولة نقدية فورية` / `40% Partners — Instant Cash Commission` (`+$4.00 Cash Per Bundle + 1 Bonus Ticket`)

---

## 4. Indexing Strategy

- `platform_settings.key`: `UNIQUE` B-Tree index used by `PlatformSetting::whereIn('key', $keys)` and `PlatformSetting::where('key', $key)->first()`.
- `draws(status, is_published, tier, ends_at)`: Compound lookup path for active and concluded public draws.

---

## 5. Data Integrity & Lifecycle Rules

- **Atomic CMS Persistence & Cache Invalidation**: `LandingCmsService::updateSection()` wraps `PlatformSetting::updateOrCreate()` and `AdminAuditWriter::record()` inside `DB::transaction()`, and invalidates both `cms_sections_` cache keys (`LANDING_SECTIONS` and `ALL_SECTIONS`).
- **Validation Alignment**: `StoreDrawRequest::rules()` and `UpdateDrawRequest::rules()` enforce `'tier' => ['required|sometimes', 'string', 'in:hourly,daily,weekly,monthly']`, matching the database check constraint created in `2026_10_15_000001_add_universal_catalog_and_media_columns.php`.

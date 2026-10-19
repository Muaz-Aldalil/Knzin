# 05 — Backend Schema & Data Model (`025-polymarket-interactive-draws-and-ux`)

## 1. Storage Engine & Driver
KNZiN uses **Laravel 11 Eloquent ORM** over **MySQL 8 / SQLite** (`InnoDB`, `utf8mb4_unicode_ci`). Feature `025-polymarket-interactive-draws-and-ux` requires **zero new database migrations**, leveraging the existing relational link between `draw_winners`, `tickets`, `users`, `draws`, and `prizes` to expose the winner's profile first name (`first_name`) and profile image (`avatar_url`) in `DrawWinnerResource.php`.

---

## 2. Mermaid ERD (`erDiagram`)

```mermaid
erDiagram
    draws ||--|| prizes : "awards"
    draws ||--o| draw_winners : "concludes_with"
    users ||--o{ tickets : "owns"
    tickets ||--o| draw_winners : "winning_serial"

    users {
        uuid id PK "Primary Key"
        string display_name "Chosen Profile Display Name"
        string avatar_url "Chosen Profile Avatar URL"
        string email UK "Verified Email"
        string country_code "ISO-2 Country Code"
        timestamp created_at
    }

    draws {
        uuid id PK "Primary Key"
        string tier "monthly | weekly | daily | hourly"
        string title_ar "Arabic Draw Title"
        string title_en "English Draw Title"
        string status "upcoming | active | locked | completed"
        timestamp starts_at
        timestamp ends_at
    }

    prizes {
        uuid id PK "Primary Key"
        uuid draw_id FK "References draws(id)"
        string title_ar "Arabic Prize Title"
        string title_en "English Prize Title"
        decimal valuation_usd "USD Prize Value (100000, 30000, 6000)"
        string image_url "Prize Image URL"
    }

    tickets {
        uuid id PK "Primary Key"
        uuid user_id FK "References users(id)"
        string serial_number UK "Unique Ticket Serial (#KNZ-...)"
        timestamp created_at
    }

    draw_winners {
        uuid id PK "Primary Key"
        uuid draw_id FK "References draws(id)"
        uuid prize_id FK "References prizes(id)"
        string winning_ticket_serial FK "References tickets(serial_number)"
        string winner_masked_name "Public Masked / Display Name"
        string winner_governorate "Location / Country"
        boolean prize_delivered "Delivery Verification Flag"
        timestamp drawn_at
    }
```

---

## 3. DDL / Table Definitions (Consumed Authoritative Tables)

```sql
CREATE TABLE `users` (
    `id` CHAR(36) NOT NULL,
    `display_name` VARCHAR(255) NULL,
    `avatar_url` VARCHAR(512) NULL,
    `email` VARCHAR(255) NOT NULL,
    `country_code` VARCHAR(8) NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `draw_winners` (
    `id` CHAR(36) NOT NULL,
    `draw_id` CHAR(36) NOT NULL,
    `prize_id` CHAR(36) NOT NULL,
    `winning_ticket_serial` VARCHAR(64) NOT NULL,
    `winner_masked_name` VARCHAR(255) NOT NULL,
    `winner_governorate` VARCHAR(255) NULL,
    `prize_delivered` TINYINT(1) NOT NULL DEFAULT 0,
    `drawn_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    KEY `draw_winners_draw_id_foreign` (`draw_id`),
    KEY `draw_winners_winning_ticket_serial_index` (`winning_ticket_serial`),
    CONSTRAINT `draw_winners_draw_id_foreign` FOREIGN KEY (`draw_id`) REFERENCES `draws` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Indexing Strategy & Query Optimization
- `DrawController::concluded()` eager-loads `Draw::with(['prize', 'winner.ticket.user'])` to prevent $N+1$ queries when serializing the last 10 concluded draws.
- `tickets.serial_number` and `draw_winners.draw_id` are indexed for $O(1)$ lookup.

---

## 5. Data Integrity & Lifecycle Rules
- **Cascade Policy**: `draw_winners.draw_id` references `draws(id)` with `ON DELETE CASCADE`; `tickets.user_id` references `users(id)` with `ON DELETE RESTRICT` so historical winning tickets remain auditable.
- **First-Name & Avatar Derivation (`DrawWinnerResource.php`)**:
  - `first_name`: Extracted from `$winner->ticket?->user?->display_name` (first token before whitespace) or fallback to the first token of `$winner->winner_masked_name`.
  - `avatar_url`: Resolved from `$winner->ticket?->user?->avatar_url` (nullable string).

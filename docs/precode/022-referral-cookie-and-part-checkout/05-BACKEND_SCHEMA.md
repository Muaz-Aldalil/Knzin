# 05 — Backend Schema, Relational ERD & Persistence Architecture: 400-Day Referral Cookie Persistence, Individual Course-Part Purchases & Checkout Dialog Redesign (`022-referral-cookie-and-part-checkout`)

## 1. Authoritative Persistence & Attribution Architecture
Feature `022-referral-cookie-and-part-checkout` bridges client-side 400-day referral cookie persistence (`knzin_ref` + `knzin_ref_backup`) with KNZiN's authoritative **Laravel 11 + MySQL 8** order, entitlement, and affiliate attribution tables (`users`, `orders`, `course_entitlements`, `referral_attributions`, `affiliate_ledger_entries`). **Zero new SQL migrations are required.**

---

## 2. Entity-Relationship Diagram (ERD) — Orders, Course Parts & Referral Attribution

```mermaid
erDiagram
    users ||--o{ users : "refers (referred_by_user_id)"
    users ||--o{ orders : "places"
    users ||--o{ course_entitlements : "owns"
    courses ||--|{ course_parts : "contains"
    orders ||--o{ course_entitlements : "fulfills"
    orders ||--o| referral_attributions : "attributes_commission"
    referral_attributions ||--o{ affiliate_ledger_entries : "credits_40_percent"

    users {
        bigint id PK "Primary Key"
        string email UK "Unique Verified Email"
        string referral_code UK "Unique Promoter Code"
        bigint referred_by_user_id FK "Nullable References users(id)"
        timestamp referred_at "First Attribution Timestamp"
    }

    courses {
        bigint id PK "Primary Key"
        string slug UK "Course URL Slug"
        int price_cents "1000 ($10.00 Full Bundle)"
    }

    course_parts {
        bigint id PK "Primary Key"
        bigint course_id FK "References courses(id)"
        int part_number "1..6"
        int price_cents "200 ($2.00 Individual Part)"
        boolean is_free_preview "true for Part 1"
    }

    orders {
        bigint id PK "Primary Key"
        string public_id UK "ULID / Public Order Ref"
        bigint user_id FK "References users(id)"
        string item_type "bundle | course_part"
        bigint course_id FK "References courses(id)"
        bigint course_part_id FK "Nullable References course_parts(id)"
        int amount_cents "Authoritative Price in Cents"
        string payment_method "stripe | paypal | usdt"
        string status "pending | paid | failed | refunded"
        string idempotency_key UK "Client Idempotency Key"
    }

    referral_attributions {
        bigint id PK "Primary Key"
        bigint order_id FK "Unique References orders(id)"
        bigint referrer_user_id FK "References users(id)"
        bigint buyer_user_id FK "References users(id)"
        string ref_code_used "Captured Referral Code"
        int commission_rate_bps "4000 (40.00%)"
        int commission_cents "80 ($0.80) or 400 ($4.00)"
    }

    affiliate_ledger_entries {
        bigint id PK "Primary Key"
        bigint user_id FK "References users(id)"
        bigint order_id FK "References orders(id)"
        int amount_cents "Commission Amount in Cents"
        string status "pending | available | paid | reversed"
        timestamp available_at "14-Day Hold Release Timestamp"
    }
```

---

## 3. Authoritative Relational DDL Reference

```sql
-- Authoritative orders table (populated via POST /api/v1/checkout/orders validated by CreateOrderRequest)
CREATE TABLE `orders` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `public_id` VARCHAR(64) NOT NULL,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `item_type` VARCHAR(32) NOT NULL COMMENT 'bundle | course_part',
    `course_id` BIGINT UNSIGNED NOT NULL,
    `course_part_id` BIGINT UNSIGNED NULL,
    `amount_cents` INT UNSIGNED NOT NULL,
    `payment_method` VARCHAR(32) NOT NULL,
    `status` VARCHAR(32) NOT NULL DEFAULT 'pending',
    `idempotency_key` VARCHAR(128) NOT NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `orders_public_id_unique` (`public_id`),
    UNIQUE KEY `orders_idempotency_key_unique` (`idempotency_key`),
    CONSTRAINT `orders_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `orders_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
    CONSTRAINT `orders_course_part_id_foreign` FOREIGN KEY (`course_part_id`) REFERENCES `course_parts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Authoritative referral_attributions table (immutable per-order attribution record)
CREATE TABLE `referral_attributions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `referrer_user_id` BIGINT UNSIGNED NOT NULL,
    `buyer_user_id` BIGINT UNSIGNED NOT NULL,
    `ref_code_used` VARCHAR(64) NOT NULL,
    `commission_rate_bps` INT UNSIGNED NOT NULL DEFAULT 4000,
    `commission_cents` INT UNSIGNED NOT NULL,
    `created_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `referral_attributions_order_id_unique` (`order_id`),
    CONSTRAINT `referral_attributions_order_id_foreign` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
    CONSTRAINT `referral_attributions_referrer_foreign` FOREIGN KEY (`referrer_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `referral_attributions_buyer_foreign` FOREIGN KEY (`buyer_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Client Cookie & Storage Persistence Matrix (Req 8 Option A)

| Storage Key | Mechanism | Lifetime / Max-Age | Sync & Override Policy |
|---|---|---|---|
| `knzin_ref` | HTTP Cookie (`Path=/; SameSite=Lax; Secure` on HTTPS) | `34,560,000` seconds (**400 days** — browser persistent cookie maximum) | Written by both `middleware.ts` (server edge response) and `referral-cookie.ts` (client). Renewed for 400 days on returning visits; overwritten on new valid `?ref=` visit (last-click wins). |
| `knzin_ref_backup` | `window.localStorage` | Indefinite until explicitly cleared | Automatically re-hydrates `knzin_ref` cookie if browser cookies are cleared while `localStorage` remains intact. |

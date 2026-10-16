# 05 — Backend & Database Schema: KNZiN Universal Simple App (`@Prof.Ali` Edition)

**Project:** KNZiN (`كنزين`)  
**Feature Scope:** `universal-simple-app` (`017-universal-simple-app`)  
**Storage Engine:** MySQL 8.0 / MariaDB 10.6+ (InnoDB, `utf8mb4_unicode_ci`) via Laravel 11 Eloquent (`UUID` Primary Keys on Core Entities)  
**Date:** 2026-10-15

---

## 1. Brownfield Entity-Relationship Diagram (Mermaid `erDiagram`)

This schema extends the existing KNZiN tables (`users`, `courses`, `course_parts`, `orders`, `order_items`, `course_entitlements`, `draws`, `prizes`, `draw_winners`, `tickets`, `referral_attributions`, `affiliate_profiles`, `affiliate_ledger_entries`, `affiliate_payouts`) without duplicating tables or setting any default country:

```mermaid
erDiagram
    USERS ||--o{ USERS : "refers (referred_by_user_id)"
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ COURSE_ENTITLEMENTS : "owns"
    USERS ||--o{ TICKETS : "holds"
    USERS ||--o| AFFILIATE_PROFILES : "configures"
    USERS ||--o{ REFERRAL_ATTRIBUTIONS : "earns from (referrer_user_id)"
    USERS ||--o{ AFFILIATE_LEDGER_ENTRIES : "subledger"
    USERS ||--o{ AFFILIATE_PAYOUTS : "withdraws"

    COURSES ||--|{ COURSE_PARTS : "contains (6 parts)"
    COURSES ||--o{ ORDER_ITEMS : "purchased in"
    COURSE_PARTS ||--o{ ORDER_ITEMS : "purchased in"
    COURSES ||--o{ COURSE_ENTITLEMENTS : "unlocked by"

    DRAWS ||--|{ PRIZES : "awards (USD cash)"
    DRAWS ||--o| DRAW_WINNERS : "concludes with"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ TICKETS : "mints (when order_purchase)"
    ORDERS ||--o| REFERRAL_ATTRIBUTIONS : "attributed to"
    ORDERS ||--o{ AFFILIATE_LEDGER_ENTRIES : "credits 40% commission"

    USERS {
        uuid id PK "CHAR(36)"
        string email UK
        string learner_code UK "LRN-XXXXXX"
        string display_name
        char country_code "Nullable CHAR(2) NULL DEFAULT NULL (flag icon only, no default country)"
        uuid referred_by_user_id FK "Nullable -> users.id"
        int referral_signup_count "Verified referred registrations"
        int referral_bonus_tickets_awarded "Minted 3-signup bonus tickets"
        json interest_answers_json "Nullable 1-time 2-question answers"
        timestamp interest_quiz_completed_at "Nullable (Answered or Skipped)"
        timestamps created_at_updated_at
    }

    COURSES {
        uuid id PK "CHAR(36)"
        string slug UK
        string title_ar
        string title_en
        text description_ar
        text description_en
        bigint bundle_price_cents "Default 1000 ($10.00)"
        bigint compare_at_price_cents "Default 1200 ($12.00 strikethrough)"
        int bundle_promotional_tickets "Default 12"
        int compare_at_tickets "Default 6 (strikethrough)"
        int sales_base_count "Default 2397"
        string display_price_label "Default $10"
        boolean is_active
        timestamps created_at_updated_at
    }

    COURSE_PARTS {
        uuid id PK "CHAR(36)"
        uuid course_id FK
        int part_number "1..6"
        string title_ar
        string title_en
        bigint part_price_cents "Default 200 ($2.00)"
        int part_promotional_tickets "Default 1"
        string display_price_label "Default $2"
        json resource_types "e.g. ['pdf','audio','video']"
        string pdf_url "Nullable signed PDF path/URL"
        string audio_url "Nullable signed MP3/AAC path/URL"
        string video_url "Nullable private YouTube embed URL"
        boolean is_active
        timestamps created_at_updated_at
    }

    DRAWS {
        uuid id PK "CHAR(36)"
        enum tier "hourly, daily, weekly, monthly"
        string title_ar
        string title_en
        enum status "upcoming, active, locked, completed"
        datetime starts_at
        datetime ends_at
        string broadcast_url "Nullable YouTube Live URL"
        timestamps created_at_updated_at
    }

    PRIZES {
        uuid id PK "CHAR(36)"
        uuid draw_id FK
        string title_ar
        string title_en
        string category "cash"
        bigint valuation_usd_cents "10000000 ($100k), 3000000 ($30k), 600000 ($6k)"
        timestamps created_at_updated_at
    }

    ORDERS {
        uuid id PK "CHAR(36)"
        uuid user_id FK
        bigint total_amount_cents "200 ($2) or 1000 ($10)"
        int promotional_tickets_granted "1 or 12"
        string status "pending, completed, refunded"
        string tickets_status "pending, completed"
        timestamps created_at_updated_at
    }

    TICKETS {
        uuid id PK "CHAR(36)"
        uuid user_id FK
        uuid order_id FK "Nullable (null when referral_signup_bonus)"
        bigint order_item_id FK "Nullable"
        int order_ticket_index "1..12"
        string source_type "order_purchase, referral_signup_bonus"
        string source_reference UK "Nullable e.g. signup_bonus_{userId}_batch_{n}"
        string serial_number UK "KNZ-YY-XXXX-YYYY"
        timestamp issued_at
        timestamps created_at_updated_at
    }

    REFERRAL_ATTRIBUTIONS {
        bigint id PK
        uuid order_id FK UK
        uuid referrer_user_id FK
        uuid buyer_user_id FK
        string referral_code
        int commission_rate_bps "Default 4000 (40%)"
        timestamps created_at_updated_at
    }

    AFFILIATE_LEDGER_ENTRIES {
        bigint id PK
        uuid user_id FK
        uuid order_id FK "Nullable"
        bigint payout_id FK "Nullable"
        string entry_type "sales_commission, payout_debit, reversal_debit, reversal_credit"
        bigint amount_cents "80 ($0.80) or 400 ($4.00)"
        string currency "USD"
        string status "available, cleared, pending, cancelled"
        string idempotency_key UK
        timestamps created_at_updated_at
    }

    AFFILIATE_PAYOUTS {
        bigint id PK
        string payout_number UK
        uuid user_id FK
        bigint amount_cents "Min 1500 ($15.00)"
        bigint threshold_cents_at_request "1500 ($15.00)"
        string payout_method "mastercard, western_union, usdt"
        text recipient_details "Encrypted JSON"
        string status "requested, processing, completed, rejected"
        timestamps created_at_updated_at
    }
```

---

## 2. Additive Brownfield Migration Specifications

### 2.1 `courses` & `course_parts` Enhancements
```sql
ALTER TABLE courses
  MODIFY COLUMN bundle_promotional_tickets INT UNSIGNED NOT NULL DEFAULT 12,
  ADD COLUMN compare_at_price_cents BIGINT UNSIGNED NOT NULL DEFAULT 1200 AFTER bundle_price_cents,
  ADD COLUMN compare_at_tickets INT UNSIGNED NOT NULL DEFAULT 6 AFTER bundle_promotional_tickets,
  ADD COLUMN sales_base_count INT UNSIGNED NOT NULL DEFAULT 2397 AFTER is_active;

ALTER TABLE course_parts
  ADD COLUMN audio_url VARCHAR(500) NULL AFTER pdf_url,
  ADD COLUMN audio_title_ar VARCHAR(150) NULL AFTER pdf_title_en,
  ADD COLUMN audio_title_en VARCHAR(150) NULL AFTER audio_title_ar;
```
- **Smart Sales Formula:** `smart_sales_count = courses.sales_base_count + COUNT(completed order_items for course)`.
- **Pricing & Bundle Defaults:**
  - Single Part: `part_price_cents = 200` (`$2.00`), `part_promotional_tickets = 1`, `display_price_label = '$2'`.
  - Full 6-Part Bundle: `bundle_price_cents = 1000` (`$10.00`), `compare_at_price_cents = 1200` (`$12.00` strikethrough), `bundle_promotional_tickets = 12`, `compare_at_tickets = 6` (`6` tickets strikethrough), `display_price_label = '$10'`.

### 2.2 `draws` & `prizes` Cash-Only Tier Expansion
```sql
ALTER TABLE draws
  MODIFY COLUMN tier ENUM('hourly', 'daily', 'weekly', 'monthly') NOT NULL;
```
- **Active Seeded Cash Draws (via `draws` + `prizes` tables):**
  1. **Monthly (`tier = 'monthly'`):** `prizes.category = 'cash'`, `prizes.valuation_usd_cents = 10000000` (`$100,000`), `display_iqd_label = null`.
  2. **Weekly (`tier = 'weekly'`):** `prizes.category = 'cash'`, `prizes.valuation_usd_cents = 3000000` (`$30,000`), `display_iqd_label = null`.
  3. **Daily (`tier = 'daily'`):** `prizes.category = 'cash'`, `prizes.valuation_usd_cents = 600000` (`$6,000`), `display_iqd_label = null`.

### 2.3 `users` & `tickets` Country-Agnostic & Referral Signup Bonus Support
`users.country_code` is strictly nullable (`CHAR(2) NULL DEFAULT NULL`) with **no default country**. Because `tickets.order_id` was originally created as `NOT NULL` (`foreignUuid('order_id')->constrained('orders')`), minting an Invite Bonus Ticket for every `3` verified signups (where no purchase order exists) requires making `order_id` nullable and adding `source_type` + `source_reference`:
```sql
ALTER TABLE users
  ADD COLUMN country_code CHAR(2) NULL DEFAULT NULL AFTER avatar_url,
  ADD COLUMN referred_by_user_id CHAR(36) NULL AFTER learner_code,
  ADD COLUMN referral_signup_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER referred_by_user_id,
  ADD COLUMN referral_bonus_tickets_awarded INT UNSIGNED NOT NULL DEFAULT 0 AFTER referral_signup_count,
  ADD COLUMN interest_answers_json JSON NULL,
  ADD COLUMN interest_quiz_completed_at TIMESTAMP NULL,
  ADD CONSTRAINT fk_users_referred_by FOREIGN KEY (referred_by_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE tickets
  MODIFY COLUMN order_id CHAR(36) NULL,
  ADD COLUMN source_type VARCHAR(32) NOT NULL DEFAULT 'order_purchase' AFTER order_ticket_index,
  ADD COLUMN source_reference VARCHAR(128) NULL AFTER source_type,
  ADD UNIQUE INDEX uq_tickets_source_reference (source_reference);
```

### 2.4 Affiliate & Payout Configuration (`backend/config/knzin.php` & `platform_settings`)
- `knzin.affiliate.commission_rate_bps = 4000` (`40.00%`)
- `knzin.affiliate.payout_min_cents = 1500` (`$15.00`)
- `knzin.affiliate.maturation_hours = 0` (Instant availability: `status = 'available'`, `matures_at = now()`)
- `knzin.affiliate.cookie_duration_days = 30`
- `knzin.affiliate.signups_per_bonus_ticket = 3`
- `referral_attributions.commission_rate_bps` default updated from `2500` to `4000`.

---

## 3. Indexing Strategy

| Table | Index Name | Columns | Purpose |
| :--- | :--- | :--- | :--- |
| `courses` | `idx_courses_active_created` | `(is_active, created_at)` | Fast `الأحدث` (Newest) first-20 catalog query |
| `order_items` | `idx_order_items_course` | `(course_id, order_id)` | Fast `الأكثر شراءً` (Best-selling) & Smart Sales Counter aggregation |
| `draws` | `idx_draws_status_tier` | `(status, tier)` | Sub-5ms lookup for the 3 active Cash Countdown cards |
| `users` | `idx_users_referred_by` | `(referred_by_user_id)` | Counting verified referred signups (`every 3 signups = 1 ticket`) |
| `affiliate_ledger_entries` | `idx_aff_ledger_user_type_created` | `(user_id, entry_type, created_at)` | Weekly Top 5 Promoters leaderboard & instant USD balance sum |
| `tickets` | `idx_tickets_user_issued` | `(user_id, issued_at)` | Fast `/[locale]/draws` and header ticket wallet lookup |

---

## 4. Cascade, Idempotency & Data Integrity Rules

1. **Order-to-Commission Uniqueness:** `affiliate_ledger_entries.idempotency_key` (`"order_commission_{$order->id}"`) and `referral_attributions.order_id` (`UNIQUE`) guarantee that retrying a payment webhook never credits the `40%` commission twice.
2. **3-Signup Bonus Ticket Idempotency:** Inside a DB transaction locking the referrer's `users` row (`lockForUpdate()`), `expectedBonus = intdiv($referrer->referral_signup_count, 3)`. For each batch `$b` from `$referrer->referral_bonus_tickets_awarded + 1` to `$expectedBonus`, `TicketMintingService::mintReferralSignupBonusTicket()` inserts a `Ticket` with `order_id = null`, `source_type = 'referral_signup_bonus'`, and `source_reference = "signup_bonus_{$referrer->id}_batch_{$b}"` (`UNIQUE`).
3. **Append-Only Financial Ledger:** `AffiliateLedgerEntry` enforces immutability on `amount_cents`, `currency`, and `idempotency_key`, using compensating `reversal_debit` / `reversal_credit` entries for refunds or rejected payouts.

# Data Model & Brownfield Schema Reference (`017-universal-simple-app`)

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/017-universal-simple-app/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/017-universal-simple-app/plan.md) | [tasks.md](file:///d:/Work%20Projects/Knzin%20Project/specs/017-universal-simple-app/tasks.md)

---

## 1. Brownfield Primary Key & Foreign Key Invariants
- Every primary table in KNZiN (`users`, `courses`, `course_parts`, `orders`, `order_items`, `tickets`, `draws`, `prizes`, `referral_attributions`, `affiliate_ledger_entries`, `affiliate_payouts`) uses **UUID (`CHAR(36)`)** primary keys (`$table->uuid('id')->primary()`).
- Never use `foreignId()` (`BIGINT`) for foreign keys pointing to these tables; always use `foreignUuid()`.

---

## 2. Migration 1 (`T001`): `2026_10_15_000001_add_universal_catalog_and_media_columns.php`

### 2.1 `courses` Table Additions
| Column | Type | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `sales_base_count` | `UNSIGNED INTEGER` | `2397` | Base FOMO purchase counter (`smart_sales_count = sales_base_count + paid_orders_count`) |
| `compare_at_price_cents` | `UNSIGNED INTEGER` | `1200` | Strikethrough anchor price (`$12.00`) compared against `bundle_price_cents` (`1000` = `$10.00`) |
| `compare_at_tickets` | `UNSIGNED INTEGER` | `5` | Strikethrough base tickets (`5`) compared against `bundle_promotional_tickets` (`6`) |
| `short_description_ar` | `VARCHAR(280) NULL` | `NULL` | Concise 2-line Arabic card description |
| `short_description_en` | `VARCHAR(280) NULL` | `NULL` | Concise 2-line English card description |

### 2.2 `course_parts` Table Additions
| Column | Type | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `pdf_url` | `VARCHAR(500) NULL` | `NULL` | Post-purchase downloadable PDF file URL (`[📥 تحميل ملف الكورس (PDF)]`) |
| `audio_url` | `VARCHAR(500) NULL` | `NULL` | Post-purchase built-in MP3/AAC stream URL (`[🎧 مشغل صوتي مدمج (MP3/AAC)]`) |
| `audio_title_ar` | `VARCHAR(255) NULL` | `NULL` | Arabic title for the built-in audio player |
| `audio_title_en` | `VARCHAR(255) NULL` | `NULL` | English title for the built-in audio player |
| `video_url` | `VARCHAR(500) NULL` | `NULL` | Optional private YouTube embed URL (`[📺 مساحة مجهزة لفيديو يوتيوب خاص مستقبلاً]`) |
| `preview_summary_ar` | `TEXT NULL` | `NULL` | Arabic part overview before purchase |
| `preview_summary_en` | `TEXT NULL` | `NULL` | English part overview before purchase |

---

## 3. Migration 2 (`T002`): `2026_10_15_000002_add_interest_quiz_and_nullable_order_tickets.php`

### 3.1 `users` Table Additions
| Column | Type | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `country_code` | `CHAR(2) NULL` | `NULL` | Optional 2-letter ISO flag code only (zero default country, zero country names) |
| `interest_answers_json` | `JSON NULL` | `NULL` | Stores the 1-time 2-question post-purchase interest answers |
| `interest_quiz_completed_at` | `TIMESTAMP NULL` | `NULL` | Set when user answers or clicks `[تخطي ⏭️]` (Skip) so modal never re-triggers |

### 3.2 `tickets` Table Additions & Nullability
| Column | Type | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `order_id` | `CHAR(36) NULL` | `NULL` | Changed to `nullable()` so 3-signup referral bonus tickets can be minted without an order |
| `order_ticket_index` | `UNSIGNED INTEGER NULL` | `NULL` | Changed to `nullable()` for non-order bonus tickets |
| `source_type` | `VARCHAR(32)` | `'course_purchase'` | `'course_purchase'` (`تذكرة مرفقة مع كورس`) or `'referral_signup_bonus'` (`تذكرة مكافأة دعوة`) |
| `source_reference` | `VARCHAR(64) NULL UNIQUE` | `NULL` | Idempotency key (`"signup_bonus_{$referrer->id}_batch_{$b}"`) preventing duplicate bonus tickets |

### 3.3 `draws` Table Tier Support
- Ensure `draws.tier` supports `'monthly'` (`$100,000`), `'weekly'` (`$30,000`), and `'daily'` (`$6,000`) across both SQLite and MySQL/MariaDB.

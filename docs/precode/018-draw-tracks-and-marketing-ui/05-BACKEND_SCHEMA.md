# 05 — Backend Schema & ERD (`018-draw-tracks-and-marketing-ui`)

## 1. Entity-Relationship Diagram (Mermaid ERD)

```mermaid
erDiagram
    USERS ||--o{ TICKETS : "holds (real or admin_reserve)"
    ORDERS ||--o{ TICKETS : "mints on settlement (nullable for admin_reserve)"
    COURSES ||--o{ ORDERS : "6 parts ($2 -> 1 ticket each; $10 bundle -> 12 tickets)"
    DRAWS ||--o| DRAW_WINNERS : "concludes with"
    TICKETS ||--o{ DRAW_WINNERS : "re-selectable across unlimited draws"
    USERS ||--o| AFFILIATE_PROFILES : "promotes for 40% share"
    AFFILIATE_PROFILES ||--o{ AFFILIATE_PAYOUTS : "requests manual payout / zero-balance"

    COURSES {
        bigint id PK
        string slug UK
        integer price_cents "Default 1000 ($10.00)"
        integer part_price_cents "Default 200 ($2.00)"
        integer total_parts "Default 6"
        integer bundle_promotional_tickets "Updated from 15 -> 12"
        integer part_promotional_tickets "Default 1"
    }

    DRAWS {
        bigint id PK
        string title_ar
        string title_en
        string cadence "daily | weekly | monthly"
        string prize_title_ar
        string prize_title_en
        decimal prize_value_usd "6000.00 | 30000.00 | 100000.00"
        datetime draw_date
        string status "scheduled | active | locked | completed"
        string stream_url "nullable (replaced by 3-Track Arena)"
    }

    DRAW_WINNERS {
        bigint id PK
        bigint draw_id FK, UK "1 winner record per draw"
        bigint ticket_id FK "nullable, NO unique constraint"
        bigint user_id FK "nullable"
        string winning_ticket_serial "e.g., #KNZ-ADM-0042 (NON-UNIQUE: unlimited re-selection)"
        string selection_mode "targeted | random_real (NEW)"
        string winner_display_name
        string winner_governorate "nullable, default '' (empty string)"
        string proof_video_url "nullable"
        datetime published_at
    }

    TICKETS {
        bigint id PK
        string serial_number UK "e.g., #KNZ-88412 or #KNZ-ADM-0042"
        bigint user_id FK "Learner ID or System Admin ID"
        bigint order_id FK "nullable (NULL for admin_reserve)"
        string source_type "course_bundle | course_part | admin_reserve"
        string status "active | voided (NEVER locked after winning)"
        datetime expires_at "nullable (NULL for admin_reserve)"
    }

    AFFILIATE_PROFILES {
        bigint id PK
        bigint user_id FK, UK
        string referral_code UK
        integer available_balance_cents "Zeroed on manual settlement"
        integer total_earned_cents "40% promoter cumulative share"
        integer total_paid_cents "Cumulative settled payouts"
    }

    AFFILIATE_PAYOUTS {
        bigint id PK
        bigint user_id FK
        integer amount_cents
        string status "pending | paid | rejected"
        string payment_method "western_union | manual_contact | zaincash"
        json destination_details "full_name, whatsapp_phone, transfer_note"
        string receipt_path "nullable (optional for 1-click manual zeroing)"
        string transaction_reference "nullable (optional)"
        bigint processed_by_admin_id FK "nullable"
        datetime processed_at "nullable"
    }

    PLATFORM_SETTINGS {
        bigint id PK
        string setting_key UK "landing.* CMS keys"
        string setting_group "landing"
        json setting_value "Overwritten with official KNZiN Hook & 12-ticket copy"
    }
```

---

## 2. Forward & Rollback Migration Blueprint

### Migration File
`backend/database/migrations/2026_10_15_000001_update_draw_winners_courses_and_tickets_for_draw_tracks.php`

### Schema Changes (`up()`)
1. **`courses` table (`12` Tickets for Full 6-Part Course vs `1` Ticket per Part)**:
   - Modify `bundle_promotional_tickets` column default from `15` to `12` (`->default(12)->change()`).
   - Ensure `part_promotional_tickets` defaults to `1` and `total_parts` defaults to `6`.
   - Backfill existing rows in `courses` where `bundle_promotional_tickets = 15` to `12`.
2. **`draw_winners` table (Unlimited Ticket Re-Selection + Triggered vs. Auto Separation)**:
   - Drop unique index `uq_draw_winners_serial` on `winning_ticket_serial` (originally created in `2026_09_30_000001_enforce_financial_and_draw_invariants.php`) and replace with a standard non-unique index `idx_draw_winners_serial` so any ticket can win unlimited times.
   - Add `selection_mode` (`VARCHAR(32) NOT NULL DEFAULT 'targeted'` after `winning_ticket_serial`) with index `idx_draw_winners_selection_mode` to distinguish `'targeted'` (Admin-triggered ticket) from `'random_real'` (Auto random paid learner ticket).
   - Modify `winner_governorate` to `VARCHAR(120) NULL DEFAULT ''` so no country or city name is ever required.
3. **`tickets` table (`admin_reserve` support)**:
   - Ensure `order_id` is nullable (`unsignedBigInteger('order_id')->nullable()->change()`) so the `5,000` Admin Reserve Tickets (`#KNZ-ADM-0001`..`#KNZ-ADM-5000`) can exist without fake order records.
   - Add composite index `idx_tickets_source_status` on `(source_type, status)` for fast Admin Reserve lookup and financial separation.
4. **`affiliate_payouts` table (Optional Receipt & Reference for 1-Click Balance Zeroing)**:
   - Ensure `receipt_path` (`VARCHAR(500) NULL`) and `transaction_reference` (`VARCHAR(191) NULL`) are nullable so the Admin can zero out a promoter's balance with 1 click after manual Western Union / WhatsApp transfer without being forced to upload a file.

### Rollback (`down()`)
- Revert `courses.bundle_promotional_tickets` default to `15`.
- Drop `selection_mode` and `idx_draw_winners_selection_mode` from `draw_winners`.
- Drop `idx_tickets_source_status` from `tickets`.
- Restore `winner_governorate` default and index state cleanly.

---

## 3. Authoritative Financial, Period Filtration & Daily Breakdown Query Specifications

### 3.1 Period-Filtered Gross Revenue, `40%` Distributed Commissions & `60%` Net Platform Profit (`GET /api/v1/admin/settings?period=7d|15d|30d|this_month|last_month|month|all&month=YYYY-MM`)
- **Authoritative Sources**: `orders` (`status = 'completed'`), `order_items`, `affiliate_ledger_entries` (`entry_type = 'sales_commission'` / `'payout_debit'`), and `referral_attributions`.
- **Supported Time Windows (`$startDate` .. `$endDate`)**:
  - `7d`: `now()->subDays(6)->startOfDay()` to `now()->endOfDay()` (`أسبوعي / آخر 7 أيام`)
  - `15d`: `now()->subDays(14)->startOfDay()` to `now()->endOfDay()` (`آخر 15 يوم`)
  - `30d`: `now()->subDays(29)->startOfDay()` to `now()->endOfDay()` (`آخر 30 يوم`)
  - `this_month`: `now()->startOfMonth()` to `now()->endOfMonth()` (`هذا الشهر`)
  - `last_month`: `now()->subMonthNoOverflow()->startOfMonth()` to `now()->subMonthNoOverflow()->endOfMonth()` (`الشهر السابق`)
  - `month` (`?month=YYYY-MM`): Start and end of the requested calendar month (`اختيار شهر محدد: الشهر الأول، الشهر الثاني...`)
  - `all`: Unbounded (`كل الأوقات`)
- **Metrics Computed for Selected Period**:
  - `gross_course_revenue_cents`: `SUM(orders.total_amount_cents)` where `orders.status = 'completed'` inside `[startDate, endDate]`.
  - `full_bundle_sales_count` & `full_bundle_revenue_cents`: Completed orders for full 6-part bundles (`$10.00` / `12` tickets each).
  - `single_part_sales_count` & `single_part_revenue_cents`: Completed orders for individual course parts (`$2.00` / `1` ticket each).
  - `paid_learner_tickets_count`: `COUNT(tickets.id)` where `source_type != 'admin_reserve'` inside `[startDate, endDate]`.
  - `direct_sales_revenue_cents`: Completed orders without an active referral attribution (`100%` retained by platform).
  - `affiliate_referred_revenue_cents`: Completed orders with a referral attribution (`60%` retained by platform, `40%` distributed to promoter).
  - `promoter_share_40_percent_cents` (`مجموع النسب اللي اتوزعت للمروجين — النفقات`): `SUM(affiliate_ledger_entries.amount_cents)` where `entry_type = 'sales_commission'` inside `[startDate, endDate]`.
  - `benefited_promoters_count` (`عدد المروجين المستفيدين`): `COUNT(DISTINCT user_id)` from `sales_commission` entries in `[startDate, endDate]`.
  - `promoter_paid_cents` (`المدفوع والمصفر للمروجين`) & `promoter_unpaid_cents` (`المتاح للسحب`).
  - `net_platform_profit_cents` (`مجموع أرباحنا الصافية`): `gross_course_revenue_cents - promoter_share_40_percent_cents` (`100%` of direct sales + `60%` of promoter-referred sales).
  - `daily_series` (`التغير اليومي للأرباح والنسب الموزعة يوماً بيوم`): Grouped by `DATE(orders.created_at)` across `[startDate, endDate]`, returning `{ date, orders_count, gross_sales_cents, promoter_commission_40_cents, net_platform_profit_cents }` so the Admin sees how numbers change day-by-day inside any selected week, 15-day, 30-day, or monthly filter.

### 3.2 Triggered vs. Auto Random Winners Analytics
- `triggered_winners_count` & `triggered_winners_prize_total_usd` (`selection_mode = 'targeted'`).
- `auto_random_winners_count` & `auto_random_winners_prize_total_usd` (`selection_mode = 'random_real'`).
- `last_10_winners_audit`: Latest `10` concluded draws ordered by `published_at DESC`, including `winning_ticket_serial`, `selection_mode`, `source_type` (`admin_reserve` vs paid learner), and `order_revenue_cents` (`orders.total_amount_cents` paid for the ticket, or `0` for `admin_reserve`).

### 3.3 3-Layer Persistent Referral Attribution (`users.referred_by_user_id` + `referral_attributions`)
- When a visitor lands with `?ref=CODE`, `SiteFrame.tsx` stores `knzin_ref` in both a 90-day cookie and `localStorage`.
- On signup or login (`AuthController`, `OtpAuthService`, `GoogleAuthService`), `users.referred_by_user_id` is permanently bound if currently `NULL`.
- On order creation (`OrderService::createOrder`), if `$data['referral_code']` is absent, the backend falls back to `$request->cookie('knzin_ref')` and then to `$user->referred_by_user_id` (`User::find($user->referred_by_user_id)?->learner_code`) so delayed purchases always credit the promoter's `40%` commission.

# 05 — Backend Schema & Data Model (`05-BACKEND_SCHEMA.md`): Cash Prize Wallet, Promotional Award Ledger & Admin-Coordinated Withdrawal (`031-cash-prize-wallet-and-withdrawal`)

## 1. Storage Engine & Driver

- **Database Engine**: MySQL 8.0+ / MariaDB 10.11 in production (SQLite in-memory/file for automated feature tests) via Laravel 12 Eloquent ORM.
- **Schema Reuse Strategy (`Reuse -> Extend`)**:
  - Reuses the existing authoritative tables (`users`, `promotional_awards`, `affiliate_ledger_entries`, `affiliate_payouts`, and `notifications`) with **zero destructive migrations**.
  - `affiliate_ledger_entries.entry_type` is defined as `VARCHAR(32)` (`string('entry_type', 32)` in `2026_10_02_000005_create_affiliate_ledger_entries_table.php`), natively supporting `'promotional_award_credit'` alongside `'sales_commission'`, `'co_prize_credit'`, `'payout_debit'`, `'reversal_debit'`, and `'reversal_credit'`.

---

## 2. Mermaid Entity-Relationship Diagram (`erDiagram`)

```mermaid
erDiagram
    USERS ||--o{ PROMOTIONAL_AWARDS : "receives_cash_or_promo_award"
    USERS ||--o{ AFFILIATE_LEDGER_ENTRIES : "holds_wallet_ledger_entries"
    USERS ||--o{ AFFILIATE_PAYOUTS : "requests_admin_withdrawal"
    AFFILIATE_PAYOUTS ||--|{ AFFILIATE_LEDGER_ENTRIES : "debits_or_reverses_ledger"
    DRAWS ||--o{ PROMOTIONAL_AWARDS : "optional_draw_reference"

    PROMOTIONAL_AWARDS {
        bigint id PK
        char_36 recipient_user_id FK
        char_36 draw_id FK
        varchar_150 award_title
        text award_details
        bigint_unsigned valuation_usd_cents
        varchar_500 reason
        char_36 awarded_by_admin_id FK
        timestamp created_at
    }

    AFFILIATE_LEDGER_ENTRIES {
        bigint id PK
        char_36 user_id FK
        char_36 order_id FK
        bigint payout_id FK
        varchar_32 entry_type
        bigint amount_cents
        char_3 currency
        varchar_24 status
        varchar_32 funding_source
        json metadata
        timestamp matures_at
        varchar_128 idempotency_key UK
        timestamp created_at
        timestamp updated_at
    }

    AFFILIATE_PAYOUTS {
        bigint id PK
        varchar_32 payout_number UK
        char_36 user_id FK
        bigint_unsigned amount_cents
        bigint_unsigned threshold_cents_at_request
        bigint_unsigned amount_iqd
        varchar_32 payout_method
        text recipient_details
        varchar_24 status
        varchar_128 admin_reference_number
        text admin_notes
        varchar_255 receipt_path
        char_64 receipt_sha256
        char_36 processed_by_admin_id FK
        timestamp processed_at
        timestamp created_at
        timestamp updated_at
    }
```

---

## 3. DDL / Table Definitions & Ledger Contract

### 3.1 Table: `promotional_awards` (`2026_10_03_000004_create_promotional_awards_table.php`)
| Column | Type | Nullable | Default | Constraints & Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `bigIncrements` | `NO` | Auto | Primary Key (`PK`) |
| `recipient_user_id` | `uuid` (`char(36)`) | `NO` | — | Foreign Key (`FK`) $\rightarrow$ `users.id` `ON DELETE RESTRICT` |
| `draw_id` | `uuid` (`char(36)`) | `YES` | `NULL` | Foreign Key (`FK`) $\rightarrow$ `draws.id` `ON DELETE RESTRICT` |
| `award_title` | `string(150)` | `NO` | — | Title of the prize/award (e.g., `"you won"`) |
| `award_details` | `text` | `YES` | `NULL` | Optional public description of the award |
| `valuation_usd_cents` | `unsignedBigInteger` | `YES` | `NULL` | Cash prize value in integer USD cents (e.g., `1000` = `$10.00 USD`) |
| `reason` | `string(500)` | `NO` | — | Administrative justification for granting the award |
| `awarded_by_admin_id` | `uuid` (`char(36)`) | `NO` | — | Foreign Key (`FK`) $\rightarrow$ `users.id` `ON DELETE RESTRICT` |
| `created_at` | `timestamp` | `NO` | `CURRENT_TIMESTAMP` | Award grant timestamp |

### 3.2 Table: `affiliate_ledger_entries` (`2026_10_02_000005_create_affiliate_ledger_entries_table.php`)
When `promotional_awards.valuation_usd_cents > 0`, `PromotionalAwardService` writes:
- `user_id`: `$award->recipient_user_id`
- `order_id`: `null`
- `payout_id`: `null`
- `entry_type`: `'promotional_award_credit'`
- `amount_cents`: `(int) $award->valuation_usd_cents` (positive integer cents, e.g., `1000`)
- `currency`: `'USD'`
- `status`: `'available'` (immediately available for withdrawal)
- `funding_source`: `'marketing_pool'`
- `metadata`: `['award_id' => (string) $award->id, 'award_title' => $award->award_title, 'award_details' => $award->award_details, 'reason' => $award->reason]`
- `idempotency_key`: `"promotional_award_{$award->id}"` (`UNIQUE`)

### 3.3 Table: `affiliate_payouts` (`2026_10_02_000003_create_affiliate_payouts_table.php`)
When the user submits a withdrawal request (`POST /api/v1/affiliate/payouts/request`):
- `payout_number`: `'KNZ-PAY-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)))` (`UNIQUE`)
- `user_id`: `$user->id` (`FK` $\rightarrow$ `users.id` `ON DELETE RESTRICT`)
- `amount_cents`: Requested withdrawal amount in integer cents (e.g., `1000` for `$10.00`)
- `threshold_cents_at_request`: `100` (`$1.00`) when user holds promotional award / co-prize credits, otherwise `affiliate.payout_min_cents` (`1500`)
- `payout_method`: `'manual_contact'` | `'stripe'` | `'mastercard'` | `'western_union'` | `'zain_cash'` | `'asia_hawala'` | `'usdt'`
- `recipient_details` (`encrypted:json`): `['account_name' => ..., 'account_identifier' => ..., 'phone_number' => ..., 'notes' => ...]`
- `status`: `'requested'` $\rightarrow$ `'completed'` (settled by Admin) or `'rejected'` (reversed by Admin)

---

## 4. Indexing Strategy

1. `promotional_awards`:
   - `INDEX idx_promo_awards_recipient (recipient_user_id, created_at)` for sub-5ms lookup of a user's granted awards on `/api/v1/user/tickets`.
2. `affiliate_ledger_entries`:
   - `UNIQUE (idempotency_key)` guarantees `promotional_award_{id}` can never be credited twice, even under concurrent requests.
   - `INDEX idx_affiliate_ledger_user_status_matures (user_id, status, matures_at)` accelerates real-time wallet balance aggregation.
3. `affiliate_payouts`:
   - `UNIQUE (payout_number)` and `INDEX idx_affiliate_payouts_user_status (user_id, status)`.

---

## 5. Data Integrity & Lifecycle Rules

- **Strict Append-Only Ledger (`ImmutableLedgerException`)**: Financial figures (`amount_cents`, `entry_type`, `idempotency_key`, `user_id`) on `affiliate_ledger_entries` cannot be mutated or deleted once created.
- **Compensating Reversal on Rejection**: If an Admin rejects a withdrawal request in `/admin/payouts`, `AffiliatePayoutService::rejectPayout()` appends a new `reversal_credit` row (`+$locked->amount_cents`, `status = 'available'`), restoring the user's `$10.00` wallet balance with a complete audit trail.
- **Cascade Policy**: `ON DELETE RESTRICT` on `recipient_user_id` and `user_id` prevents orphaned financial ledger or award records.

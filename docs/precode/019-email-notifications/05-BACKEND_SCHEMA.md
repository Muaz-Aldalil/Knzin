# 05 — Backend Schema, ERD & API Contracts (`019-email-notifications`)

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ TICKETS : "holds"
    USERS ||--o{ AFFILIATE_PAYOUTS : "requests / receives"
    USERS ||--o{ AFFILIATE_LEDGER_ENTRIES : "earns"
    USERS ||--o| NOTIFICATION_PREFERENCES : "configures"
    USERS ||--o{ NOTIFICATIONS : "receives (notifiable)"
    USERS ||--o{ ADMIN_BROADCASTS : "sends (admin_user_id)"
    USERS ||--o{ ADMIN_AUDIT_LOGS : "executes (admin_user_id)"
    DRAWS ||--o{ DRAW_WINNERS : "produces"

    USERS {
        uuid id PK
        string learner_code UK "#KNZ-1001"
        string email UK
        string display_name
        string status "active | suspended"
        uuid referred_by_user_id FK
        timestamp created_at
    }

    NOTIFICATION_PREFERENCES {
        uuid id PK
        uuid user_id FK
        boolean course_announcements
        boolean prize_draw_promotions
        boolean admin_broadcasts
        timestamp unsubscribed_at
    }

    ADMIN_BROADCASTS {
        uuid id PK
        uuid admin_user_id FK
        string title_ar
        string title_en
        text body_ar
        text body_en
        string target_segment "NEW: all_learners | course_buyers | ticket_holders | active_draw_ticket_holders | affiliates"
        json channels "['in_app', 'email']"
        integer sent_count
        timestamp created_at
    }

    DRAWS {
        uuid id PK
        string tier
        string title_ar
        string title_en
        boolean is_published
        datetime starts_at
        datetime ends_at
        string status "upcoming | active | locked | completed"
    }

    TICKETS {
        uuid id PK
        string serial_number UK "#KNZ-..."
        uuid user_id FK
        uuid order_id FK
        string source_type "learner_purchase | admin_reserve | referral_bonus"
        string status "active | expired | voided | won"
    }

    AFFILIATE_PAYOUTS {
        bigint id PK
        string payout_number UK "KNZ-PAY-YYYY-XXXXXX"
        uuid user_id FK
        integer amount_cents "Authoritative USD cents"
        string status "requested | processing | completed | rejected"
        string admin_reference_number
        text rejection_reason
        text admin_notes
        timestamp processed_at
    }

    NOTIFICATIONS {
        uuid id PK "Deterministic UUIDv5"
        string type "Notification FQCN"
        string notifiable_type "App\\Models\\User"
        uuid notifiable_id FK
        json data "Bilingual payload + metadata"
        timestamp read_at
        timestamp created_at
    }

    ADMIN_AUDIT_LOGS {
        bigint id PK
        uuid correlation_id
        uuid admin_user_id FK
        string action "notification.broadcast_sent | notification.subscribers_exported"
        string target_type
        string target_id
        json after_state
        timestamp created_at
    }
```

---

## 2. Database Migration Specification

### Migration: `database/migrations/2026_03_20_100000_add_target_segment_to_admin_broadcasts_table.php`
Adds a nullable `target_segment` column (default `'all_learners'`) to `admin_broadcasts`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admin_broadcasts', function (Blueprint $table) {
            if (!Schema::hasColumn('admin_broadcasts', 'target_segment')) {
                $table->string('target_segment', 64)->default('all_learners')->after('body_en');
                $table->index(['target_segment', 'created_at'], 'admin_broadcasts_segment_created_idx');
            }
        });
    }

    public function down(): void
    {
        Schema::table('admin_broadcasts', function (Blueprint $table) {
            if (Schema::hasColumn('admin_broadcasts', 'target_segment')) {
                $table->dropIndex('admin_broadcasts_segment_created_idx');
                $table->dropColumn('target_segment');
            }
        });
    }
};
```

### `App\Models\AdminBroadcast` Updates (`backend/app/Models/AdminBroadcast.php`)
- Append `'target_segment'` to `$fillable`.

---

## 3. Notification Deterministic UUIDv5 & JSON Payload Schemas

All notifications stored in `notifications` use deterministic UUIDv5 (`Ramsey\Uuid\Uuid::uuid5(Uuid::NAMESPACE_OID, $seed)`) and the canonical bilingual JSON schema in `notifications.data`:

| Notification Class | UUIDv5 Seed (`NAMESPACE_OID`) | `category` | `action_url` | Key `metadata` Fields |
| :--- | :--- | :--- | :--- | :--- |
| `LiveDrawAlertNotification` | `"draw_15m:{$draw->id}:{$user->id}"` | `'transactional'` | `"/draws"` (`DEC-012`) | `draw_id`, `tier`, `title_en`, `ends_at`, `active_ticket_count`, `sample_serials` |
| `OrderConfirmationNotification` | `"order_confirmed:{$order->id}:{$order->user_id}"` | `'transactional'` | `"/orders/{$order->id}"` | `order_number`, `total_amount_cents`, `currency: "USD"`, `formatted_usd` |
| `TicketIssuanceNotification` | `"ticket_issuance:{$order->id}:{$order->user_id}"` | `'transactional'` | `"/tickets"` | `order_number`, `ticket_count`, `serials` |
| `WinnerKycNotification` | `"winner_kyc:{$winner->id}"` | `'transactional'` | `"/account/kyc"` | `draw_id`, `prize_id`, `winning_ticket_serial` |
| `AffiliateCommissionEarnedNotification` (**NEW — "إشعار الفرحة الفوري"**) | `"affiliate_commission_earned:{$entry->id}"` | `'transactional'` | `"/affiliate"` | `ledger_entry_id`, `order_id`, `order_number`, `commission_cents`, `commission_usd`, `available_balance_cents`, `available_balance_usd`, `currency: "USD"` |
| `AffiliatePayoutStatusNotification` (**NEW**) | `"affiliate_payout:{$payout->id}:{$eventType}"` | `'transactional'` | `"/affiliate"` | `payout_number`, `event_type` (`settled` \| `rejected` \| `manual_zeroed`), `amount_cents`, `amount_usd`, `currency: "USD"`, `admin_reference_number`, `rejection_reason` |
| `AdminBroadcastNotification` | `"broadcast:{$broadcast->id}:{$user->id}"` | `'admin_broadcasts'` | `"/notifications"` | `broadcast_id`, `target_segment` |

---

## 4. REST API Contracts (`/api/v1/admin/notifications/*`)

All routes reside inside `Route::prefix('admin')->middleware(['auth:sanctum', 'admin.principal', 'throttle:admin', 'admin.request_id', 'admin.audit_failures'])` and `Route::middleware('admin.capability:manage_platform_settings')`.

### 4.1 `POST /api/v1/admin/notifications/broadcast` (Upgraded with 5 Segments & Audit Log)
- **Request Payload**:
  ```json
  {
    "title_ar": "انطلاق السحب الأسبوعي الكبير الليلة!",
    "title_en": "Grand Weekly Draw Starts Tonight!",
    "body_ar": "تفقد تذاكرك النشطة وتابع السحب المباشر عبر صفحة السحوبات.",
    "body_en": "Check your active tickets and watch the live draw on the Draws page.",
    "target_segment": "active_draw_ticket_holders",
    "channels": ["in_app", "email"]
  }
  ```
- **Validation Rules**:
  - `title_ar`: `required|string|max:255`
  - `title_en`: `required|string|max:255`
  - `body_ar`: `required|string`
  - `body_en`: `required|string`
  - `target_segment`: `nullable|string|in:all_learners,course_buyers,ticket_holders,active_draw_ticket_holders,affiliates` (defaults to `'all_learners'` when omitted for 100% backward compatibility with `AdminBroadcastAndPreferencesTest`)
  - `channels`: `required|array|min:1`, `channels.*`: `required|string|in:in_app,email`
- **Response (`201 Created`)**:
  ```json
  {
    "status": "success",
    "data": {
      "broadcast_id": "9c8e4b12-3f4a-4e2b-8a1c-7d6e5f4a3b2c",
      "sent_count": 148,
      "target_segment": "active_draw_ticket_holders",
      "channels": ["in_app", "email"]
    }
  }
  ```

### 4.2 `GET /api/v1/admin/notifications/broadcasts` (Paginated Broadcast History)
- **Response (`200 OK`)**:
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "9c8e4b12-3f4a-4e2b-8a1c-7d6e5f4a3b2c",
        "title_ar": "انطلاق السحب الأسبوعي الكبير الليلة!",
        "title_en": "Grand Weekly Draw Starts Tonight!",
        "body_ar": "تفقد تذاكرك النشطة وتابع السحب المباشر عبر صفحة السحوبات.",
        "body_en": "Check your active tickets and watch the live draw on the Draws page.",
        "target_segment": "active_draw_ticket_holders",
        "channels": ["in_app", "email"],
        "sent_count": 148,
        "admin_email": "platformadmin@example.com",
        "created_at": "2026-10-17T15:00:00.000000Z"
      }
    ],
    "meta": {
      "current_page": 1,
      "last_page": 1,
      "per_page": 20,
      "total": 1
    }
  }
  ```

### 4.3 `GET /api/v1/admin/notifications/subscribers` (Paginated Directory & Segment KPIs)
- **Query Parameters**:
  - `segment`: `all_learners` (default) | `course_buyers` | `ticket_holders` | `active_draw_ticket_holders` | `affiliates`
  - `search`: optional string matching `email`, `display_name`, or `learner_code`
  - `per_page`: integer `10..100` (default `20`)
  - `page`: integer `>= 1`
- **Response (`200 OK`)**:
  ```json
  {
    "status": "success",
    "data": {
      "subscribers": [
        {
          "id": "3f4a4e2b-8a1c-7d6e-5f4a-3b2c9c8e4b12",
          "learner_code": "#KNZ-1042",
          "email": "learner@example.com",
          "display_name": "أحمد محمد",
          "status": "active",
          "marketing_subscribed": true,
          "active_tickets_count": 12,
          "total_tickets_count": 14,
          "completed_orders_count": 2,
          "total_spent_cents": 1200,
          "total_spent_usd": "12.00",
          "is_affiliate": true,
          "created_at": "2026-03-10T14:22:00.000000Z"
        }
      ],
      "segment_counts": {
        "all_learners": 320,
        "course_buyers": 185,
        "ticket_holders": 190,
        "active_draw_ticket_holders": 148,
        "affiliates": 44
      },
      "meta": {
        "current_page": 1,
        "last_page": 8,
        "per_page": 20,
        "total": 148,
        "segment": "active_draw_ticket_holders"
      }
    }
  }
  ```

### 4.4 `GET /api/v1/admin/notifications/subscribers/export` (Streamed UTF-8 BOM CSV)
- **Query Parameters**: `segment` (`all_learners` | `course_buyers` | `ticket_holders` | `active_draw_ticket_holders` | `affiliates`), `search` (optional)
- **Headers**:
  - `Content-Type: text/csv; charset=UTF-8`
  - `Content-Disposition: attachment; filename="knzin-subscribers-{segment}-{YYYY-MM-DD}.csv"`
- **CSV Structure**:
  - Begins with 3-byte UTF-8 BOM (`\xEF\xBB\xBF`).
  - Header Row: `learner_code,email,display_name,status,marketing_subscribed,active_tickets_count,completed_orders_count,total_spent_usd,registered_at`
  - Every string cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` is prefixed with `'` to neutralize spreadsheet formula injection.

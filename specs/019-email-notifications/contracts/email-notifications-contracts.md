# Phase 1 Contracts: Email Automation, Transactional Notifications & Marketing Broadcast List (`019-email-notifications`)

**Date**: 2026-10-17  
**Branch**: `019-email-notifications`

---

## 1. Console Command Contract: `notifications:evaluate-draw-alerts`

- **Class**: `App\Console\Commands\EvaluateDrawAlertsCommand`
- **Signature**: `notifications:evaluate-draw-alerts`
- **Schedule (`backend/routes/console.php`)**:
  ```php
  Schedule::command('notifications:evaluate-draw-alerts')->everyFiveMinutes()->withoutOverlapping(5);
  ```
- **Execution Contract**:
  1. Queries `Draw::query()->where('is_published', true)->whereIn('status', ['upcoming', 'active'])->whereBetween('ends_at', [$now, $windowEnd])->get()`.
  2. Streams active users (`status = 'active'`) who have not opted out of `prize_draw_promotions` (`NotificationPreference`) and who hold at least one ticket with `tickets.status = 'active'` and `source_type != 'admin_reserve'` via `chunkById(250)`.
  3. Checks deterministic UUIDv5 `"draw_15m:{$draw->id}:{$user->id}"` against `notifications.id` and dispatches `LiveDrawAlertNotification($draw, $user, $activeCount, $sampleSerials)` (`database` + `mail`) with action URL `/draws` (`DEC-012`).
  4. Returns exit code `0`.

---

## 2. Admin Broadcast & Subscriber REST API Contracts (`/api/v1/admin/notifications/*`)

All routes are guarded by `['auth:sanctum', 'admin.principal', 'throttle:admin', 'admin.request_id', 'admin.audit_failures', 'admin.capability:manage_platform_settings']`.

### 2.1 `POST /api/v1/admin/notifications/broadcast`
- **Request Body Schema**:
  ```json
  {
    "title_ar": "string (required, max:255)",
    "title_en": "string (required, max:255)",
    "body_ar": "string (required)",
    "body_en": "string (required)",
    "target_segment": "all_learners|course_buyers|ticket_holders|active_draw_ticket_holders|affiliates (optional, default: all_learners)",
    "channels": ["in_app", "email"]
  }
  ```
- **Response (`201 Created`)**:
  ```json
  {
    "status": "success",
    "data": {
      "broadcast_id": "uuid",
      "sent_count": 148,
      "target_segment": "active_draw_ticket_holders",
      "channels": ["in_app", "email"]
    }
  }
  ```

### 2.2 `GET /api/v1/admin/notifications/broadcasts`
- **Query Parameters**: `per_page` (`10..100`, default `20`), `page` (`>= 1`)
- **Response (`200 OK`)**:
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "uuid",
        "title_ar": "تحديث منصة كنزين السنوي",
        "title_en": "Annual KNZiN Platform Update",
        "body_ar": "...",
        "body_en": "...",
        "target_segment": "all_learners",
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

### 2.3 `GET /api/v1/admin/notifications/subscribers`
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
          "id": "uuid",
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

### 2.4 `GET /api/v1/admin/notifications/subscribers/export`
- **Query Parameters**:
  - `segment`: `all_learners` (default) | `course_buyers` | `ticket_holders` | `active_draw_ticket_holders` | `affiliates`
  - `search`: optional string
- **Response (`200 OK` Streamed CSV)**:
  - `Content-Type: text/csv; charset=UTF-8`
  - `Content-Disposition: attachment; filename="knzin-subscribers-{segment}-{YYYY-MM-DD}.csv"`
  - First 3 bytes: `\xEF\xBB\xBF` (UTF-8 BOM)
  - Columns: `learner_code,email,display_name,status,marketing_subscribed,active_tickets_count,completed_orders_count,total_spent_usd,registered_at`
  - Sanitization: Any string cell whose first character is in `['=', '+', '-', '@', "\t", "\r"]` is prefixed with `'`.
  - Audit Log: Records `action = 'notification.subscribers_exported'` in `admin_audit_logs`.

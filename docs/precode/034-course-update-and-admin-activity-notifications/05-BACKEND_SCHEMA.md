# 05 — Backend Schema, Data Contracts & ERD (`034`)

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ NOTIFICATIONS : "receives (notifiable_id)"
    USERS ||--o| NOTIFICATION_PREFERENCES : "configures"
    USERS ||--o{ ADMIN_CAPABILITIES : "holds"
    USERS ||--o{ COURSE_ENTITLEMENTS : "owns"
    USERS ||--o{ ORDERS : "places"
    COURSES ||--o{ COURSE_PARTS : "contains"
    COURSES ||--o{ COURSE_ENTITLEMENTS : "grants access to"
    COURSES ||--o{ ORDER_ITEMS : "purchased via"

    COURSES {
        uuid id PK
        string slug
        string title_ar
        string title_en
        int bundle_price_cents
        int compare_at_price_cents
        int bundle_promotional_tickets
        int content_version
        boolean is_active
    }

    NOTIFICATIONS {
        uuid id PK "Deterministic UUIDv5"
        string type "Notification Class FQCN"
        string notifiable_type "App\Models\User"
        uuid notifiable_id FK
        json data "category, title_ar/en, body_ar/en, metadata"
        timestamp read_at
        timestamp created_at
    }
```

## 2. Notification JSON Payload Schemas (`notifications.data`)

### 2.1 Learner & Admin `My Activity` Payload (`CourseContentUpdatedNotification`)
Stored with `category = 'course_updates'` (appears in **My Activity / نشاطي كمتعلم** because `NotificationController` scopes `learner` to `category NOT IN ('admin_sales', 'admin_ops')`):
```json
{
  "category": "course_updates",
  "title_ar": "تحديث في دورة: التفصيل المتقدم للسيارات وحماية النانو سيراميك",
  "title_en": "Course Updated: Advanced Auto Detailing & Nano-Ceramic Protection",
  "body_ar": "تم تحديث سعر وتفاصيل وأجزاء الدورة (السعر الحالي: $13.00 بدلاً من $17.00 • 5 أجزاء). قم بتحديث المحتوى لاستعراض أحدث التغييرات.",
  "body_en": "Course price, details, and parts have been updated (Current bundle: $13.00 instead of $17.00 • 5 parts). Refresh to view the latest changes.",
  "action_type": "refresh_course",
  "action_url": "/courses/auto-detailing-nano-ceramic",
  "entity_type": "course",
  "entity_id": "uuid-of-course",
  "metadata": {
    "course_slug": "auto-detailing-nano-ceramic",
    "slug": "auto-detailing-nano-ceramic",
    "content_version": 2,
    "change_type": "price_and_details_updated",
    "total_amount_cents": 1300,
    "compare_at_price_cents": 1700,
    "bundle_promotional_tickets": 12,
    "parts_count": 5
  }
}
```

### 2.2 Admin Operational Payload (`AdminCourseActivityNotification`)
Stored with `category = 'admin_ops'` (appears in **Admin & Sales / الإدارة والمبيعات** because `NotificationController` scopes `admin` to `category IN ('admin_sales', 'admin_ops')`):
```json
{
  "category": "admin_ops",
  "title_ar": "⚙️ نشاط إداري على دورة: التفصيل المتقدم للسيارات وحماية النانو سيراميك",
  "title_en": "⚙️ Admin Course Activity: Advanced Auto Detailing & Nano-Ceramic Protection",
  "body_ar": "قام المسؤول (Muaz) بتحديث الدورة (السعر: $13.00 • 12 تذكرة • 5 أجزاء) وتم إشعار المتعلمين.",
  "body_en": "Admin (Muaz) updated the course (Price: $13.00 • 12 tickets • 5 parts) and learners have been notified.",
  "action_type": "navigate",
  "action_url": "/admin/courses/uuid-of-course",
  "entity_type": "course",
  "entity_id": "uuid-of-course",
  "metadata": {
    "course_id": "uuid-of-course",
    "course_slug": "auto-detailing-nano-ceramic",
    "content_version": 2,
    "event_type": "course_updated",
    "actor_id": "uuid-of-admin",
    "actor_name": "Muaz",
    "total_amount_cents": 1300,
    "parts_count": 5
  }
}
```

## 3. Database Migration Requirements
- **Zero schema migrations required**: The `notifications` table (`data` JSON column) and `courses` table (`content_version` integer column) already exist and support all fields above.

# Specification Quality & Acceptance Checklist (`034`)

**Feature**: Course Update & Admin Activity Dual-Channel Notifications (`034`)  
**Spec**: [`spec.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/034-course-update-and-admin-activity-notifications/spec.md)

## 1. Functional Completeness
- [x] Course price changes (`bundle_price_cents`, `compare_at_price_cents`, `bundle_promotional_tickets`) trigger notifications.
- [x] Course detail changes (`title_*`, `description_*`, `curriculum_summary_*`, `outcomes`, `cover_image_url`, `categories`) trigger notifications.
- [x] Course part deletions (`deletePart` — both hard-delete and soft-archive), additions (`addPart`), updates (`updatePart`), restorations (`restorePart`), and reordering (`reorderParts`) trigger notifications.
- [x] Course lifecycle activity changes (`createCourse`, `toggleStatus`, `deleteCourse`) trigger Admin notifications.
- [x] Involved learners receive both in-app (`database`) and external email (`mail`) notifications.
- [x] Administrators receive notifications in **both** panels: **My Activity** (`scope=learner`, `category=course_updates`) and **Admin & Sales** (`scope=admin`, `category=admin_ops`), plus email.

## 2. Engineering & Architectural Quality
- [x] Reuses existing `CourseContentUpdatedNotification`, `NotificationController` dual-scope query architecture, and `emails.layout` Blade template.
- [x] Isolates SMTP transport errors so in-app `'database'` notifications are never lost if an external mail server fails.
- [x] Preserves deterministic UUIDv5 idempotency keys and `chunkById(250)` scalable batching.
- [x] Preserves 100% of existing sibling UI elements in `NotificationDrawer.tsx` and `NotificationItem.tsx`.

# Feature Specification: Course Update & Admin Activity Dual-Channel Notifications (`034`)

**Feature Branch**: `034-course-update-and-admin-activity-notifications`  
**Created**: 2026-10-31  
**Status**: Ready for Review  
**Pre-Coding Pillars**: [`docs/precode/034-course-update-and-admin-activity-notifications/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/034-course-update-and-admin-activity-notifications/01-PRD.md)

## 1. User Scenarios & Testing

### User Story 1 — Enrolled & Active Learners Receive In-App + Email Notifications on Price, Detail, or Part Updates (Priority: P1)
Whenever an Administrator updates a course's bundle price (`bundle_price_cents`), compare-at original price (`compare_at_price_cents`), promotional tickets (`bundle_promotional_tickets`), course details (`title_*`, `description_*`, `curriculum_summary_*`, `outcomes`, `cover_image_url`, `categories`), or course parts (`addPart`, `updatePart`, `deletePart` [both soft-archive and hard-delete], `restorePart`, `reorderParts`), all learners involved in the course (active `CourseEntitlement` or paid `Order`) and active platform learners who allow `course_updates` must receive:
1. An **in-app notification** in **My Activity** (`category = 'course_updates'`, `action_type = 'refresh_course'`) with bilingual copy describing what changed.
2. An **external email notification** (`mail` channel) rendered with `emails.layout` and a direct CTA to view the updated course.

**Acceptance Scenarios**:
1. **Given** an enrolled learner on a 6-part course, **When** the Admin changes the course price from `$10.00` to `$13.00` (with `$17.00` original price), **Then** `content_version` increments and the learner receives both an in-app and email `CourseContentUpdatedNotification` (`change_type = 'price_updated'`).
2. **Given** an enrolled learner on a 6-part course, **When** the Admin deletes one of the 6 parts (`deletePart` — whether soft-archived or hard-deleted), **Then** `content_version` increments and the learner receives both an in-app and email `CourseContentUpdatedNotification` (`change_type = 'part_deleted'`).

---

### User Story 2 — Administrator Receives Dual-Panel Notifications (`My Activity` + `Admin & Sales`) + Email on Any Course Activity (Priority: P1)
Because the Administrator has two notification panels (**My Activity** / `scope=learner` and **Admin & Sales** / `scope=admin`), whenever any course changes its activity (`createCourse`, `updateCourse`, `toggleStatus`, `deleteCourse`, `addPart`, `updatePart`, `deletePart`, `restorePart`, `reorderParts`), all active Administrators (`isProtectedOwner()` or active capability holders) must receive:
1. An operational notification (`AdminCourseActivityNotification`, `category = 'admin_ops'`, `action_url = '/admin/courses/{id}'`) in the **Admin & Sales** panel and via email.
2. A learner-view course update notification (`CourseContentUpdatedNotification`, `category = 'course_updates'`) in the **My Activity** panel so the Admin also sees the learner notification in **My Activity**.

**Acceptance Scenarios**:
1. **Given** an Admin editing a course's price/details or deleting a part, **When** the mutation commits, **Then** the Admin receives `AdminCourseActivityNotification` in `scope=admin` AND `CourseContentUpdatedNotification` in `scope=learner` (`My Activity`).
2. **Given** an Admin toggling a course's active status (`toggleStatus`) or creating/archiving a course, **Then** the Admin receives `AdminCourseActivityNotification` in `scope=admin` and `CourseContentUpdatedNotification` in `scope=learner`.

---

### User Story 3 — SMTP Fault Isolation & Instant Frontend Bell Re-Sync (Priority: P1)
1. If the external SMTP server is unreachable or throws a transport exception during synchronous or queued dispatch, the `'database'` (in-app) notification MUST still be persisted for every recipient.
2. When the Admin saves a course or mutates a part in `/admin/courses/[id]`, `/admin/courses`, or `/admin/courses/new`, React Query immediately invalidates `['notifications']` and `['notifications', 'unread-count']` so the top bar notification bell and drawer reflect the new unread counts immediately.

## 2. Success Criteria
- **SC-001**: 100% of course price, detail, part (add/edit/hard-delete/soft-archive/restore/reorder), and status mutations emit notifications to both involved/active learners and Administrators (`My Activity` + `Admin & Sales`).
- **SC-002**: Both in-app (`database`) and external email (`mail`) channels are active and verified by automated feature tests.
- **SC-003**: Zero regressions in existing `NotificationCenterTest`, `CatalogLifecycleNotificationTest`, and `NotificationDualPersonaInvariants.test.ts`.

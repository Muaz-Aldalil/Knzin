# Tasks: Course Update & Admin Activity Dual-Channel Notifications (`034`)

**Input**: Design documents from `specs/034-course-update-and-admin-activity-notifications/` and `docs/precode/034-course-update-and-admin-activity-notifications/`

## Phase 1: Backend Notification Classes & Reusable Dispatcher
- [x] **T001** [P] [US1] Extend [`backend/app/Notifications/CourseContentUpdatedNotification.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Notifications/CourseContentUpdatedNotification.php) with `$changeType` and `$changeContext` support for price updates, detail updates, part additions/edits/deletions/restorations, and status changes (both `'database'` and `'mail'` channels).
- [x] **T002** [P] [US2] Create [`backend/app/Notifications/AdminCourseActivityNotification.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Notifications/AdminCourseActivityNotification.php) (`category: 'admin_ops'`, `'database'` + `'mail'` channels) for the Admin & Sales notification panel.
- [x] **T003** [US1] [US2] [US3] Update [`backend/app/Services/Admin/AdminCourseService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/AdminCourseService.php) to:
  - Include `bundle_price_cents`, `compare_at_price_cents`, `bundle_promotional_tickets`, `category_ar`, `category_en`, and `categories` in `$hasLearnerChanges` inside `updateCourse()`.
  - Trigger `notifyEntitledLearners()` in the hard-delete branch of `deletePart()` as well as soft-archive, `addPart()`, `updatePart()`, `restorePart()`, and `reorderParts()`.
  - Dispatch dual-panel notifications to Administrators (`AdminCourseActivityNotification` on `admin_ops` + `CourseContentUpdatedNotification` on `My Activity`) and dual-channel (`database` + `mail`) notifications to involved/active learners across all course activity methods (`createCourse`, `updateCourse`, `toggleStatus`, `deleteCourse`, `addPart`, `updatePart`, `deletePart`, `restorePart`, `reorderParts`) with SMTP `try/catch` fault isolation.

## Phase 2: Frontend Deep-Link Resolution & Real-Time Bell Invalidation
- [x] **T004** [P] [US2] Update [`frontend/src/components/notifications/NotificationItem.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/notifications/NotificationItem.tsx) so `admin_ops` course notifications display localized CTA (`مراجعة الدورة في الإدارة` / `Review Course in Admin`) and navigate to `/admin/courses/{id}`.
- [x] **T005** [P] [US3] Update [`frontend/src/hooks/admin/useAdminCourses.ts`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/hooks/admin/useAdminCourses.ts) and [`frontend/src/app/[locale]/admin/courses/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/admin/courses/page.tsx) to invalidate `['notifications']` and `['notifications', 'unread-count']` after course/part mutations.

## Phase 3: Automated Verification & Regression Suite
- [x] **T006** [US1] [US2] [US3] Update [`backend/tests/Feature/AdminCourseContentNotificationTest.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/tests/Feature/AdminCourseContentNotificationTest.php) to verify price/ticket change notifications, hard-deleted part notifications, dual-panel Admin notifications (`My Activity` + `Admin & Sales`), and email + database channel delivery.
- [x] **T007** [US3] Run backend Pest/PHPUnit suite and frontend TypeScript + Node test suite to verify zero regressions.

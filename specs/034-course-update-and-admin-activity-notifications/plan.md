# Implementation Plan: Course Update & Admin Activity Dual-Channel Notifications (`034`)

**Branch**: `034-course-update-and-admin-activity-notifications` | **Date**: 2026-10-31 | **Spec**: [`spec.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/034-course-update-and-admin-activity-notifications/spec.md)

## 1. Technical Context & Root-Cause Summary
- **Backend Stack**: Laravel 12 (PHP 8.3+), `Illuminate\Notifications\Notification`, UUIDv5 deterministic notification IDs, chunked user queries (`chunkById(250)`).
- **Frontend Stack**: Next.js 15 App Router, React 19, TanStack Query v5 (`useNotifications`, `NotificationDrawer`, `NotificationItem`).
- **Root Causes Resolved**:
  1. `AdminCourseService::updateCourse()` ignored `bundle_price_cents`, `compare_at_price_cents`, `bundle_promotional_tickets`, `category_ar`, `category_en`, and `categories` when computing `$hasLearnerChanges`.
  2. `AdminCourseService::deletePart()` omitted `notifyEntitledLearners($course)` in the hard-delete (`$part->delete()`) branch.
  3. `AdminCourseService::notifyEntitledLearners()` only queried `CourseEntitlement` rows (skipping Admins, Influencers, and active learners) and had no SMTP `try/catch` fallback.
  4. `AdminCourseService` never dispatched operational (`admin_ops`) or `My Activity` (`course_updates`) notifications to Administrators on course/part mutations.
  5. Admin course pages (`/admin/courses/[id]`, `/admin/courses`, `/admin/courses/new`) did not invalidate `['notifications']` after mutations.

## 2. File-by-File Engineering Design

### 2.1 [`backend/app/Notifications/CourseContentUpdatedNotification.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Notifications/CourseContentUpdatedNotification.php)
- Add optional constructor parameters: `public string $changeType = 'content_updated'` and `public array $changeContext = []`.
- Generate context-aware bilingual (AR/EN) titles, bodies, email callouts, and metadata (`change_type`, `total_amount_cents`, `compare_at_price_cents`, `bundle_promotional_tickets`, `parts_count`, `part_title_ar`, `part_title_en`) while preserving `category => 'course_updates'`, `action_type => 'refresh_course'`, and `Uuid::uuid5(Uuid::NAMESPACE_OID, "admin_update:course:{$course->id}:v{$version}:{$userId}")`.

### 2.2 [`backend/app/Notifications/AdminCourseActivityNotification.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Notifications/AdminCourseActivityNotification.php) (NEW)
- Implements `ShouldQueue` with deterministic UUIDv5 ID `Uuid::uuid5(Uuid::NAMESPACE_OID, "admin_course_ops:{$course->id}:{$eventType}:v{$version}:{$recipientId}")`.
- Delivers via `['database', 'mail']`.
- `toArray()` returns `category => 'admin_ops'`, `action_type => 'navigate'`, `action_url => '/admin/courses/' . $this->course->id`, `entity_type => 'course'`, `entity_id => (string) $this->course->id`, and rich metadata (`total_amount_cents`, `parts_count`, `event_type`, `actor_name`) so `NotificationItem.tsx` automatically renders the emerald USD chip and `Admin Ops` badge in the **Admin & Sales** tab.

### 2.3 [`backend/app/Services/Admin/AdminCourseService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/AdminCourseService.php)
- Centralize reusable notification helpers:
  - `deliverNotificationSafely(User $recipient, Notification $notification, string $expectedNotificationId)`: Wraps `$recipient->notify($notification)` in `try/catch (\Throwable $e)` and guarantees `'database'` persistence via `$recipient->notifyNow($notification, ['database'])` if SMTP fails.
  - `getActiveAdminRecipients()`: Queries active users who are `User::PROTECTED_OWNER_EMAIL` or hold active `adminCapabilities`.
  - `notifyEntitledLearners(Course $course, string $changeType = 'content_updated', array $changeContext = [], ?User $actor = null)`:
    1. Increments `content_version` and captures `$version`.
    2. Inside `DB::afterCommit`:
       - Collects all involved learners (`CourseEntitlement` active rows + completed `Order` buyers for `$course->id` + active Admins/Influencers + active platform learners when `$changeType` is a catalog-visible price/detail/part/status update) and dispatches `CourseContentUpdatedNotification` (`category: 'course_updates'` -> appears in **My Activity**) respecting `allowsNotificationCategory('course_updates')` (while always delivering to Admins on **My Activity**).
       - Dispatches `AdminCourseActivityNotification` (`category: 'admin_ops'` -> appears in **Admin & Sales**) to all active Administrators.
- Wire into all course/part lifecycle methods:
  - `createCourse()` -> notifies Admins on both `Admin & Sales` and `My Activity`.
  - `updateCourse()` -> detects `price_updated`, `details_updated`, or `price_and_details_updated` when any of `bundle_price_cents`, `compare_at_price_cents`, `bundle_promotional_tickets`, `title_*`, `description_*`, `curriculum_summary_*`, `outcomes`, `cover_image_url`, `category_*`, or `categories` changes.
  - `toggleStatus()` & `deleteCourse()` -> notifies Admins and involved learners of course activity status change.
  - `addPart()`, `updatePart()`, `deletePart()` (both soft-archive and hard-delete branches!), `restorePart()`, `reorderParts()` -> notifies involved learners and Admins on both panels.

### 2.4 Frontend Notification Destination & Cache Invalidation
- [`frontend/src/components/notifications/NotificationItem.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/notifications/NotificationItem.tsx): Add `entity_type === 'course' && category === 'admin_ops'` label support (`مراجعة الدورة في الإدارة` / `Review Course in Admin`).
- [`frontend/src/app/[locale]/admin/courses/[id]/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/[locale]/admin/courses/[id]/page.tsx), [`frontend/src/app/[locale]/admin/courses/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/[locale]/admin/courses/page.tsx), and [`frontend/src/app/[locale]/admin/courses/new/page.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/[locale]/admin/courses/new/page.tsx): Call `void queryClient.invalidateQueries({ queryKey: ['notifications'] })` after every successful course/part mutation.

# 02 — Technical Requirements Document (TRD): Course Update & Admin Activity Dual-Channel Notifications (`034`)

## 1. System Architecture & Reuse Strategy
Following the KNZiN Constitution (**reuse → extend → refactor when justified**), we avoid duplicating notification pipelines across 10 controller/service methods by introducing a single, cohesive, reusable notification dispatcher method set inside [`AdminCourseService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/AdminCourseService.php) backed by:
1. **Extended [`CourseContentUpdatedNotification.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Notifications/CourseContentUpdatedNotification.php)**:
   - Parameterized with `string $changeType = 'content_updated'` and `array $changeContext = []` while keeping 100% backward compatibility with existing callers (`new CourseContentUpdatedNotification($course, $version, $user)`).
   - Supports specific bilingual (AR/EN) titles, bodies, email callouts, and metadata for:
     - `price_updated` (shows new bundle price `$XX.XX`, optional struck-through compare-at price, derived per-part price, and promotional tickets)
     - `details_updated` (course title, description, outcomes, categories, cover image)
     - `part_added` (new lesson/part title & part count)
     - `part_updated` (updated lesson/part title, video, PDF, audio, syllabus)
     - `part_deleted` (removed/archived part title & updated part count / per-part price)
     - `part_restored` (restored part title & updated part count)
     - `parts_reordered` (curriculum sequence updated)
     - `status_changed` (course activated/published or deactivated/archived)
2. **New [`AdminCourseActivityNotification.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Notifications/AdminCourseActivityNotification.php)**:
   - Dedicated operational notification (`category: 'admin_ops'`, `scope: 'admin'`) for the **Admin & Sales / الإدارة والمبيعات** panel and admin email.
   - Records the exact administrative activity (`course_created`, `price_updated`, `details_updated`, `part_added`, `part_updated`, `part_deleted`, `part_restored`, `parts_reordered`, `course_activated`, `course_deactivated`, `course_archived`), the actor (`$actor->display_name` / `$actor->email`), the course title, and deep-links to `/admin/courses/{id}`.

## 2. Resilient Dual-Channel Delivery (`database` + `mail`)
To guarantee that every recipient receives both the in-app notification and external email without an SMTP failure breaking the loop:
- Reuse the battle-tested KNZiN pattern from [`AffiliatePayoutService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/AffiliatePayoutService.php#L198-L214) and [`AffiliateCommissionService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/AffiliateCommissionService.php#L91-L102):
  1. Check deterministic `Uuid::uuid5` idempotency against `DB::table('notifications')->where('id', $notificationId)->exists()`.
  2. Dispatch `$recipient->notify($notification)` inside a `try/catch (\Throwable $e)` block.
  3. If mail transport throws an exception (e.g., local/staging SMTP offline), log a structured warning, downgrade `mail.default` to `'log'` if `queue.default === 'sync'`, and guarantee in-app persistence via `$recipient->notifyNow($notification, ['database'])` if the database row was not yet written.

## 3. Recipient Resolution Rules (Scalable Chunked Dispatch)
1. **Involved & Active Learners (`scope = learner`, `category = course_updates`)**:
   - **Enrolled Learners**: All users with an active `CourseEntitlement` (`course_id = $course->id`) OR a completed `Order` containing an `OrderItem` for `$course->id`.
   - **Platform Learners & Dual-Persona Admins/Influencers**: When a course's price, details, or parts are updated on an active course (or when an admin edits a course), all active users (`status = 'active'`) who allow `course_updates` (plus all active Admins and Influencers so the Admin always sees the learner-side notification in **My Activity**) are notified in 250-user chunks (`chunkById(250)`), with enrolled learners prioritized and tagged with `is_enrolled = true` in metadata (`action_url = /courses/{slug}/learn` for enrolled/admin/influencer users, `/courses/{slug}` for non-enrolled catalog learners).
2. **Administrators (`scope = admin`, `category = admin_ops`)**:
   - All active users where `email = User::PROTECTED_OWNER_EMAIL` OR `whereHas('capabilities', fn ($q) => $q->where('status', 'active'))`.
   - Each admin receives:
     - `AdminCourseActivityNotification` in **Admin & Sales** (`category = 'admin_ops'`, `action_url = '/admin/courses/' . $course->id`) + Email.
     - `CourseContentUpdatedNotification` in **My Activity** (`category = 'course_updates'`, `action_type = 'refresh_course'`, `action_url = '/courses/' . $course->slug`) so both of the Admin's notification panels reflect the update.

## 4. Security, Idempotency & Performance Constraints
- **Deterministic UUIDv5 Keys**:
  - Learner `My Activity` notification: `Uuid::uuid5(Uuid::NAMESPACE_OID, "admin_update:course:{$course->id}:v{$version}:{$user->id}")` (preserves 100% compatibility with existing `AdminCourseContentNotificationTest`).
  - Admin `Admin & Sales` notification: `Uuid::uuid5(Uuid::NAMESPACE_OID, "admin_course_ops:{$course->id}:{$eventType}:v{$version}:{$admin->id}")`.
- **Chunked Batch Queries**: `chunkById(250)` with pre-fetched `notificationPreferences` and single `whereIn('id', array_values($expectedIds))` deduplication query per chunk prevents N+1 queries and scales to tens of thousands of learners.

# 01 — Product Requirements Document (PRD): Course Update & Admin Activity Dual-Channel Notifications (`034`)

## 1. Executive Summary & Problem Statement
When an administrator updates a course's pricing (`bundle_price_cents`, `compare_at_price_cents`, `bundle_promotional_tickets`), course details (`title_ar`, `title_en`, `description_ar`, `description_en`, `curriculum_summary_ar`, `curriculum_summary_en`, `outcomes`, `cover_image_url`, `categories`), course parts (`addPart`, `updatePart`, `deletePart` [both soft-archive and hard-delete], `restorePart`, `reorderParts`), or course activity lifecycle (`createCourse`, `toggleStatus`, `deleteCourse`), **neither the Administrator nor the learners received notifications**.

Root-cause investigation of [`AdminCourseService.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/AdminCourseService.php), [`CourseContentUpdatedNotification.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Notifications/CourseContentUpdatedNotification.php), and [`NotificationController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/NotificationController.php) established five architectural gaps:
1. **Pricing & Promotional Ticket Changes Ignored**: `AdminCourseService::updateCourse()` omitted `bundle_price_cents`, `compare_at_price_cents`, `bundle_promotional_tickets`, `category_ar`, `category_en`, and `categories` from `$hasLearnerChanges`.
2. **Hard-Deleted Course Parts Silent**: `AdminCourseService::deletePart()` only triggered `notifyEntitledLearners()` on soft-archived parts (`is_archived = true`), silently skipping notifications when a part without prior financial/progress history was hard-deleted (`$part->delete()`).
3. **Narrow Recipient Resolution**: `notifyEntitledLearners()` queried only `CourseEntitlement` rows, excluding the Administrator, Influencers (`canExploreAllCourses()`), and active learners who need to know when a course's price, details, or parts change.
4. **Missing Admin Dual-Persona Notifications**: Zero notifications were emitted to the Administrator's **Admin & Sales (`admin_ops`)** panel or **My Activity (`course_updates`)** panel when any course or part changed activity, pricing, details, or curriculum structure.
5. **Unisolated Synchronous Mail Transport**: Calling `$user->notify(...)` without `try/catch` mail isolation inside `DB::afterCommit` meant any local/staging SMTP failure aborted the notification loop before persisting `'database'` rows.

## 2. Target Personas, User Stories & Given/When/Then Acceptance Criteria
- **US-1 (Enrolled & Active Learners — In-App + Email)**: **As a** learner enrolled in or browsing a course, **I want** to receive both in-app and email notifications whenever a course's price, details, or parts are updated or deleted, **so that** I am immediately informed of pricing, curriculum, and content changes.
  - **Given** an enrolled learner on a 6-part course, **When** the Administrator updates the course bundle price from `$10.00` to `$13.00` (with `$17.00` compare-at price) or deletes one of the 6 parts, **Then** the system increments `content_version` and dispatches `CourseContentUpdatedNotification` via both `'database'` (in-app) and `'mail'` (email) channels.
- **US-2 (Platform Administrator — Dual Panel: `Admin & Sales` + `My Activity` + Email)**: **As a** Platform Administrator, **I want** to receive notifications in both the **Admin & Sales (`admin_ops`)** panel and **My Activity (`course_updates`)** panel (plus email) whenever any course changes its price, details, parts, or activity status, **so that** I have a complete operational log and can verify learner notifications in My Activity.
  - **Given** an authenticated Administrator editing a course or deleting a course part, **When** the mutation commits to the database, **Then** the Administrator receives `AdminCourseActivityNotification` in the **Admin & Sales** tab (`scope=admin`) AND `CourseContentUpdatedNotification` in the **My Activity** tab (`scope=learner`) plus email.
- **US-3 (Instant Frontend Bell & Drawer Re-Sync)**: **As a** Platform Administrator editing a course in `/admin/courses/[id]`, **I want** the notification bell badge and drawer counters to update immediately upon saving, **so that** I do not have to wait for background polling.
  - **Given** the Administrator is on `/admin/courses/[id]`, **When** a course or part mutation succeeds, **Then** React Query invalidates `['notifications']` and `['notifications', 'unread-count']` immediately.

## 3. Functional Requirements & Scope Matrix
| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| **FR-01** | Trigger course update notifications when `bundle_price_cents`, `compare_at_price_cents`, `bundle_promotional_tickets`, `title_*`, `description_*`, `curriculum_summary_*`, `outcomes`, `cover_image_url`, or `categories` change in `updateCourse()`. | P0 | Required |
| **FR-02** | Trigger course update notifications on **both** soft-archive and hard-delete branches of `deletePart()`, as well as `addPart()`, `updatePart()`, `restorePart()`, and `reorderParts()`. | P0 | Required |
| **FR-03** | Notify all involved learners (entitled learners + paid order holders + active learners/admins/influencers respecting `course_updates` preferences) via both `'database'` (in-app) and `'mail'` (email). | P0 | Required |
| **FR-04** | Notify all active Administrators in **both** notification scopes: `admin_ops` (Admin & Sales panel) and `course_updates` (My Activity panel), plus email, on every course/part lifecycle or activity change (`createCourse`, `updateCourse`, `toggleStatus`, `deleteCourse`, `addPart`, `updatePart`, `deletePart`, `restorePart`, `reorderParts`). | P0 | Required |
| **FR-05** | Isolate `'database'` (in-app) delivery from `'mail'` (SMTP) transport errors so in-app notifications are guaranteed to persist even if an external mail server is unreachable. | P0 | Required |
| **FR-06** | Invalidate React Query `['notifications']` and `['notifications', 'unread-count']` caches immediately after any Admin course or part mutation in the frontend. | P1 | Required |

## 4. Out of Scope (Non-Goals & Out-of-Scope)
- Modifying unrelated checkout, draw spin, or affiliate commission calculation logic.
- Altering the existing `notifications` database table schema (existing JSON `data` column already supports `category`, `metadata`, `action_type`, and `action_url`).

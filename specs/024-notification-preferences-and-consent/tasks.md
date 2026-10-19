# Tasks: Fix Notification Preference Persistence & Enforce User Consent (`024-notification-preferences-and-consent`)

**Input**: Design documents from `/specs/024-notification-preferences-and-consent/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/notification-preference-contracts.md`, `quickstart.md`) and `/docs/precode/024-notification-preferences-and-consent/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`)
**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/notification-preference-contracts.md`

**Tests**: Included and mandatory per `/test-guard` and `/engineering-workflow`.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Exact repo-relative file paths and bound skills are included in every task

---

## Phase 1: User Story 1 - Reliable Notification Preference Persistence Across Reopen & Reload (Priority: P1) 🎯 MVP

**Goal**: Fix the JSend double-unwrapping defect in `notifications.ts` and `NotificationPreferencesModal.tsx` so disabled (`false`) preferences persist across modal reopen and page reload, unsaved edits reset on cancel/close, and save errors surface honestly (Req 13).

**Independent Test**: Verify `normalizeNotificationPreferences()` preserves `false` values from both unwrapped and wrapped payloads and verify `NotificationPreferencesModal.tsx` updates `['notifications', 'preferences']` cache deterministically.

- [X] T001 [P] [US1] Update `frontend/src/lib/api/notifications.ts` to add `normalizeNotificationPreferences(payload)` and return normalized `NotificationPreferences` from both `fetchNotificationPreferences()` and `updateNotificationPreferences()` (**Skills**: `/nextjs-fullstack`, `/backend-http`, `/clean-code-guard`)
- [X] T002 [US1] Update `frontend/src/components/notifications/NotificationPreferencesModal.tsx` to read normalized booleans from `data` (fixing the `...data?.data` bug), reset `userEdits` on cancel/close, cancel in-flight queries and call `queryClient.setQueryData(['notifications', 'preferences'], savedPrefs)` on save, show an error toast on save failure, and update the footer notice copy per Option `13A` (**Skills**: `/impeccable`, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`)

---

## Phase 2: User Story 2 & 3 - Queue-Time & Worker Delivery-Time Consent Enforcement & Transactional Preservation (Priority: P1)

**Goal**: Enforce user consent in `via()` and `shouldSend(..., refresh: true)` across `NewCourseNotification`, `NewPrizeNotification`, `LiveDrawAlertNotification` (`13A`), and `AdminBroadcastNotification`, filter opted-out users pre-dispatch in `AdminCourseService` and `DrawLifecycleService`, add signed unsubscribe links to course/prize emails, and preserve the 8 transactional notifications (`13C`).

**Independent Test**: Run `NotificationPreferenceEnforcementTest.php` and `AdminBroadcastAndPreferencesTest.php` to verify queue-time and worker delivery-time suppression for opted-out users and continued delivery for opted-in and transactional notifications.

- [X] T003 [P] [US2] Add `public function allowsNotificationCategory(string $category, bool $refresh = false): bool` to `backend/app/Models/User.php` delegating to `NotificationPreference::allowsCategory()` on `notification_preferences` (**Skills**: `/backend-api`, `/backend-data`, `/database`, `/laravel-mastery`, `/pest-security-guard`)
- [X] T004 [P] [US2] Update `backend/app/Notifications/NewCourseNotification.php` to enforce `allowsNotificationCategory('course_announcements')` in `via()` and `shouldSend(..., refresh: true)` and include a signed unsubscribe URL in `toMail()` (**Skills**: `/backend-api`, `/backend-ops`, `/backend-data`, `/database`, `/laravel-mastery`, `/pest-security-guard`)
- [X] T005 [P] [US2] Update `backend/app/Notifications/NewPrizeNotification.php` to enforce `allowsNotificationCategory('prize_draw_promotions')` in `via()` and `shouldSend(..., refresh: true)` and include a signed unsubscribe URL in `toMail()` (**Skills**: `/backend-api`, `/backend-ops`, `/backend-data`, `/database`, `/laravel-mastery`, `/pest-security-guard`)
- [X] T006 [P] [US2] Update `backend/app/Notifications/LiveDrawAlertNotification.php` (`prize_draw_promotions` per Option `13A`) and `backend/app/Notifications/AdminBroadcastNotification.php` (`admin_broadcasts` across both `mail` and `database`) to enforce `allowsNotificationCategory()` in `via()` and `shouldSend(..., refresh: true)` (**Skills**: `/backend-api`, `/backend-ops`, `/backend-data`, `/database`, `/laravel-mastery`, `/pest-security-guard`)
- [X] T007 [US2] Update `backend/app/Services/Admin/AdminCourseService.php` (`createCourse` and `toggleStatus`) and `backend/app/Services/Admin/DrawLifecycleService.php` (`publish`) to eager-load `with('notificationPreferences')` and filter opted-out users via `allowsNotificationCategory()` before dispatching notifications (**Skills**: `/backend-api`, `/backend-ops`, `/backend-data`, `/database`, `/laravel-mastery`, `/pest-security-guard`)

---

## Phase 3: Polish & Automated Invariant Verification (`/test-guard`)

- [X] T008 [P] [US3] Create `backend/tests/Feature/NotificationPreferenceEnforcementTest.php` and update `backend/tests/Feature/AdminBroadcastAndPreferencesTest.php` covering API persistence, `via()` suppression, `shouldSend()` queued-job suppression after preference change, signed unsubscribe links, and transactional notification preservation (`13C`) (**Skills**: `/test-guard`, `/testing-qa`, `/backend-data`, `/database`, `/pest-security-guard`)
- [X] T009 [P] [US1] Create `frontend/src/tests/NotificationPreferencePersistenceInvariants.test.ts` verifying `normalizeNotificationPreferences()`, `false` boolean preservation, cancel/close reset, and updated modal copy (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)
- [X] T010 Run `npm --prefix frontend exec tsc -- --noEmit`, `npm --prefix frontend test`, and `php backend/artisan test --filter="NotificationPreferenceEnforcementTest|AdminBroadcastAndPreferencesTest"` to confirm `0` errors and `100%` passing tests (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)


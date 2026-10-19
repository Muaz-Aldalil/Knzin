# 06 — Implementation Plan: Fix Notification Preference Persistence & Enforce User Consent (`024-notification-preferences-and-consent`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Frontend JSend Normalization & Modal State Sync (Req 13)"] --> P2["Phase 2: Backend User Consent Helper & Notification via()/shouldSend() Guards (Options 13A & 13C)"]
    P2 --> P3["Phase 3: Pre-Dispatch Service Filtering & Signed Unsubscribe Links"]
    P3 --> P4["Phase 4: Frontend & Backend Automated Persistence & Enforcement Tests"]
```

---

## 2. Phased Task Battery (`10` Tasks — `2 CREATE + 10 MODIFY + 0 DELETE = 12 TOTAL` Files)

> **Skill Governance for `024-notification-preferences-and-consent`**:
> - **Primary UI Skill**: `/impeccable`
> - **Supporting Frontend / UI / RTL Skills**: `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`
> - **Backend / API / Queue / Security Skills**: `/backend-api`, `/backend-http`, `/backend-identity`, `/backend-ops`, `/laravel-mastery`, `/pest-security-guard`
> - **Database / Data Consistency Skills**: `/database`, `/backend-data`
> - **Quality & Test Guard Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`

### Phase 1: User Story 1 — Frontend JSend Preference Normalization & Modal Persistence Fix (Req 13)
- [X] **T001** (**Skills**: `/nextjs-fullstack`, `/backend-http`, `/clean-code-guard`): Update `frontend/src/lib/api/notifications.ts` to add `normalizeNotificationPreferences(payload)` so both `fetchNotificationPreferences()` and `updateNotificationPreferences()` handle already-unwrapped JSend payloads (`{ course_announcements, prize_draw_promotions, admin_broadcasts }`) as well as nested `{ data: { ... } }` responses without ever losing `false` boolean values.
- [X] **T002** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/notifications/NotificationPreferencesModal.tsx` to:
  - Read normalized booleans directly from `data` instead of `data?.data` (fixing line 41 where `...data?.data` evaluated to `undefined` and reset `false` toggles back to `true`).
  - Reset `userEdits` when the modal closes or cancels (`handleOpenChange`).
  - Call `await queryClient.cancelQueries({ queryKey: ['notifications', 'preferences'] })` and `queryClient.setQueryData(['notifications', 'preferences'], savedPrefs)` inside `mutation.onSuccess`.
  - Add `mutation.onError` to display a localized error toast while keeping the modal open on failure.
  - Update the footer notice copy (lines 132–135) per **Option 13A** so live draw stream alerts are not labeled mandatory.

### Phase 2: User Story 2 — Backend Authoritative Consent Helper & Notification `via()` / `shouldSend()` Enforcement (Options 13A & 13C)
- [X] **T003** (**Skills**: `/database`, `/backend-data`, `/laravel-mastery`, `/backend-identity`, `/pest-security-guard`): Update `backend/app/Models/User.php` to add `public function allowsNotificationCategory(string $category, bool $refresh = false): bool`, querying `notificationPreferences` (and unsetting/reloading the relation when `$refresh === true` for queued workers).
- [X] **T004** (**Skills**: `/backend-api`, `/backend-ops`, `/laravel-mastery`, `/database`, `/backend-data`, `/pest-security-guard`): Update `backend/app/Notifications/NewCourseNotification.php` to:
  - Check `$notifiable->allowsNotificationCategory('course_announcements')` in `via()` (returning `[]` when `false`).
  - Implement `public function shouldSend(object $notifiable, string $channel): bool` returning `$notifiable->allowsNotificationCategory('course_announcements', refresh: true)`.
  - Pass a signed `unsubscribeUrl` (`course_announcements`) into `toMail()`.
- [X] **T005** (**Skills**: `/backend-api`, `/backend-ops`, `/laravel-mastery`, `/database`, `/backend-data`, `/pest-security-guard`): Update `backend/app/Notifications/NewPrizeNotification.php` to:
  - Check `$notifiable->allowsNotificationCategory('prize_draw_promotions')` in `via()` (returning `[]` when `false`).
  - Implement `public function shouldSend(object $notifiable, string $channel): bool` returning `$notifiable->allowsNotificationCategory('prize_draw_promotions', refresh: true)`.
  - Pass a signed `unsubscribeUrl` (`prize_draw_promotions`) into `toMail()`.
- [X] **T006** (**Skills**: `/backend-api`, `/backend-ops`, `/laravel-mastery`, `/database`, `/backend-data`, `/pest-security-guard`): Update `backend/app/Notifications/LiveDrawAlertNotification.php` (per **Option 13A**) and `backend/app/Notifications/AdminBroadcastNotification.php`:
  - In `LiveDrawAlertNotification.php`: enforce `$notifiable->allowsNotificationCategory('prize_draw_promotions')` in `via()` and `shouldSend(..., refresh: true)`.
  - In `AdminBroadcastNotification.php`: return `[]` in `via()` when `admin_broadcasts === false` (suppressing both `mail` and `database` channels) and implement `shouldSend(..., refresh: true)`.

### Phase 3: User Story 2 & 3 — Pre-Dispatch Service Filtering (`AdminCourseService` & `DrawLifecycleService`)
- [X] **T007** (**Skills**: `/database`, `/backend-data`, `/backend-ops`, `/laravel-mastery`, `/pest-security-guard`): Update `backend/app/Services/Admin/AdminCourseService.php` (`createCourse` and `toggleStatus`) and `backend/app/Services/Admin/DrawLifecycleService.php` (`publish`) to eager-load `with('notificationPreferences')` and filter users via `$user->allowsNotificationCategory(...)` before calling `$user->notify(...)`.

### Phase 4: Automated Frontend & Backend Verification (`/test-guard`)
- [X] **T008** (**Skills**: `/test-guard`, `/testing-qa`, `/laravel-mastery`, `/pest-security-guard`, `/database`, `/backend-data`): Create `backend/tests/Feature/NotificationPreferenceEnforcementTest.php` and update `backend/tests/Feature/AdminBroadcastAndPreferencesTest.php` to test:
  - Saving `false` for each category via `PUT /api/v1/notifications/preferences` and reading it back via `GET /api/v1/notifications/preferences`.
  - Suppressing `NewCourseNotification`, `NewPrizeNotification`, `LiveDrawAlertNotification`, and `AdminBroadcastNotification` when disabled (both at dispatch time and via `shouldSend()` when disabled after queueing).
  - Preserving delivery for opted-in users and transactional notifications (`OrderConfirmationNotification`).
- [X] **T009** (**Skills**: `/test-guard`, `/testing-qa`, `/impeccable`, `/rtl-logical-guard`): Create `frontend/src/tests/NotificationPreferencePersistenceInvariants.test.ts` testing `normalizeNotificationPreferences()`, `false` boolean preservation, cancel/close reset, and updated modal copy.
- [X] **T010** (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`, `/pest-security-guard`): Run `npm --prefix frontend exec tsc -- --noEmit`, `npm --prefix frontend test`, and `php backend/artisan test --filter=NotificationPreferenceEnforcementTest|AdminBroadcastAndPreferencesTest` to confirm `0` errors and `100%` passing tests.

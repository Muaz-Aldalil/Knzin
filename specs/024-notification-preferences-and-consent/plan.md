# Implementation Plan: Fix Notification Preference Persistence & Enforce User Consent

**Branch**: `024-notification-preferences-and-consent` | **Date**: 2026-10-18 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/spec.md)
**Input**: Feature specification from `/specs/024-notification-preferences-and-consent/spec.md` and 6 Pre-Coding Pillar documents in `/docs/precode/024-notification-preferences-and-consent/`

## Summary

Implement Requirement 13 (Options 13A & 13C) from the locked Ambiguity & Edge-Case Audit:
1. Fix the JSend payload unwrapping defect in `frontend/src/lib/api/notifications.ts` and `frontend/src/components/notifications/NotificationPreferencesModal.tsx` (where `apiClient` in `frontend/src/lib/api-client.ts` already unwraps `json.data`, making `...data?.data` evaluate to `undefined` and reverting `false` toggles back to `true` defaults) so explicit `false` preferences persist across modal reopen and page reload, unsaved edits reset on cancel/close, React Query cache updates deterministically on save, and save errors surface honestly.
2. Add `$user->allowsNotificationCategory(string $category, bool $refresh = false): bool` on `backend/app/Models/User.php` delegating to `NotificationPreference::allowsCategory()` (`backend/app/Models/NotificationPreference.php`), and enforce consent in both `via()` (queue time) and `shouldSend()` (worker delivery time with `refresh: true`) across `NewCourseNotification`, `NewPrizeNotification`, `LiveDrawAlertNotification` (`13A`), and `AdminBroadcastNotification`, respecting `unsubscribed_at` global marketing unsubscribe semantics.
3. Add pre-dispatch consent filtering (`with('notificationPreferences')`) in `backend/app/Services/Admin/AdminCourseService.php` and `backend/app/Services/Admin/DrawLifecycleService.php`, add signed unsubscribe links (`api.v1.notifications.unsubscribe`) to `NewCourseNotification::toMail()`, `NewPrizeNotification::toMail()`, and `LiveDrawAlertNotification::toMail()`, and preserve the 8 transactional/operational notifications (`13C`).

## Technical Context

**Language/Version**: TypeScript 5.x, Next.js 16.3.6, React 19.2.8, PHP 8.3 / Laravel 11
**Primary Dependencies**: `@tanstack/react-query`, `shadcn/ui`, `sonner`, Laravel Notifications (`ShouldQueue`), Eloquent ORM
**Storage**: MySQL 8 `notification_preferences` (`course_announcements`, `prize_draw_promotions`, `admin_broadcasts`, `unsubscribed_at`) via `App\Models\NotificationPreference` — zero new SQL migrations
**Testing**: PHPUnit 11 (`NotificationPreferenceEnforcementTest.php`, `AdminBroadcastAndPreferencesTest.php`) + Node native TypeScript test runner (`NotificationPreferencePersistenceInvariants.test.ts`)
**Target Platform**: Web & Standalone PWA + Laravel Queue Workers
**Project Type**: Full-stack web application (`frontend/` + `backend/`)
**Performance Goals**: Preference save `< 150ms`; chunked `chunkById(250)` with `with('notificationPreferences')` pre-dispatch filtering
**Constraints**: Preserve all 8 transactional notification classes (`13C`); respect `unsubscribed_at` global unsubscribe vs per-category toggle semantics; enforce signed URL verification on one-click unsubscribe links
**Scale/Scope**: `2 CREATE + 10 MODIFY + 0 DELETE = 12 TOTAL` files (`3` in `frontend/`, `9` in `backend/`)

## Constitution Check

| Constitutional Rule (`AGENTS.md`, `GEMINI.md`, `MASTER.md`) | Status | Evidence / Enforcement |
| :--- | :--- | :--- |
| **Rule 11: Source-of-Truth Discipline** | PASS | MySQL `notification_preferences` (`App\Models\NotificationPreference`) is the single authoritative source of truth; frontend `NotificationPreferencesModal.tsx` reads and writes directly to `/api/v1/notifications/preferences` without stale `localStorage` overrides. |
| **Rule 4 (Karpathy Law 4): Root-Cause Tracing & Verification** | PASS | Traced frontend bug to `apiClient` JSend unwrap + `...data?.data` (`undefined`) in `NotificationPreferencesModal.tsx:41`, and backend gap to missing `via()` / `shouldSend()` checks in notification classes. |

## Project Structure

### Documentation (this feature)

```text
docs/precode/024-notification-preferences-and-consent/
├── 01-PRD.md
├── 02-TRD.md
├── 03-APP_FLOW.md
├── 04-DESIGN_BRIEF.md
├── 05-BACKEND_SCHEMA.md
└── 06-IMPLEMENTATION_PLAN.md

specs/024-notification-preferences-and-consent/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklist.md
├── tasks.md
├── analysis.md
├── checklists/
│   └── requirements.md
└── contracts/
    └── notification-preference-contracts.md
```

### Source Code (`2 CREATE + 10 MODIFY + 0 DELETE = 12 TOTAL`)

```text
backend/
├── app/
│   ├── Models/
│   │   └── User.php                                                       [MODIFY]
│   ├── Notifications/
│   │   ├── AdminBroadcastNotification.php                                 [MODIFY]
│   │   ├── LiveDrawAlertNotification.php                                  [MODIFY]
│   │   ├── NewCourseNotification.php                                      [MODIFY]
│   │   └── NewPrizeNotification.php                                       [MODIFY]
│   └── Services/
│       └── Admin/
│           ├── AdminCourseService.php                                     [MODIFY]
│           └── DrawLifecycleService.php                                   [MODIFY]
└── tests/
    └── Feature/
        ├── AdminBroadcastAndPreferencesTest.php                           [MODIFY]
        └── NotificationPreferenceEnforcementTest.php                      [CREATE]

frontend/
└── src/
    ├── components/
    │   └── notifications/
    │       └── NotificationPreferencesModal.tsx                           [MODIFY]
    ├── lib/
    │   └── api/
    │       └── notifications.ts                                           [MODIFY]
    └── tests/
        └── NotificationPreferencePersistenceInvariants.test.ts            [CREATE]
```

## Complexity Tracking

Zero constitutional violations, zero new database migrations, and zero external dependencies.

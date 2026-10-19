# Specification & Engineering Quality Checklist: `024-notification-preferences-and-consent`

**Purpose**: Validate frontend JSend normalization, modal dirty-state reset, backend `allowsNotificationCategory` helper, `via()` and `shouldSend()` consent enforcement across all 4 promotional notification classes, and transactional notification preservation.
**Created**: 2026-10-18 | **Updated**: 2026-10-18
**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/plan.md)

## Frontend Preference Persistence (`Req 13`)

- [x] CHK001 Do `frontend/src/lib/api/notifications.ts` and `NotificationPreferencesModal.tsx` normalize JSend responses so `false` boolean values are never overwritten by `DEFAULT_PREFS` (`...data?.data` bug fixed)? [Spec FR-001, Contracts §1]
- [x] CHK002 Does `NotificationPreferencesModal.tsx` reset `userEdits` on cancel/close, cancel in-flight queries on save, update the React Query cache directly (`setQueryData`), show an error toast on failure, and update the footer notice copy per Option `13A`? [Spec FR-002, FR-005]

## Backend Consent Enforcement & Queue Safety (`Req 13` — Options `13A` & `13C`)

- [x] CHK003 Does `User.php` provide `allowsNotificationCategory(string $category, bool $refresh = false): bool`? [Spec FR-003, Contracts §2]
- [x] CHK004 Do `NewCourseNotification` (`course_announcements`), `NewPrizeNotification` (`prize_draw_promotions`), `LiveDrawAlertNotification` (`prize_draw_promotions` — `13A`), and `AdminBroadcastNotification` (`admin_broadcasts`) enforce consent in both `via()` (both `mail` and `database`) and `shouldSend(..., refresh: true)`? [Spec FR-003, Contracts §2]
- [x] CHK005 Do `AdminCourseService.php` and `DrawLifecycleService.php` filter opted-out users before dispatch, do `NewCourseNotification` and `NewPrizeNotification` include signed unsubscribe URLs, and do the 8 transactional notifications remain unaffected (`13C`)? [Spec FR-004, FR-005]

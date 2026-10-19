# Feature Specification: Fix Notification Preference Persistence & Enforce User Consent

**Feature Branch**: `024-notification-preferences-and-consent`

**Created**: 2026-10-18 | **Updated**: 2026-10-18

**Status**: Approved for Implementation (Locked Requirement 13 — Options 13A & 13C)

**Input**: Locked Ambiguity & Edge-Case Audit decisions for Requirement 13 (Options 13A & 13C): Fix the JSend double-unwrapping bug in `notifications.ts` and `NotificationPreferencesModal.tsx`, enforce user consent at both queue time (`via()`) and worker delivery time (`shouldSend()`) across `NewCourseNotification`, `NewPrizeNotification`, `LiveDrawAlertNotification` (`13A`), and `AdminBroadcastNotification`, update conflicting modal copy, and preserve transactional notifications (`13C`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reliable Notification Preference Persistence Across Reopen & Reload (Priority: P1)

An authenticated user who opens `NotificationPreferencesModal.tsx`, disables one or more notification categories (`course_announcements`, `prize_draw_promotions`, `admin_broadcasts`), and saves their preferences sees those exact disabled (`false`) states upon reopening the modal or refreshing the page.

**Why this priority**: Fixes the user-facing bug where `...data?.data` evaluated to `undefined` and silently reset every saved `false` toggle back to `true` (`DEFAULT_PREFS`).

**Independent Test**: Save `{ course_announcements: false, prize_draw_promotions: false, admin_broadcasts: true }`, reopen `NotificationPreferencesModal.tsx`, and verify both disabled toggles remain `false` (`aria-checked="false"`).

**Acceptance Scenarios**:

1. **Given** an authenticated user with `course_announcements = true`, **When** they disable `course_announcements`, click Save, and reopen the modal or reload the page, **Then** `course_announcements` displays as disabled (`false`).
2. **Given** an authenticated user who toggles a switch in `NotificationPreferencesModal.tsx` and closes/cancels without clicking Save, **When** they reopen the modal, **Then** the unsaved toggle is discarded and the saved backend preference is displayed.

---

### User Story 2 - Queue-Time & Worker Delivery-Time Consent Enforcement (Priority: P1)

When an authenticated user disables `course_announcements`, `prize_draw_promotions`, or `admin_broadcasts`, the backend suppresses `NewCourseNotification`, `NewPrizeNotification`, `LiveDrawAlertNotification` (`13A`), and `AdminBroadcastNotification` across both `mail` and `database` channels—both when the event is initially dispatched (`via()`) and when an already-queued job executes after the user disabled the preference (`shouldSend()`).

**Why this priority**: Guarantees that user consent is strictly respected in backend event processing and queued worker execution.

**Independent Test**: Run `NotificationPreferenceEnforcementTest.php` verifying that opted-out users receive `0` mail and `0` database notifications for disabled categories, including when preferences are updated to `false` after a notification is constructed/queued.

**Acceptance Scenarios**:

1. **Given** User A with `course_announcements = false` and User B with `course_announcements = true`, **When** an admin publishes a course, **Then** User A receives `0` notifications and User B receives `NewCourseNotification` (`mail` + `database` with a signed unsubscribe URL).
2. **Given** a user with `prize_draw_promotions = false`, **When** a new draw is published (`NewPrizeNotification`) or a live draw alert (`LiveDrawAlertNotification`) is triggered, **Then** both notifications are suppressed for that user.
3. **Given** a notification job queued while a user had `course_announcements = true`, **When** the user changes `course_announcements = false` before the worker processes the job, **Then** `shouldSend()` reloads the fresh DB preference and cancels delivery.

---

### User Story 3 - Transactional Notification Preservation (Priority: P2)

A user who disables all 3 optional notification categories (`course_announcements`, `prize_draw_promotions`, `admin_broadcasts`) still receives essential transactional and operational notifications (`OrderConfirmationNotification`, `TicketIssuanceNotification`, `WinnerKycNotification`, `AffiliateCommissionEarnedNotification`, `AffiliatePayoutStatusNotification`, `CourseContentUpdatedNotification`, `AbandonedOrderRecoveryNotification`, `MissionReminderNotification` — Option `13C`).

**Why this priority**: Prevents marketing opt-outs from blocking legal purchase receipts, ticket confirmations, or winner KYC notices.

**Independent Test**: Set all 3 preferences to `false` for a user, dispatch `OrderConfirmationNotification` and `TicketIssuanceNotification`, and verify both are delivered normally.

**Acceptance Scenarios**:

1. **Given** a user with all 3 optional categories set to `false`, **When** they complete an order, **Then** `OrderConfirmationNotification` and `TicketIssuanceNotification` are delivered normally.

---

### Edge Cases

- **JSend Response Shape Tolerance**: `normalizeNotificationPreferences()` in `frontend/src/lib/api/notifications.ts` handles both direct `{ course_announcements: boolean, ... }` payloads (returned by `apiClient` interceptor) and wrapped `{ data: { course_announcements: boolean, ... } }` envelopes.
- **Save Failure Recovery**: If `PUT /api/v1/notifications/preferences` fails, `NotificationPreferencesModal.tsx` stays open, keeps the user's current switch selection for retry, and displays a localized error toast instead of falsely claiming success.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST normalize `GET` and `PUT /api/v1/notifications/preferences` responses in `frontend/src/lib/api/notifications.ts` and `NotificationPreferencesModal.tsx` so `false` boolean values are preserved across modal reopen and page reload (Req 13).
- **FR-002**: System MUST reset unsaved `userEdits` when `NotificationPreferencesModal.tsx` is closed or cancelled without saving, cancel in-flight queries on save, update the React Query cache with the saved response, and show an error toast if saving fails (Req 13).
- **FR-003**: System MUST implement `$user->allowsNotificationCategory(string $category, bool $refresh = false): bool` in `backend/app/Models/User.php` and enforce it in both `via()` and `shouldSend(object $notifiable, string $channel): bool` (with `refresh: true`) across `NewCourseNotification` (`course_announcements`), `NewPrizeNotification` (`prize_draw_promotions`), `LiveDrawAlertNotification` (`prize_draw_promotions` — Option `13A`), and `AdminBroadcastNotification` (`admin_broadcasts`) (Req 13).
- **FR-004**: System MUST filter opted-out users before dispatch in `AdminCourseService.php` (`createCourse`, `toggleStatus`) and `DrawLifecycleService.php` (`publish`), and pass signed one-click unsubscribe URLs into `NewCourseNotification::toMail()` and `NewPrizeNotification::toMail()` (Req 13).
- **FR-005**: System MUST update the footer note in `NotificationPreferencesModal.tsx` so live draw alerts are not described as mandatory (`13A`), while preserving the 8 transactional/operational notification classes outside the 3 optional toggles (`13C`).

### Key Entities

- **Normalized Notification Preferences (`NotificationPreferencesData`)**: `{ course_announcements: boolean, prize_draw_promotions: boolean, admin_broadcasts: boolean }`.
- **User Consent Evaluator (`User::allowsNotificationCategory`)**: Server-side consent gate invoked at pre-dispatch, queue time (`via()`), and worker delivery time (`shouldSend()`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of disabled (`false`) notification preferences remain `false` after saving, closing/reopening the modal, and refreshing the page.
- **SC-002**: 0 `mail` or `database` notifications are delivered for `NewCourseNotification`, `NewPrizeNotification`, `LiveDrawAlertNotification`, or `AdminBroadcastNotification` when the corresponding user preference is `false` (including when disabled after queueing).
- **SC-003**: 100% of transactional notifications (`OrderConfirmationNotification`, `TicketIssuanceNotification`, etc.) continue to deliver regardless of the 3 optional toggles.

## Assumptions

- Unauthenticated guests do not have backend notification preferences and continue to see the guest sign-in prompt inside `NotificationDrawer.tsx`.

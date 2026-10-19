# 01 — Product Requirements Document (PRD): Fix Notification Preference Persistence & Enforce User Consent (`024-notification-preferences-and-consent`)

## 1. Executive Summary & Core Value Proposition
KNZiN (`كَنزين`) allows authenticated users to manage their notification preferences across 3 promotional/announcement categories (`course_announcements`, `prize_draw_promotions`, and `admin_broadcasts`). However, two critical functional and data-consistency defects currently exist:

1. **Frontend Persistence Bug (JSend Double-Unwrapping Defect)**:
   - When a user disables a notification category in `NotificationPreferencesModal.tsx`, clicks Save, and reopens or refreshes the settings, the preference appears enabled (`true`) again.
   - **Root Cause**: The Axios interceptor in `frontend/src/lib/api/client.ts` already unwraps JSend responses (`return response.data`), so `fetchNotificationPreferences()` returns `{ course_announcements: false, ... }` directly. However, `NotificationPreferencesModal.tsx` line 41 spreads `...data?.data` (which is `undefined`) over `DEFAULT_PREFS` (`true`), silently resetting every saved `false` preference back to `true` in the UI!
2. **Backend Delivery & Queued-Job Consent Enforcement Gap**:
   - Even when `false` is persisted in `notification_preferences`, `NewCourseNotification`, `NewPrizeNotification`, `LiveDrawAlertNotification` (Option `13A`), and `AdminBroadcastNotification` do not enforce user consent across all channels (`mail` and `database`) or at queue worker delivery time (`shouldSend()`).

Feature `024-notification-preferences-and-consent` resolves both defects end-to-end per **Requirement 13 (Options 13A & 13C)**.

---

## 2. Target Personas & User Journeys

### 2.1 Primary Personas
1. **Authenticated Learner or Promoter (`المستخدم المسجل`)**:
   - **Goals**: Disable unwanted notification categories (`course_announcements`, `prize_draw_promotions`, `admin_broadcasts`), save preferences, see the exact saved disabled state upon reopening the modal or refreshing the page, and stop receiving disabled notifications in both in-app notifications (`database`) and emails (`mail`), even for jobs that were queued before the preference was disabled.
2. **Platform Administrator (`مدير المنصة`)**:
   - **Goals**: Publish new courses, launch or alert live draws, and send administrative broadcasts knowing the platform strictly respects user consent while preserving mandatory transactional/operational notifications (Option `13C`).

---

## 3. Functional Requirements (`FR-001` – `FR-007`)

### P0 (Must Have)
- **FR-001 (Frontend JSend Preference Unwrapping & State Sync — Req 13)**:
  - `frontend/src/lib/api/notifications.ts` (`fetchNotificationPreferences` and `updateNotificationPreferences`) MUST normalize both direct `{ course_announcements, ... }` objects and wrapped `{ data: { ... } }` payloads into a clean `NotificationPreferencesData` object.
  - `NotificationPreferencesModal.tsx` MUST merge normalized server boolean values (`typeof val === 'boolean'`) over `DEFAULT_PREFS` only when a key is genuinely missing, clear `userEdits` when the modal closes or cancels without saving, cancel in-flight queries on save (`queryClient.cancelQueries`), write the saved response directly into the React Query cache (`queryClient.setQueryData`), and keep the modal open with an honest error toast if saving fails.
- **FR-002 (Authoritative User Consent Helper — Req 13)**:
  - `backend/app/Models/User.php` MUST provide `public function allowsNotificationCategory(string $category, bool $refresh = false): bool` that queries `notification_preferences` (refreshing the relation when `$refresh === true` inside queue workers) and returns `false` when the category column (`course_announcements`, `prize_draw_promotions`, `admin_broadcasts`) is explicitly `false`.
- **FR-003 (Queue-Time & Worker Delivery-Time Consent Enforcement — Req 13, Option 13A)**:
  - `NewCourseNotification` (`course_announcements`), `NewPrizeNotification` (`prize_draw_promotions`), `LiveDrawAlertNotification` (`prize_draw_promotions` per Option `13A`), and `AdminBroadcastNotification` (`admin_broadcasts`) MUST:
    1. Check `$notifiable->allowsNotificationCategory($category)` inside `via(object $notifiable): array` and return `[]` when disabled (stopping both `mail` and `database` channels).
    2. Implement `public function shouldSend(object $notifiable, string $channel): bool` calling `$notifiable->allowsNotificationCategory($category, refresh: true)` so queued jobs re-verify fresh database consent immediately before worker delivery.
- **FR-004 (Pre-Dispatch Filtering in Services — Req 13)**:
  - `AdminCourseService.php` (`createCourse` and `toggleStatus`), `DrawLifecycleService.php` (`publish`), and `AdminBroadcastService.php` (`sendBroadcast`) MUST eager-load `notificationPreferences` and filter out opted-out users before dispatching notifications.
- **FR-005 (Modal Copy Alignment for Live Draw Alerts — Req 13, Option 13A)**:
  - `NotificationPreferencesModal.tsx` MUST update its footer informational note (lines 132–135) so live draw stream alerts are not described as mandatory/non-disableable, accurately reflecting that `prize_draw_promotions` controls `LiveDrawAlertNotification` while order receipts, ticket issuances, winner KYC, and security/account alerts remain mandatory transactional notices.
- **FR-006 (One-Click Signed Email Unsubscribe — Req 13)**:
  - `NewCourseNotification::toMail()` and `NewPrizeNotification::toMail()` MUST pass a signed unsubscribe URL (`URL::signedRoute('api.v1.notifications.unsubscribe', ['user' => $notifiable->id, 'category' => ...])`) into `emails.branded-notification` so recipients can unsubscribe in one click just like `AdminBroadcastNotification`.
- **FR-007 (Transactional & Operational Notification Preservation — Req 13, Option 13C)**:
  - The 8 transactional/operational notifications (`OrderConfirmationNotification`, `TicketIssuanceNotification`, `WinnerKycNotification`, `AffiliateCommissionEarnedNotification`, `AffiliatePayoutStatusNotification`, `CourseContentUpdatedNotification`, `AbandonedOrderRecoveryNotification`, `MissionReminderNotification`) MUST remain unaffected by the 3 marketing/announcement toggles.

---

## 4. Formal User Stories with Acceptance Criteria

### User Story 1 — Reliable Notification Preference Persistence Across Reopen & Reload (Priority: P0)
- **Given** an authenticated user who opens `NotificationPreferencesModal.tsx` and disables `course_announcements` (or `prize_draw_promotions` / `admin_broadcasts`) and clicks Save,
- **When** the user closes and reopens the modal or refreshes the page,
- **Then** the disabled preference remains `false` (`aria-checked="false"`) and is never overwritten by `DEFAULT_PREFS` (`true`).

### User Story 2 — Strict Consent Enforcement for Course, Prize, Broadcast & Live Draw Notifications (Priority: P0)
- **Given** an authenticated user who has disabled `course_announcements`, `prize_draw_promotions`, or `admin_broadcasts`,
- **When** an admin publishes a new course, publishes a prize draw, triggers a live draw alert (`LiveDrawAlertNotification`), or sends an admin broadcast—including when a notification job was queued before the user disabled the preference—
- **Then** the user receives zero `mail` and zero `database` notifications for the disabled category, while users with the category enabled continue to receive them normally.

### User Story 3 — Unsaved Cancel Reset & Transactional Notification Preservation (Priority: P0)
- **Given** an authenticated user who toggles a preference without clicking Save and closes the modal, or who has disabled all 3 optional categories and completes an order,
- **When** they reopen the modal or complete the purchase,
- **Then** the modal displays the last saved backend state (discarding unsaved edits), and transactional notifications (`OrderConfirmationNotification`, `TicketIssuanceNotification`, etc.) are still delivered normally.

---

## 5. Explicitly Out of Scope
- Adding new columns to `notification_preferences` (the existing 3 boolean category columns cover all required opt-out categories per Options `13A` & `13C`).
- Allowing unauthenticated guests to save backend notification preferences (`NotificationDrawer` prompts guests to sign in first).

# Phase 0 Research & Root-Cause Decisions: `024-notification-preferences-and-consent`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/plan.md)  
**Date**: 2026-10-18

---

## 1. Root Cause of Frontend Preference Reset to Enabled (`true`)

- **Investigation**:
  - `frontend/src/lib/api/client.ts` line 63 registers a response interceptor:
    ```ts
    apiClient.interceptors.response.use((response) => response.data, ...);
    ```
  - When the backend returns JSend `{ status: "success", data: { course_announcements: false, prize_draw_promotions: true, admin_broadcasts: true } }`, `apiClient.get('/notifications/preferences')` returns that JSend envelope, and `fetchNotificationPreferences()` in `frontend/src/lib/api/notifications.ts` (line 80) returns `response.data`, which is **already** `{ course_announcements: false, prize_draw_promotions: true, admin_broadcasts: true }`.
  - In `NotificationPreferencesModal.tsx` lines 39–42:
    ```ts
    const serverPrefs: NotificationPreferencesData = {
      ...DEFAULT_PREFS,
      ...data?.data,
    };
    ```
    Because `data` is already `{ course_announcements: false, ... }`, `data?.data` is `undefined`. Spreading `undefined` over `DEFAULT_PREFS` (`{ course_announcements: true, prize_draw_promotions: true, admin_broadcasts: true }`) caused every saved `false` preference to render as `true` whenever `userEdits` was cleared on save or when the modal was reopened!
- **Decision**:
  - Export `normalizeNotificationPreferences(payload)` in `frontend/src/lib/api/notifications.ts` and use it in `fetchNotificationPreferences()`, `updateNotificationPreferences()`, and `NotificationPreferencesModal.tsx`.

---

## 2. Backend Queue-Time (`via()`) & Worker Delivery-Time (`shouldSend()`) Consent Enforcement

- **Investigation**:
  - `NewCourseNotification`, `NewPrizeNotification`, and `LiveDrawAlertNotification` returned `['mail', 'database']` unconditionally in `via()`.
  - `AdminBroadcastNotification` checked `admin_broadcasts` only for `'mail'` while still returning `['database']` when disabled.
  - Because all 4 notification classes implement `ShouldQueue`, a user could disable a category after a notification job was pushed onto the queue. Laravel's `NotificationSender` invokes `shouldSend(object $notifiable, string $channel): bool` right before each channel is sent by the worker.
- **Decision**:
  - Add `$user->allowsNotificationCategory(string $category, bool $refresh = false): bool` on `User.php`.
  - Call `$notifiable->allowsNotificationCategory($category)` in `via()` (returning `[]` when `false`) and implement `shouldSend(object $notifiable, string $channel): bool` calling `$notifiable->allowsNotificationCategory($category, refresh: true)` on all 4 promotional/announcement notifications (`NewCourseNotification`, `NewPrizeNotification`, `LiveDrawAlertNotification`, `AdminBroadcastNotification`).

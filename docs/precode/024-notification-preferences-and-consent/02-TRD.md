# 02 — Technical Requirements Document (TRD): Fix Notification Preference Persistence & Enforce User Consent (`024-notification-preferences-and-consent`)

## 1. System Topology & Root-Cause Architecture
Feature `024-notification-preferences-and-consent` fixes the complete notification preference lifecycle across **Next.js 16 + TanStack Query (`frontend/`)** and **Laravel 11 Notifications + Queue Workers (`backend/`)**:

1. **Root Cause 1 — Frontend JSend Double-Unwrapping Defect (`notifications.ts` & `NotificationPreferencesModal.tsx`)**:
   - `frontend/src/lib/api/client.ts` line 63 defines `apiClient.interceptors.response.use((response) => response.data)`.
   - When `GET /api/v1/notifications/preferences` returns `{ status: "success", data: { course_announcements: false, prize_draw_promotions: true, admin_broadcasts: true } }`, `apiClient.get()` resolves to `{ status: "success", data: { ... } }`, and `fetchNotificationPreferences()` in `frontend/src/lib/api/notifications.ts` returns `response.data`, which is **already** `{ course_announcements: false, prize_draw_promotions: true, admin_broadcasts: true }`.
   - However, `NotificationPreferencesModal.tsx` line 41 computed:
     ```ts
     const serverPrefs: NotificationPreferencesData = {
       ...DEFAULT_PREFS,
       ...data?.data,
     };
     ```
     Because `data` is already the inner `NotificationPreferencesData` object, `data?.data` evaluated to `undefined`! Spreading `undefined` over `DEFAULT_PREFS` (`{ course_announcements: true, prize_draw_promotions: true, admin_broadcasts: true }`) caused every preference to display as `true` whenever the modal reopened or the page refreshed.
   - **Engineering Fix**:
     - Normalize the return type in `frontend/src/lib/api/notifications.ts` via `normalizeNotificationPreferences(payload)` so both `fetchNotificationPreferences()` and `updateNotificationPreferences()` deterministically return `NotificationPreferencesData` (`{ course_announcements: boolean, prize_draw_promotions: boolean, admin_broadcasts: boolean }`).
     - In `NotificationPreferencesModal.tsx`, read booleans directly from `data`, reset `userEdits` whenever `open` changes or the user cancels, call `await queryClient.cancelQueries({ queryKey: ['notifications', 'preferences'] })` + `queryClient.setQueryData(['notifications', 'preferences'], savedPrefs)` on mutation success, and surface an error toast while keeping the modal open on mutation error.

2. **Root Cause 2 — Backend Delivery & Queued-Job Consent Enforcement (`User.php`, Notification Classes, Services)**:
   - Previously:
     - `NewCourseNotification`, `NewPrizeNotification`, and `LiveDrawAlertNotification` returned `['mail', 'database']` unconditionally in `via()`, ignoring `notification_preferences`.
     - `AdminBroadcastNotification` only skipped `'mail'` when `admin_broadcasts === false` (`via()` still returned `['database']`), and none of the 4 classes implemented `shouldSend(object $notifiable, string $channel): bool` to stop already-queued jobs when a user disables a category after queueing.
   - **Engineering Fix**:
     - Add `$user->allowsNotificationCategory(string $category, bool $refresh = false): bool` on `backend/app/Models/User.php`.
     - Enforce `$notifiable->allowsNotificationCategory(...)` in both `via()` (returning `[]` when disabled) and `shouldSend(object $notifiable, string $channel): bool` (with `refresh: true` to query fresh DB state at worker execution time) across:
       - `NewCourseNotification` (`course_announcements`)
       - `NewPrizeNotification` (`prize_draw_promotions`)
       - `LiveDrawAlertNotification` (`prize_draw_promotions` — Option `13A`)
       - `AdminBroadcastNotification` (`admin_broadcasts`)
     - Add pre-dispatch filtering (`with('notificationPreferences')` + `allowsNotificationCategory()`) in `AdminCourseService.php` (`createCourse`, `toggleStatus`) and `DrawLifecycleService.php` (`publish`), and pass signed `unsubscribeUrl` into `NewCourseNotification::toMail()` and `NewPrizeNotification::toMail()`.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in `024-notification-preferences-and-consent` |
|---|---|---|
| **Frontend State & Cache** | React 19 + TanStack Query v5 (`useQuery`, `useMutation`) | Deterministic `NotificationPreferencesData` normalization, optimistic/cache sync, and dirty-state reset |
| **Frontend Modal UI** | `NotificationPreferencesModal.tsx` (`shadcn/ui` `Dialog` + `role="switch"`) | Accessible preference toggles, updated transactional note (`13A`), and error handling |
| **Backend Domain Model** | Laravel 11 Eloquent (`User.php`, `NotificationPreference.php`) | Authoritative `allowsNotificationCategory($category, $refresh)` consent check |
| **Backend Notification Pipeline** | Laravel Notifications (`ShouldQueue`, `via()`, `shouldSend()`) | Queue-time and worker delivery-time consent enforcement across `mail` and `database` |
| **Automated Verification** | PHPUnit 11 (`NotificationPreferenceEnforcementTest.php`) + Node Test Runner | End-to-end persistence, queue-time, worker delivery-time, and signed unsubscribe tests |

---

## 3. Security & Privacy Boundary Invariants
1. **Authenticated Preference Ownership**:
   - `GET /api/v1/notifications/preferences` and `PUT /api/v1/notifications/preferences` are protected by `auth:sanctum` and mutate only `$request->user()->id`.
2. **Cryptographically Signed One-Click Unsubscribe**:
   - `GET|POST /api/v1/notifications/unsubscribe?user={user}&category={category}` validates `$request->hasValidSignature()` (`403` on tampered URLs) and restricts `{category}` to `['course_announcements', 'prize_draw_promotions', 'admin_broadcasts']`.

---

## 4. Performance Budgets
- **Preference Save Latency**: $\le 150\text{ms}$ (`updateOrCreate` indexed by unique `user_id`).
- **Batch Dispatch Memory Safety**: `AdminCourseService`, `DrawLifecycleService`, and `AdminBroadcastService` use `chunkById(200)` with `with('notificationPreferences')` to prevent N+1 queries.

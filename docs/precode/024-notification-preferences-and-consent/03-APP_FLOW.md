# 03 — Application Flow & 5-State UI Matrix: Fix Notification Preference Persistence & Enforce User Consent (`024-notification-preferences-and-consent`)

## 1. End-to-End Preference Persistence & Delivery Enforcement Flow

```mermaid
flowchart TD
    OpenModal["Authenticated User Opens NotificationPreferencesModal"] --> FetchAPI["GET /api/v1/notifications/preferences"]
    FetchAPI --> Normalize["normalizeNotificationPreferences() Preserves Exact Booleans (false !== undefined)"]
    Normalize --> ToggleSwitch["User Disables Category (e.g. course_announcements = false) & Clicks Save"]
    ToggleSwitch --> PutAPI["PUT /api/v1/notifications/preferences -> Persists false in notification_preferences"]
    PutAPI --> CacheUpdate["Cancel In-Flight Queries + setQueryData(['notifications', 'preferences'], savedPrefs)"]
    CacheUpdate --> EventTrigger["Backend Event Fires (New Course / New Prize / Live Draw Alert / Admin Broadcast)"]
    EventTrigger --> PreDispatch{"Service Pre-Dispatch Check: user->allowsNotificationCategory(category)?"}
    PreDispatch -- "false (Opted Out)" --> SkipDispatch["Skip User Immediately (0 Jobs Queued)"]
    PreDispatch -- "true (Opted In at Queue Time)" --> QueueJob["Job Queued -> Worker Executes Notification"]
    QueueJob --> WorkerCheck{"via() & shouldSend(notifiable, channel) with refresh: true"}
    WorkerCheck -- "false (Disabled After Queueing)" --> SuppressDelivery["Suppress Both mail & database Delivery"]
    WorkerCheck -- "true (Still Enabled)" --> Deliver["Deliver Notification (With Signed Unsubscribe Link in Email)"]
```

---

## 2. Sequence Diagram: Preference Save, Reopen & Queued-Job Suppression

```mermaid
sequenceDiagram
    actor U as Authenticated User
    participant M as NotificationPreferencesModal.tsx
    participant API as NotificationPreferenceController
    participant DB as MySQL (notification_preferences)
    participant W as Queue Worker (NewCourseNotification)

    U->>M: Opens Notification Settings
    M->>API: GET /api/v1/notifications/preferences
    API->>DB: FirstOrCreate preferences row
    API-->>M: JSend { status: "success", data: { course_announcements: true, ... } }
    U->>M: Toggles course_announcements -> false & clicks Save
    M->>API: PUT /api/v1/notifications/preferences { course_announcements: false, ... }
    API->>DB: Update course_announcements = 0
    API-->>M: Returns updated preferences { course_announcements: false, ... }
    M->>M: setQueryData(['notifications', 'preferences'], saved) & clears userEdits
    U->>M: Reopens modal or refreshes page
    M-->>U: Displays course_announcements = false (aria-checked="false")
    W->>DB: shouldSend() calls allowsNotificationCategory('course_announcements', refresh: true) -> false
    W-->>W: Aborts mail and database delivery
```

---

## 3. Comprehensive 5-State UI Matrix (`Idle`, `Loading`, `Success`, `Error`, `Empty`)

| Surface / Component | `Idle` State | `Loading` State | `Success` State | `Error` State | `Empty` State |
|---|---|---|---|---|---|
| **1. Notification Preferences Modal (`NotificationPreferencesModal.tsx`)** | Displays the 3 category switches (`course_announcements`, `prize_draw_promotions`, `admin_broadcasts`) reflecting the exact persisted backend booleans (`true` or `false`), plus the accurate transactional notice (`13A`). | While initial `GET /api/v1/notifications/preferences` is loading (`isLoading`), switches are disabled (`disabled:opacity-50`) and Save button shows a spinner when `mutation.isPending`. | Clicking Save persists to MySQL, updates `['notifications', 'preferences']` cache immediately, shows localized `Sonner` success toast (`تم حفظ تفضيلات الإشعارات بنجاح`), and closes modal. | If `PUT /api/v1/notifications/preferences` fails, shows localized `Sonner` error toast (`تعذر حفظ التفضيلات`), keeps modal open, and preserves the user's current toggle state for retry. | If a newly registered user has no row in `notification_preferences` yet, backend `firstOrCreate` initializes `{ true, true, true }` once and returns it deterministically. |
| **2. Notification Drawer Settings Entry (`NotificationDrawer.tsx`)** | Authenticated users see the gear icon button (`إعدادات الإشعارات` / `Notification Settings`) in the drawer header. | Opening the settings modal transitions smoothly without closing or resetting the underlying auth session. | Clicking the gear icon opens `NotificationPreferencesModal` with fresh or cached preferences. | If the user is unauthenticated (`!isAuthenticated`), `NotificationDrawer` shows the guest sign-in prompt instead of preference toggles. | When an authenticated user has `0` notifications in their feed, the gear icon remains accessible in the drawer header so they can still configure their preferences. |
| **3. One-Click Email Unsubscribe Endpoint (`/api/v1/notifications/unsubscribe?user={user}&category={category}`)** | Signed link embedded in footer of `NewCourseNotification`, `NewPrizeNotification`, and `AdminBroadcastNotification` emails. | Clicking link executes a lightweight signed HTTP request (`< 50ms`). | Updates `$category => false` in `notification_preferences` and renders localized confirmation page (`تم إلغاء الاشتراك بنجاح`). | If signature is expired or tampered (`!hasValidSignature()`), returns `403 Invalid or expired unsubscribe link`. | If the user already unsubscribed previously, idempotently keeps `$category = false` and displays the confirmation page. |

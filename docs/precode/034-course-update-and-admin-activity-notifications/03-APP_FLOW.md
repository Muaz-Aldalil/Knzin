# 03 — Application Flow & 6-State UI Matrix (`034`)

## 1. End-to-End Notification Dispatch & Consumption Flow

```mermaid
flowchart TD
    A["Admin Mutates Course or Part in /admin/courses or /admin/courses/[id]"] --> B["AdminCourseController -> AdminCourseService"]
    B --> C["DB::transaction: Persist Course/Part Mutation + AdminAuditLog"]
    C --> D["Increment course.content_version (v -> v+1)"]
    D --> E["DB::afterCommit: dispatchCourseActivityNotifications()"]
    E --> F["1. Admin Ops Channel (category: admin_ops)"]
    E --> G["2. Learner & My Activity Channel (category: course_updates)"]
    F --> H["Persist to notifications table (Admin & Sales tab) + Send Email"]
    G --> I["Persist to notifications table (My Activity tab) + Send Email"]
    H --> J["Frontend Mutation onSuccess: invalidateQueries(['notifications'])"]
    I --> J
    J --> K["NotificationBell + NotificationDrawer Update Both Tabs Instantly"]
```

## 2. 6-State UI Matrix (Idle, Loading, Empty, Error, Success / Populated, Edge)

| State | Surface | Visual & Behavioral Specification |
| :--- | :--- | :--- |
| **1. Idle** | `NotificationBell` & Closed `NotificationDrawer` | Displays the top-bar `NotificationBell` icon with live `<bdi>{unreadCount}</bdi>` badge and polls `['notifications', 'unread-count']` every 20s while visible and online. |
| **2. Loading** | `NotificationDrawer` / `NotificationsPage` | Displays centered `Loader2` spinner with localized status copy (`جاري تحميل الإشعارات...` / `Loading notifications...`) while fetching scoped notifications (`scope=learner` or `scope=admin`). |
| **3. Empty** | `NotificationDrawer` (`My Activity` or `Admin & Sales` tab) | Renders `BellOff` icon with scoped empty-state copy (`لا توجد إشعارات حالياً` / `No notifications yet`). |
| **4. Error** | Backend SMTP / Frontend API | Backend: SMTP transport exceptions are caught and logged without blocking `'database'` in-app persistence. Frontend: Mutation errors show `sonner` toast without corrupting cached unread counts. |
| **5. Success (Populated Admin & Sales + My Activity Tabs)** | `NotificationDrawer` (`scope=admin` & `scope=learner`) | **Success** state renders `AdminCourseActivityNotification` in `Admin & Sales` (`ShieldAlert` indigo badge, USD price chip `$13.00 USD`, CTA to `/admin/courses/{id}`) and `CourseContentUpdatedNotification` in `My Activity` (`RefreshCw` sky badge, `Refresh & View Course` button). |
| **6. Edge / Dual-Persona Auto-Switch** | `NotificationDrawer` + `NotificationBell` | When an Admin edits a course or deletes a part, both `learner_unread_count` (`My Activity`) and `admin_unread_count` (`Admin & Sales`) increment immediately; badge wraps counts in `<bdi>` for RTL/LTR safety. |

## 3. Route & Deep-Link Resolution Matrix
- **Admin Ops Course Notification (`category = admin_ops`, `entity_type = course`)**:
  - `action_type`: `'navigate'`
  - `action_url`: `'/admin/courses/' . $course->id`
  - `resolveNotificationDestination()` routes the Admin directly to the course editor `/admin/courses/{id}`.
- **Learner & Admin `My Activity` Course Update Notification (`category = course_updates`, `entity_type = course`)**:
  - `action_type`: `'refresh_course'`
  - `action_url`: `'/courses/' . $course->slug`
  - Clicking the card or button invalidates `['courses']`, `['catalog']`, `['learner', 'courses']`, and `['course', slug]` before navigating.

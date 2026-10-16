# Phase 1 Data Model & State Contracts: 016-mobile-social-bottom-navigation

**Feature Branch**: `016-mobile-social-bottom-navigation`  
**Date**: 2026-10-14  

---

## 1. Database Persistence Impact
- **Migrations Required**: `0` (None).
- All data displayed in the mobile navigation bar, wallet pill, notification drawer, and learner dashboard is read from existing backend endpoints:
  - `GET /api/v1/notifications` → `useNotifications()` (`unreadCount: number`, `notifications: NotificationRecord[]`)
  - `GET /api/v1/learner/dashboard` → `useLearnerDashboard()` (`summary.total_tickets_count: number`, `enrolledCourses: EnrolledCourseItem[]`)
  - `GET /api/v1/learner/tickets` → `useLearnerTickets()` (`totalTickets: number`, `tickets: LearnerTicket[]`)
  - `GET /api/v1/admin/me` → `useAdminAccess(token)` (`isAdmin: boolean`, `capabilities: AdminCapability[]`)

---

## 2. UI Navigation State Model (`HeaderHUD.tsx`)

### 2.1 Exclusive Active Tab Derivation
To guarantee that at most **one** of the 5 bottom tabs displays the active indicator (`bg-primary` top bar + `text-primary font-bold`) at any given moment:

```typescript
const isCourseLearnRoute = /^\/courses\/[^/]+\/learn(?:\/|$)/.test(pathname);
const isDrawerActive = isNotificationDrawerOpen || isMobileMenuOpen;

const isHomeTabActive =
  !isDrawerActive &&
  !isCourseLearnRoute &&
  (pathname === '/' || pathname.startsWith('/courses'));
const isDrawsTabActive =
  !isDrawerActive &&
  (pathname.startsWith('/raffle') || pathname.startsWith('/draws'));
const isLearningTabActive =
  !isDrawerActive &&
  (isCourseLearnRoute ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/course-player') ||
    pathname.startsWith('/lessons') ||
    pathname.startsWith('/tickets'));
const isNotificationsTabActive =
  isNotificationDrawerOpen ||
  (!isMobileMenuOpen && pathname.startsWith('/notifications'));
const isProfileTabActive =
  !isNotificationDrawerOpen &&
  (isMobileMenuOpen ||
    pathname.startsWith('/affiliate') ||
    pathname.startsWith('/account') ||
    pathname.startsWith('/orders') ||
    pathname.startsWith('/profile') ||
    pathname.startsWith('/auth'));
```

### 2.2 Mutual Exclusion, Re-Tap Scroll & Auto-Close Drawer Transitions

| User / Viewport Event | `isNotificationDrawerOpen` | `isMobileMenuOpen` | Resulting Navigation / Overlay State |
| :--- | :--- | :--- | :--- |
| Tap **Tab 1 (`Home`)**, **Tab 2 (`Draws`)**, or **Tab 3 (`My Learning`)** | `false` | `false` | Closes any open drawer and routes to `/`, `/raffle`, or `/dashboard`. If `pathname` already equals the target root path, calls `window.scrollTo({ top: 0, behavior: 'smooth' })`. |
| Tap **Tab 4 (`Notifications`)** | `!prev` | `false` | Closes `MobileNavSheet` (if open) and toggles `NotificationDrawer`. |
| Tap **Tab 5 (`Profile`)** | `false` | `!prev` | Closes `NotificationDrawer` (if open) and toggles `MobileNavSheet`. |
| Route `pathname` changes (`useEffect([pathname])`) | `false` | `false` | Automatically closes `isMobileMenuOpen`, `isNotificationDrawerOpen`, and `isTicketsDrawerOpen`. |
| Viewport crosses `>= 1024px` (`matchMedia('(min-width: 1024px)')`) | *(unchanged)* | `false` | Automatically closes `isMobileMenuOpen` so mobile sheet never lingers on desktop. |


# 03 - App Flow & State Machine: Mobile Social-Media Bottom Navigation
**Feature / Scope:** Mobile 5-Tab Bottom Bar, Top Header Wallet Pill, Guest Notification Prompt & Dashboard Tickets Drawer  
**Author:** Antigravity Senior Engineering Agent & Muaz-v3  
**Status:** APPROVED  
**Date:** 2026-10-15  

---

## 1. Route Map & Navigation Hierarchy

| Slot / Trigger | Surface (`< 1024px`) | Target Route / Component | Access Level | Exclusive Active State Condition (`isDrawerActive = isNotificationDrawerOpen \|\| isMobileMenuOpen`, `isCourseLearnRoute = /^\/courses\/[^/]+\/learn(?:\/\|$)/.test(pathname)`) |
| :--- | :--- | :--- | :--- | :--- |
| **Top Start: Brand Logo** | Top Header (`h-16`) | `/` (`CatalogPage`) | Public | N/A (Brand Anchor) |
| **Top End: Search Button** | Top Header (`lg:hidden`) | `SearchCommandDialog` | Public | `isSearchOpen === true` |
| **Top End: Wallet Pill** | Top Header (`lg:hidden`) | `/affiliate` (`AffiliatePortal`) | Public / Auth | `pathname.startsWith('/affiliate')` |
| **Bottom Tab 1: Home** | Bottom Bar (`grid-cols-5`) | `/` (`CatalogPage` & `/courses/[slug]`) | Public | `!isDrawerActive && !isCourseLearnRoute && (pathname === '/' \|\| pathname.startsWith('/courses'))` |
| **Bottom Tab 2: Draws** | Bottom Bar (`grid-cols-5`) | `/raffle` (`DrawsArena` & `/draws`) | Public | `!isDrawerActive && (pathname.startsWith('/raffle') \|\| pathname.startsWith('/draws'))` |
| **Bottom Tab 3: My Learning** | Bottom Bar (`grid-cols-5`) | `/dashboard` (`LearnerDashboardView`, `/courses/[slug]/learn`, `/course-player`, `/lessons`, `/tickets`) | Public (Prompt) / Auth | `!isDrawerActive && (isCourseLearnRoute \|\| pathname.startsWith('/dashboard') \|\| pathname.startsWith('/course-player') \|\| pathname.startsWith('/lessons') \|\| pathname.startsWith('/tickets'))` |
| **Bottom Tab 4: Notifications**| Bottom Bar (`grid-cols-5`) | `NotificationDrawer` (`/notifications`) | Public (Prompt) / Auth | `isNotificationDrawerOpen \|\| (!isMobileMenuOpen && pathname.startsWith('/notifications'))` |
| **Bottom Tab 5: Profile** | Bottom Bar (`grid-cols-5`) | `MobileNavSheet` (`/affiliate`, `/account`, `/orders`, `/profile`, `/auth`) | Public / Auth / Admin | `!isNotificationDrawerOpen && (isMobileMenuOpen \|\| pathname.startsWith('/affiliate') \|\| pathname.startsWith('/account') \|\| pathname.startsWith('/orders') \|\| pathname.startsWith('/profile') \|\| pathname.startsWith('/auth'))` |
| **Dashboard Metric 3: Tickets**| `/dashboard` Card | `TicketLedgerDrawer` | Auth | `isTicketsDrawerOpen === true` |

---

## 2. Mermaid Interaction Flowchart & State Machine

```mermaid
flowchart TD
    A["Mobile Viewport (< 1024px / lg:hidden)"] --> B["Top Header Bar (Logo + Search + Wallet Pill)"]
    A --> C["Fixed Bottom Social Bar (5 Evenly Distributed Tabs)"]

    B -->|Tap Search| D["Open SearchCommandDialog"]
    B -->|Tap Wallet Pill| E["Navigate to /affiliate (Wallet & Earnings)"]

    C -->|Tab 1: Home| F["Navigate to / (Hero & Courses Catalog)"]
    C -->|Tab 2: Draws| G["Navigate to /raffle (Live Draws & Transparency)"]
    C -->|Tab 3: My Learning| H["Navigate to /dashboard (LearnerDashboardView)"]
    C -->|Tab 4: Notifications| I["Open NotificationDrawer"]
    C -->|Tab 5: Profile| J["Open MobileNavSheet (Account, Settings & Secondary Links)"]

    H --> K{"Is User Signed In?"}
    K -->|Yes| L["Render Enrolled Courses + Clickable Active Raffle Tickets Card"]
    L -->|Tap Tickets Card| M["Open TicketLedgerDrawer (Serial Numbers & Draw Status)"]
    K -->|No (Guest)| N["Render Sign In to Your Learning Hub Card (/auth/login?redirect=/dashboard)"]

    I --> O{"Is User Signed In?"}
    O -->|Yes| P["Render Real Notifications List + Unread Filter + Mark All Read"]
    O -->|No (Guest)| Q["Render 'Sign in to get notified' Prompt + Sign In CTA (/auth/login)"]

    J --> R["Secondary Links (/affiliate, /dashboard, /admin if isAdmin) + How It Works + Tour Replay + Theme & Language Toggles"]
```

---

## 3. The 5-State UI Matrix

Every interactive surface touched by the mobile navigation architecture explicitly handles all 5 mandatory UI states:

| Surface / Component | 1. Idle State | 2. Loading State | 3. Success State | 4. Error State | 5. Empty State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bottom Social Navigation Bar (`HeaderHUD.tsx`)** | 5 evenly spaced icons + micro-labels; active route displays top `bg-primary` pill indicator and `text-primary font-bold`. | Instantaneous client-side transition with top `NavigationProgressBar`; logout button in Profile sheet shows `Loader2 animate-spin`. | Active indicator smoothly shifts to new tab (`aria-current="page"`); re-tapping an active route tab smoothly scrolls to top (`window.scrollTo({ top: 0, behavior: 'smooth' })`); drawers open with `250ms` ease-out transition. | If auth probe fails (`401/403`), falls back safely to Guest mode (`!user`, `!isAdmin`) without crashing the header. | When `unreadCount === 0` or `!user`, no notification badge is rendered (zero visual clutter or fake counts). |
| **Notification Drawer (`NotificationDrawer.tsx`)** | Closed portal (`isOpen === false`); bottom `Bell` tab rests in inactive color with real unread badge if `unreadCount > 0`. | Displays centered `Loader2 animate-spin` spinner with `"جارٍ تحميل الإشعارات..."` / `"Loading notifications..."`. | Renders scrollable list of `NotificationItem` cards with one-tap mark-as-read and scope switcher for admins (`{effectiveIsAdmin && (`). | API error falls back gracefully to empty list with retry on next open without throwing unhandled runtime exceptions. | **Authenticated**: Shows `Inbox`/`BellOff` icon (`"لا توجد إشعارات بعد"`). **Guest (`!token`)**: Shows `"سجّل الدخول لتلقي الإشعارات"` / `"Sign in to get notified"` with `/auth/login` CTA button. |
| **My Learning & Tickets (`LearnerDashboardView.tsx`)** | Displays 3 KPI metric cards (Enrolled, Completed, Active Raffle Tickets button) + Enrolled Courses grid. | Renders 3-card + hero pulse skeleton (`animate-pulse`) while fetching `/api/v1/learner/dashboard`. | Tapping Metric 3 (`Active Raffle Tickets`) opens `TicketLedgerDrawer` listing all earned ticket serial numbers. | Renders red alert banner (`AlertCircle`) with `"تعذر تحميل لوحة التدريب"` and a `"إعادة المحاولة"` (`Try Again`) button calling `refetch()`. | **Guest**: Renders `"تسجيل الدخول إلى لوحة التدريب"` CTA card. **0 Courses**: Renders `"لم تشترك في أي دورة مهنية بعد"` with `"استكشف دليل الدورات"` CTA. |
| **Profile & Secondary Sheet (`MobileNavSheet.tsx`)** | Closed `<Sheet>`; 5th bottom tab shows user initial avatar (or `UserIcon` for guests). | If user clicks Sign Out (`isLoggingOut === true`), button locks (`disabled`) and renders `Loader2 animate-spin`. | Selecting any route link, Theme toggle, Language toggle, Interactive Tour replay, or How It Works action executes and closes the sheet cleanly. | If Google OAuth or logout fails, `finally` block guarantees deterministic redirect to `/${locale}/auth/login?logged_out=1`. | For unauthenticated guests, hides `USER_MENU_ITEMS` and `Admin Dashboard` link and displays prominent `"تسجيل الدخول / حساب جديد"` + Google Sign-In buttons. |

---

## 4. Session & Auth Sequence

```mermaid
sequenceDiagram
    participant U as Mobile User (<1024px)
    participant H as HeaderHUD (Bottom Bar)
    participant ND as NotificationDrawer
    participant LD as LearnerDashboardView
    participant TD as TicketLedgerDrawer

    U->>H: Taps Tab 4 (Notifications Bell)
    H->>ND: setIsNotificationDrawerOpen(true)
    alt Guest (!token)
        ND-->>U: Displays "Sign in to get notified" + CTA to /auth/login
    else Authenticated Learner/Admin
        ND-->>U: Displays real notifications & unreadCount badge
    end

    U->>H: Taps Tab 3 (My Learning /dashboard)
    H->>LD: Navigates to /dashboard
    alt Authenticated Learner
        LD-->>U: Shows Courses + Interactive "Active Raffle Tickets" Card
        U->>LD: Taps "Active Raffle Tickets" Card
        LD->>TD: setIsTicketsDrawerOpen(true)
        TD-->>U: Opens TicketLedgerDrawer with ticket serials
    else Guest (!token)
        LD-->>U: Shows "Sign In to Your Learning Hub" Card
    end
```

---

## 5. Edge & Resilience Protocols
- **Mutual Exclusion & Auto-Close of Drawers**: Opening `NotificationDrawer` closes `MobileNavSheet` and vice versa; changing `[pathname]` or resizing across `1024px` (`window.matchMedia('(min-width: 1024px)')`) automatically closes open mobile drawers.
- **Tour Spotlight Bottom-Bar Auto-Flip**: When `TourSpotlightOverlay.tsx` spotlights a bottom-bar element (`public-tickets` or `public-menu` with `placement: 'bottom'`), it auto-flips the `220px` tooltip above `targetRect.top - popoverHeight - 12` so it never covers the spotlighted bottom tab.
- **Ultra-Narrow Viewport Resilience (`< 340px`)**: Micro-labels use `truncate max-w-full px-0.5 max-[340px]:sr-only` so icons never overflow horizontally on compact 320px screens while preserving screen-reader labels.
- **iOS / Android Safe Area Support**: Bottom bar includes `pb-[env(safe-area-inset-bottom)]` so home-indicator bars on modern iPhones and Android devices never overlap the 5 tab buttons.

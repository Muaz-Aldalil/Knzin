# Feature Specification: Mobile Social-Media Bottom Navigation

**Feature Branch**: `016-mobile-social-bottom-navigation`

**Created**: 2026-10-14

**Status**: Approved

**Input**: User description: "Replace the existing hamburger menu navigation with a mobile-only social-media-style bottom navigation bar (< 1024px) with 5 tabs (Home, Draws, My Learning, Notifications, Profile), move the mobile ticket counter into the Learner Dashboard while adding a Wallet pill to the mobile top header, and preserve desktop navigation 100% unchanged."

**Governing Pre-Code Documents**:
- [01-PRD.md](file:///D:/Work%20Projects/Knzin%20Project/docs/precode/mobile-social-nav/01-PRD.md) through [06-IMPLEMENTATION_PLAN.md](file:///D:/Work%20Projects/Knzin%20Project/docs/precode/mobile-social-nav/06-IMPLEMENTATION_PLAN.md)
- [IDE_IMPLEMENTATION_PROMPT.md](file:///D:/Work%20Projects/Knzin%20Project/docs/precode/mobile-social-nav/IDE_IMPLEMENTATION_PROMPT.md)

---

## Clarifications

### Session 2026-10-14
- Q: Where should the mobile social-media-style navigation bar be positioned on screens below `lg` (`1024px`)? → A: Fixed at the bottom of the mobile viewport (`bottom-0`) with safe-area padding and content/WhatsApp button clearance.
- Q: How many primary tabs should appear in the mobile bottom navigation bar, and which destinations should have 1-tap access? → A: 5 tabs ordered from logical Start to End: `[1] Home (/)` (hosts the Courses catalog), `[2] Draws (/raffle)`, `[3] My Learning (/dashboard)` (center tab), `[4] Notifications (Drawer)`, and `[5] Profile (Account/Menu Sheet)`, so the app is as simple and familiar as a mainstream social media app.
- Q: Should the mobile social bar display icons only or icons with compact micro-labels? → A: Recognizable icon + active top indicator bar + compact micro-label (`10px–11px`, hidden via `sr-only` on ultra-narrow `< 340px` viewports, with `aria-label` and `title` always present).
- Q: When a Guest (not signed in) taps the Notifications tab in the bottom bar, how should it behave? → A: Always open the Notification Drawer for both signed-in users and guests; when the user is not signed in, display a localized prompt inside the drawer ("Sign in to get notified" / "سجّل الدخول لتلقي الإشعارات") with a direct Sign-In CTA button.
- Q: With the 5-tab social bar at the bottom, what should remain in the top mobile header bar (`< 1024px`) and how should Tickets and Wallet behave? → A: Keep Brand Logo on the start + Search icon and a Wallet pill (linking to `/affiliate`) on the end; remove the mobile top Ticket counter from the header and place interactive Ticket Ledger access inside the Learner Dashboard (`/dashboard`) on the Active Raffle Tickets metric card.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 5-Tab Bottom Social-Media Navigation on Mobile (Priority: P1)

Mobile and tablet visitors (`< 1024px`) navigate KNZiN using a fixed 5-tab bottom navigation bar (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`) instead of a top-corner hamburger button, while desktop users (`>= 1024px`) continue using the existing desktop top navbar without any change.

**Why this priority**: This is the core client requirement—transforming mobile navigation into an immediately familiar, one-thumb social-media dock simple enough for a 10-year-old to use while strictly preserving the desktop experience.

**Independent Test**: Render any public or learner page at `< 1024px` (`375px` mobile and `768px` tablet) and at `>= 1024px` (`1024px` and `1280px` desktop). Confirm the 5-tab bottom bar and streamlined top header appear only below `1024px` and desktop navigation is 100% unchanged at `>= 1024px`.

**Acceptance Scenarios**:

1. **Given** a viewport width below `1024px`, **When** any public or learner page renders, **Then** the top hamburger button is absent and a fixed 5-tab bottom bar (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`) is displayed with evenly distributed icons, compact micro-labels, and an active indicator on the current destination.
2. **Given** a viewport width of `1024px` or wider, **When** any page renders, **Then** the mobile bottom navigation bar and mobile top Wallet pill are completely hidden and the existing desktop navigation bar renders unchanged.
3. **Given** Arabic (`dir="rtl"`) or English (`dir="ltr"`) locale active on `< 1024px`, **When** the bottom bar renders, **Then** the 5 tabs flow from logical Start to End (`الرئيسية → السحوبات → دوراتي → الإشعارات → حسابي` in RTL; `Home → Draws → My Learning → Alerts → Profile` in LTR) using strictly CSS Logical Properties.

---

### User Story 2 - Authentic Notification Badge & Guest Notification Drawer Prompt (Priority: P1)

Mobile users tap the 4th bottom tab (`Notifications`) to open the Notification Drawer. Authenticated users see a genuine unread count badge only when unread notifications exist (`unreadCount > 0`), while unauthenticated guests see no badge and receive a clear "Sign in to get notified" prompt inside the opened drawer.

**Why this priority**: Ensures the social-media notification tab works reliably for both guests and signed-in learners without fabricating unread counts or causing jarring full-page redirects for guests.

**Independent Test**: Tap the bottom `Notifications` tab as an unauthenticated guest (verifying no badge and the in-drawer sign-in CTA) and as an authenticated user with `unreadCount === 0` vs `unreadCount > 0`.

**Acceptance Scenarios**:

1. **Given** an authenticated user with `unreadCount > 0` on `< 1024px`, **When** the bottom navigation bar renders, **Then** the `Notifications` tab displays a numeric badge (`unreadCount` or `99+` wrapped in `<bdi dir="ltr">`) and tapping the tab opens the Notification Drawer.
2. **Given** an authenticated user with `unreadCount === 0` or an unauthenticated guest, **When** the bottom navigation bar renders, **Then** no notification badge is displayed on the `Notifications` tab.
3. **Given** an unauthenticated guest on `< 1024px`, **When** they tap the `Notifications` tab, **Then** the Notification Drawer opens displaying a localized prompt ("سجّل الدخول لتلقي الإشعارات" / "Sign in to get notified") and a direct CTA button to `/auth/login`.

---

### User Story 3 - Streamlined Mobile Top Header Wallet Pill & Dashboard Ticket Ledger (Priority: P1)

On mobile viewports (`< 1024px`), the top header bar displays the Brand Logo on the start and the Search trigger + Wallet Balance pill (linking to `/affiliate`) on the end, while promotional Raffle Tickets are accessed inside the Learner Dashboard (`/dashboard`) by tapping the Active Raffle Tickets metric card to open the Ticket Ledger Drawer.

**Why this priority**: Declutters the mobile top bar while grouping earned promotional tickets alongside enrolled courses inside the Learner Dashboard (`My Learning` center tab).

**Independent Test**: On `< 1024px`, verify the top header contains only Brand Logo, Search button, and Wallet pill (`href="/affiliate"`), then navigate to `/dashboard` and tap the Active Raffle Tickets metric card to confirm `TicketLedgerDrawer` opens.

**Acceptance Scenarios**:

1. **Given** a mobile viewport (`< 1024px`), **When** the top header renders, **Then** it displays the Brand Logo on the start and the Search button + Wallet Balance pill on the end (hiding the duplicate top Notification Bell, top Ticket counter, and top guest Sign-In button).
2. **Given** a user tapping the mobile top Wallet Balance pill, **When** the navigation completes, **Then** the user arrives at `/affiliate` (Wallet & Earnings portal).
3. **Given** an authenticated learner on `/dashboard`, **When** they tap the `Active Raffle Tickets` metric card, **Then** the `TicketLedgerDrawer` opens displaying their promotional ticket serial numbers.

---

### User Story 4 - Profile Tab Secondary Navigation, Tour Visibility & Safe-Area Clearance (Priority: P2)

Mobile users tap the 5th bottom tab (`Profile`) to open the account & preferences sheet (`MobileNavSheet`), preserving access to all secondary routes (`Affiliate Portal`, `Referral`, `Transparency`, `My Learning Hub`, and `Admin Dashboard` for authorized admins), `How It Works`, `Interactive Tour` replay, `Theme` toggle, `Language` toggle, and Sign In / Sign Out, while the fixed bottom bar never overlaps page content, the footer, or the Floating WhatsApp button.

**Why this priority**: Preserves 100% of secondary functionality, accessibility, onboarding tour spotlight accuracy, and viewport ergonomics without visual collisions.

**Independent Test**: Tap the 5th tab (`Profile`) on `< 1024px` to verify all secondary links and preferences, trigger the Interactive Tour on mobile to verify visible bottom-tab spotlighting, and scroll to the page bottom to verify footer and Floating WhatsApp button clearance.

**Acceptance Scenarios**:

1. **Given** a user tapping the 5th bottom tab (`Profile`), **When** `MobileNavSheet` opens, **Then** all secondary navigation links, real ticket count trigger, `How It Works`, `Interactive Tour` replay, `Theme` toggle (`mobile-sheet-theme-toggle`), `Language` toggle (`mobile-sheet-language-toggle`), and auth actions are accessible.
2. **Given** the public onboarding tour running on `< 1024px` or `>= 1024px`, **When** steps `public-tickets` (`[data-tour="header-tickets"]`) and `public-menu` (`[data-tour="header-menu"]`) activate, **Then** the spotlight highlights the visible element for the current breakpoint (`width > 0 && height > 0`) and `TourSpotlightOverlay` automatically flips `placement: 'bottom'` above the bottom bar (`targetRect.top - popoverHeight - 12`) when `targetRect.bottom + popoverHeight + padding > viewportHeight`.
3. **Given** any public page scrolled to the bottom on `< 1024px`, **When** the fixed bottom bar is visible, **Then** the footer content is fully readable above the bar (`pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0`) and the Floating WhatsApp button sits above the bar (`bottom-20 lg:bottom-6`) without covering the `Profile` tab.

---

### Edge Cases

- **Drawer Mutual Exclusion & Auto-Close on Navigation/Resize**: If `NotificationDrawer` is open and the user taps `Profile` (or vice versa), the previously open drawer must close automatically so two overlays never stack. Additionally, mobile drawers close automatically when `pathname` changes or when the viewport crosses `>= 1024px` (`matchMedia('(min-width: 1024px)')`).
- **Exclusive Active Tab Highlight Across Complete Route Tree**: When `NotificationDrawer` or `MobileNavSheet` is open, only that drawer's tab highlights as active. When drawers are closed:
  - `Home` highlights on `/` and `/courses/*` (except `/courses/[slug]/learn`).
  - `Draws` highlights on `/raffle*` and `/draws*` (including `/draws/[id]/live`).
  - `My Learning` highlights on `/dashboard*`, `/courses/[slug]/learn`, `/course-player/*`, `/lessons/*`, and `/tickets*`.
  - `Notifications` highlights when `isNotificationDrawerOpen` is true or on `/notifications*`.
  - `Profile` highlights when `isMobileMenuOpen` is true or on `/affiliate*`, `/account*`, `/orders*`, `/profile*`, and `/auth*`.
- **Re-Tap Active Route Tab to Smooth-Scroll to Top**: Tapping an already-active root route tab (`Home` on `/`, `Draws` on `/raffle`, or `My Learning` on `/dashboard`) while drawers are closed smoothly scrolls the viewport to the top (`window.scrollTo({ top: 0, behavior: 'smooth' })`).
- **Ultra-Narrow Viewports (`320px–340px`)**: Micro-labels truncate cleanly and become `sr-only` below `340px` (`max-[340px]:sr-only`) so the 5-column grid never overflows horizontally.
- **Short Mobile Viewports (`<= 667px` height)**: `MobileNavSheet` enables vertical scrolling (`overflow-y-auto`) so the Theme and Language toggles at the bottom of the sheet are never clipped.
- **Device Safe Areas**: Modern iOS/Android home indicator bars are cleared via `pb-[env(safe-area-inset-bottom)]`.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST replace the mobile hamburger trigger with a fixed 5-tab bottom navigation bar ONLY on viewports below `1024px` (`lg:hidden`), preserving the desktop navigation (`>= 1024px`, `lg:flex`) 100% unchanged.
- **FR-002**: System MUST distribute 5 tabs evenly across the mobile bottom bar (`grid-cols-5`) from logical Start to End: `Home` (`/`), `Draws` (`/raffle`), `My Learning` (`/dashboard`), `Notifications` (`NotificationDrawer`), and `Profile` (`MobileNavSheet`).
- **FR-003**: Each bottom tab MUST render a top active indicator pill (`h-0.5 bg-primary`), a recognizable icon, a compact bilingual micro-label (`10px–11px`), a minimum `44x44px` touch target, keyboard focus ring (`focus-visible:ring-2`), and accurate `aria-current="page"` or `aria-expanded` attributes.
- **FR-004**: System MUST enforce mutual exclusion between `NotificationDrawer` and `MobileNavSheet`, auto-close mobile drawers on `[pathname]` transitions or `>= 1024px` breakpoint crossings, smooth-scroll to top when re-tapping an active root route tab, and ensure at most one bottom tab displays the active indicator at any time across the complete route tree.
- **FR-005**: System MUST display a notification badge on the bottom `Notifications` tab ONLY when the user is authenticated and real `unreadCount > 0` from `useNotifications()`.
- **FR-006**: System MUST allow unauthenticated guests (`!token`) to open `NotificationDrawer` from the bottom `Notifications` tab and display a localized sign-in prompt ("سجّل الدخول لتلقي الإشعارات" / "Sign in to get notified") with a CTA link to `/auth/login`, while preserving `{effectiveIsAdmin && (` verbatim in `NotificationDrawer.tsx` (`line 151`).
- **FR-007**: On viewports below `1024px`, the top header MUST display only the Brand Logo on the start and the Search button + Wallet Balance pill (linking to `/affiliate`, with `0` extra network calls) on the end, hiding the duplicate top Notification Bell, top Ticket counter, and top guest Sign-In button on `< 1024px`.
- **FR-008**: In the Learner Dashboard (`/dashboard`), the `Active Raffle Tickets` metric card MUST be interactive and open `TicketLedgerDrawer` when clicked so learners can inspect their promotional ticket serial numbers.
- **FR-009**: System MUST preserve all secondary navigation items, admin capability checks (`useAdminAccess`), theme/language toggles, real ticket count display, and interactive tour replay inside `MobileNavSheet`, resolve `data-tour` selectors to the visible element (`rect.width > 0 && rect.height > 0`) in `TourProvider.tsx`, and auto-flip `placement === 'bottom'` tooltips above the bottom bar in `TourSpotlightOverlay.tsx` when `targetRect.bottom + popoverHeight + padding > viewportHeight`.
- **FR-010**: System MUST prevent the fixed bottom navigation bar from overlapping page content, the footer (`pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0`), or the Floating WhatsApp button (`bottom-20 lg:bottom-6`), and use strictly CSS Logical Properties across all modified components.

### Key Entities *(read-only consumption)*

- **Authenticated User & Admin Capability State (`useAuth`, `useAdminAccess`)**: Determines whether the user is a Guest, Learner, or Administrator (`GET /api/v1/admin/me`) to render the profile initial badge, admin shield dot, and drawer contents.
- **Notification Summary (`useNotifications`)**: Supplies authoritative `unreadCount` and paginated notification items (`GET /api/v1/notifications`).
- **Learner Dashboard & Ticket Ledger (`useLearnerDashboard`, `useLearnerTickets`)**: Supplies `summary.total_tickets_count` and individual promotional ticket serial numbers (`GET /api/v1/learner/dashboard`, `GET /api/v1/learner/tickets`).

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `100%` of primary learner destinations (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`) are reachable in `1` tap from the bottom bar on mobile viewports (`< 1024px`), down from `2` taps via the former hamburger drawer.
- **SC-002**: `0` visual or DOM changes occur on desktop viewports (`>= 1024px`) for the top navigation bar, search bar, ticket counter, notification bell, wallet display, or user dropdown.
- **SC-003**: `100%` of existing frontend unit and invariant test files (`43/43` `.test.ts` files / `70/70` `describe` suites, including `NavbarDropdownInvariants.test.ts`, `RoleAwareNavigation.test.ts`, `NavigationInvariants.test.ts`, `NotificationDualPersonaInvariants.test.ts`, and `FirstVisitUserAndAdminJourneysInvariants.test.ts`) plus the new `MobileSocialNavigationInvariants.test.ts` (`44` files / `71` suites total) and TypeScript checks (`npx tsc --noEmit`) pass with `0` errors.
- **SC-004**: `0` physical directional CSS classes (`left-*`, `right-*`, `ml-*`, `mr-*`, `pl-*`, `pr-*`, `text-left`, `text-right`) are introduced in any modified navigation component.
- **SC-005**: `0` overlap occurs between the `64px` (`h-16`) mobile bottom navigation bar and page footer content, onboarding tour popovers, or the Floating WhatsApp button on viewports from `320px` to `1023px`.

---

## Verified Codebase Facts & Settled Decisions (Zero Assumptions)

- **Mobile/Desktop Breakpoint (`1024px`, `lg`)**: Verified in `frontend/src/components/layout/HeaderHUD.tsx` (lines `211`, `304`, `369`, `544`) and pinned in `frontend/src/tests/NavigationInvariants.test.ts` (lines `26–34`: `desktopBreakpointPx = 1024`, `tabletBreakpointRange = { min: 768, max: 1023 }`, `mobileBreakpointMax = 767`).
- **Wallet & Earnings Destination (`/affiliate`)**: Verified in `frontend/src/app/[locale]/affiliate/page.tsx` (lines `1–32`) and `frontend/src/lib/user-menu.ts` (`href: '/affiliate'`), which renders `<AffiliateDashboardView />` for both authenticated learners and unauthenticated guests.
- **Learner Dashboard Tickets Metric (`/dashboard`)**: Verified in `frontend/src/components/dashboard/LearnerDashboardView.tsx` (lines `193–206`), which renders Metric 3 (`summary.total_tickets_count`) and pairs with `frontend/src/components/layout/TicketLedgerDrawer.tsx` (`useLearnerTickets()`).
- **Header Stacking Context on Scroll (`backdrop-blur-md`)**: Verified in `frontend/src/components/layout/HeaderHUD.tsx` (lines `181–188`), where `<header>` applies `backdrop-blur-md` when `isScrolled === true` (`window.scrollY > 15`); therefore the fixed mobile bottom `<nav>` is rendered as a sibling outside `<header>` inside `HeaderHUD`'s React Fragment.
- **Public Layout & Footer Structure**: Verified in `frontend/src/components/layout/SiteFrame.tsx` (lines `25–35`), where `<Footer />` is rendered below `<main>` when `!isAuth`.

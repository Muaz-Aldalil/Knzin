# Phase 0 Research & Architectural Decisions: 016-mobile-social-bottom-navigation

**Feature Branch**: `016-mobile-social-bottom-navigation`  
**Date**: 2026-10-14  

---

## Decision 1: Co-locating the 5-Tab Bottom Bar inside `HeaderHUD.tsx` (as a Fragment Sibling of `<header>`)
- **Decision**: Render the mobile `<nav>` bottom bar inside `frontend/src/components/layout/HeaderHUD.tsx` as a sibling outside `<header>` (wrapped in a top-level React Fragment `<>...</>`) rather than as a DOM child of `<header>` or a separate component in `SiteFrame.tsx`.
- **Rationale**:
  1. `HeaderHUD.tsx` already holds the single source of truth for `isNotificationDrawerOpen`, `isMobileMenuOpen`, `isTicketsDrawerOpen`, `unreadCount` (`useNotifications`), `totalTickets` (`useLearnerTickets`), `user` (`useAuth`), `isAdmin` (`useAdminAccess`), and `pathname` (`usePathname`). Co-locating inside `HeaderHUD` enables instant mutual exclusion between drawers and zero duplicate hook subscriptions.
  2. **Critical CSS Stacking/Containing-Block Invariant**: When `isScrolled === true` (`window.scrollY > 15`), `<header>` applies `backdrop-blur-md` (`backdrop-filter: blur(12px)`). Per the W3C Filter Effects specification, any element with `backdrop-filter !== none` establishes a containing block for `position: fixed` descendants. Rendering `<nav dir={isRtl ? 'rtl' : 'ltr'} className="fixed bottom-0 inset-x-0 z-40 lg:hidden ...">` as a sibling outside `<header>` prevents `<header>` from trapping the fixed bottom bar at the top of the screen when scrolling.
- **Alternatives Considered**:
  - *DOM child inside `<header>`*: Rejected because `backdrop-blur-md` on `<header>` traps `position: fixed` children inside the `64px` top header box when `window.scrollY > 15`.
  - *Separate `<MobileBottomNav />` in `SiteFrame.tsx`*: Rejected because it requires lifting `isNotificationDrawerOpen` and `isMobileMenuOpen` state out of `HeaderHUD` into `SiteFrame` or a new Context provider, adding unnecessary complexity.

## Decision 2: Resolving Responsive `data-tour` Targets (`TourProvider.tsx`) & Auto-Flipping Bottom Bar Tooltips (`TourSpotlightOverlay.tsx`)
- **Decision**:
  1. Annotate the mobile bottom bar's `My Learning` tab with `data-tour="header-tickets"` and `Profile` tab with `data-tour="header-menu"` (while keeping those attributes on the desktop `hidden lg:flex` header buttons), and update `TourProvider.tsx` (`lines 57–89`) to resolve `currentStep.targetSelector` using `Array.from(document.querySelectorAll(selector)).find((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) || null`.
  2. Update `TourSpotlightOverlay.tsx` (`frontend/src/components/tour/TourSpotlightOverlay.tsx`, `lines 94–96`) so that when `placement === 'bottom'` and `targetRect.bottom + popoverHeight + padding > viewportHeight` (and `targetRect.top - popoverHeight - 12 >= padding`), `calculatedTop` flips to `targetRect.top - popoverHeight - 12` (rendering above the fixed bottom bar).
- **Rationale**:
  1. `document.querySelector` returns the first matching node in DOM order even when hidden via `display: none` (`hidden lg:flex`), which produces a `0x0` bounding box at `(0, 0)` on mobile screens (`< 1024px`). Filtering by `rect.width > 0 && rect.height > 0` guarantees the interactive spotlight highlights the desktop header buttons on `>= 1024px` and the visible bottom bar tabs on `< 1024px`.
  2. Because `PUBLIC_TOUR` steps `public-tickets` and `public-menu` define `placement: 'bottom'`, spotlighting a bottom-bar tab at `bottom-0` without auto-flipping causes `clampedTop` (`viewportHeight - popoverHeight - padding`) to clamp the `220px` tooltip directly on top of the spotlighted bottom-bar tab. Auto-flipping to `top` when `targetRect.bottom + popoverHeight + padding > viewportHeight` prevents overlap on mobile while leaving desktop (`>= 1024px`) 100% unchanged.
- **Alternatives Considered**:
  - *Changing `PUBLIC_TOUR` step selectors or placements in `public-tour.ts`*: Rejected because `FirstVisitUserAndAdminJourneysInvariants.test.ts` pins the step definitions and desktop requires `placement: 'bottom'`.

## Decision 3: Mobile Top Header Wallet Pill & Dashboard Tickets Drawer
- **Decision**: Replace the mobile top Ticket Counter pill with a Mobile Wallet Pill (`<Link href="/affiliate" className="lg:hidden ...">`) and make Metric 3 (`Active Raffle Tickets`) in `LearnerDashboardView.tsx` (`/dashboard`) open `TicketLedgerDrawer`.
- **Rationale**: Directly fulfills the owner's instruction (*"remove the ticket and add the wallet, the ticket should go into the learner dashboard"*), keeps the mobile top header uncluttered (`Brand Logo + Search + Wallet`), and groups promotional tickets alongside enrolled courses in the learner's hub.
- **Alternatives Considered**:
  - *Removing `TicketLedgerDrawer` on mobile*: Rejected because learners need to inspect their individual promotional ticket serial numbers and draw statuses.

## Decision 4: Preserving `0` Extra Network Requests on Wallet Pill (`Rejecting useAffiliateDashboard in HeaderHUD.tsx`)
- **Decision**: Keep the mobile top header Wallet Pill and `MobileNavSheet` Wallet card displaying `0 {tCommon('currencyIqd')}` (matching the existing Desktop Wallet HUD at `HeaderHUD.tsx` lines `340` and `459`) rather than calling `useAffiliateDashboard()` inside `HeaderHUD.tsx`.
- **Rationale**:
  1. Inspecting `frontend/src/hooks/useAffiliateDashboard.ts` (`lines 58–67`) proves it executes `useQuery({ queryKey: ['affiliate', 'dashboard'], queryFn: () => apiClient('/affiliate/dashboard'), enabled: hasToken, refetchOnWindowFocus: true })`.
  2. Calling `useAffiliateDashboard()` inside `HeaderHUD.tsx` (which mounts on every route) would trigger an extra authenticated `GET /api/v1/affiliate/dashboard` network request on every initial page load and every window focus across the entire platform, violating the `0 additional network requests` performance budget (`plan.md`) and the Strict Scope Restriction against altering global state fetching unrelated to mobile navigation.
- **Alternatives Considered**:
  - *Calling `useAffiliateDashboard()` in `HeaderHUD.tsx`*: Rejected under `/engineering-workflow` (`Law 4: Surgical Parsimony` & `Law 6: Radical Intellectual Humility`) due to extra network overhead and scope boundary rules.


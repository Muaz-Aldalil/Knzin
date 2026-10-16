# 06 - Implementation Plan: Mobile Social-Media Bottom Navigation
**Feature / Scope:** Phased Execution Plan for Replacing Mobile Hamburger Menu with 5-Tab Bottom Social-Media Navigation  
**Author:** Antigravity Senior Engineering Agent & Muaz-v3  
**Status:** APPROVED — READY FOR IDE EXECUTION  
**Date:** 2026-10-15  

---

## 1. Mandatory Skills, Skill Paths & CLI Verification Engines (Zero Assumptions)

| Skill Name | Exact `SKILL.md` Path | Concrete Role & CLI Verification Engine |
| :--- | :--- | :--- |
| **`/speckit-implement`** & **`/spec-kit`** | `C:\Users\HP\.gemini\config\skills\speckit-implement\SKILL.md`<br>`C:\Users\HP\.gemini\config\skills\spec-kit\SKILL.md` | Executes `specs/016-mobile-social-bottom-navigation/tasks.md` (`T001`–`T019`) in strict dependency order. |
| **`/engineering-workflow`** | `D:\Skills\.agents\skills\engineering-workflow\SKILL.md` | Enforces the 6 Laws of Cognition (`Law 1: Zero Blind Code Writing`, `Law 2: 3-Layer Stack Synchronization`, `Law 4: Surgical Parsimony`, `Law 6: Radical Intellectual Humility`) and the 6-part Final Report + Manual Browser-Testing Checklist. |
| **`/muaz-skill`** | `D:\Skills\.agents\skills\muaz-skill\SKILL.md` | Enforces KNZiN semantic design tokens (`bg-surface`, `bg-surface-secondary`, `border-border-subtle`, `text-content-primary`, `bg-primary`, `text-accent`, `text-brand-gold`), `min-h-[44px]` touch targets, and anti-slop rules.<br>CLI: `python D:\Skills\.agents\skills\muaz-skill\scripts\token_audit.py` & `anti_slop.py` |
| **`/rtl-logical-guard`** | `C:\Users\HP\.gemini\config\skills\rtl-logical-guard\SKILL.md` | Enforces CSS Logical Properties (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`), replaces `isRtl ? 'left-0' : 'right-0'` with `end-0` in `NotificationDrawer.tsx` (line 103), and wraps numeric badges in `<bdi dir="ltr">`. |
| **`/nextjs-fullstack`** | `C:\Users\HP\.gemini\config\skills\nextjs-fullstack\SKILL.md` | Enforces Next.js 16 App Router `"use client"` boundaries, `@/i18n/routing` navigation, and Fragment sibling placement outside `<header>` in `HeaderHUD.tsx` so `backdrop-blur-md` never traps `position: fixed` on scroll. |
| **`/clean-code-guard`** | `D:\Skills\.agents\skills\clean-code-guard\SKILL.md` | Removes unused `Menu` import in `HeaderHUD.tsx` (line 17), adds `Home`, `BookOpen`, `Bell` imports, introduces `0` new dependencies, and preserves desktop (`>= 1024px`) 100% unchanged. |
| **`/test-guard`** & **`/testing-qa`** | `D:\Skills\.agents\skills\test-guard\SKILL.md`<br>`C:\Users\HP\.gemini\config\skills\testing-qa\SKILL.md` | Enforces `npx tsc --noEmit` (`0` errors) and `npm test` (`44/44` test files / `71/71` `describe` suites passing, including `MobileSocialNavigationInvariants.test.ts`). |

---

## 2. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Pre-Flight Inspection (T001-T003)"] --> P2["Phase 2: Viewport Clearance, Tour Target & Tooltip Auto-Flip (T004-T007)"]
    P2 --> P3["Phase 3: 5-Tab Bottom Bar & Top Header (T008-T010, T013)"]
    P3 --> P4["Phase 4: Guest Notifications, Dashboard Tickets & Sheet Parity (T011-T012, T014-T016)"]
    P4 --> P5["Phase 5: Invariant Suite, TypeScript & Unit Tests (T017-T019)"]
```

---

## 3. Phase 1: Foundations & Pre-Edit Codebase Verification (`/clean-code-guard`, `/test-guard`)
- [ ] **Task 1.1 (`T001`)**: Read `frontend/src/components/layout/HeaderHUD.tsx` (lines `1–591`) and confirm `lucide-react` imports (lines `7–26`), `useEffect` listeners (lines `119–140`), `<header>` scroll classes (lines `181–188`), desktop `<nav className="hidden lg:flex ...">` (lines `211–295`), top tools (lines `299–550`), and drawer mounts (lines `554–588`).
- [ ] **Task 1.2 (`T002`)**: Read `frontend/src/components/layout/MobileNavSheet.tsx` (lines `1–358`), `frontend/src/components/tour/TourProvider.tsx` (lines `1–228`), and `frontend/src/components/tour/TourSpotlightOverlay.tsx` (lines `1–231`) to confirm props, `SheetContent` classes (line `101`), `How It Works` button (lines `186–208`), `Wallet & Tickets` cards (lines `217–237`), `data-testid` ordering (lines `324–353`), and tour popover placement geometry (lines `87–132`).
- [ ] **Task 1.3 (`T003`)**: Read `NavbarDropdownInvariants.test.ts`, `RoleAwareNavigation.test.ts`, `NavigationInvariants.test.ts`, `FirstVisitUserAndAdminJourneysInvariants.test.ts`, `NotificationDualPersonaInvariants.test.ts`, `NotificationCenter.test.ts`, and `TicketLedgerDrawer.test.ts` to verify all pinned selectors.

---

## 4. Phase 2: Viewport Clearance, Tour Spotlight Auto-Flip, Guest Notifications & Dashboard Tickets (`/nextjs-fullstack`, `/muaz-skill`, `/rtl-logical-guard`)
- [ ] **Task 2.1 (`T004`)**: In `frontend/src/components/layout/SiteFrame.tsx` (lines `25–35`), wrap `<main>` and `{!isAuth && <Footer />}` inside `<div className="flex-1 flex flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">`.
- [ ] **Task 2.2 (`T005`)**: In `frontend/src/components/layout/FloatingWhatsAppButton.tsx` (line `53`), update `fixed bottom-6 end-6 z-40` to `fixed bottom-20 lg:bottom-6 end-6 z-40`.
- [ ] **Task 2.3 (`T006`)**: In `frontend/src/components/tour/TourProvider.tsx` (lines `57–89`), resolve `currentStep.targetSelector` via `document.querySelectorAll` to the first element with `rect.width > 0 && rect.height > 0`.
- [ ] **Task 2.4 (`T007`)**: In `frontend/src/components/tour/TourSpotlightOverlay.tsx` (lines `87–132`), update the `'bottom'` placement branch (`lines 100–103`) so that if `targetRect.bottom + popoverHeight + padding > viewportHeight && targetRect.top - popoverHeight - 12 >= padding`, it auto-flips `calculatedTop = targetRect.top - popoverHeight - 12` so the `220px` tooltip renders cleanly above the bottom navigation bar instead of clamping directly over the spotlighted bottom tab.
- [ ] **Task 2.5 (`T012`)**: In `frontend/src/components/notifications/NotificationDrawer.tsx`, import `Link` from `@/i18n/routing` and `LogIn`, `Bell` from `lucide-react` (lines `5–16`), replace `isRtl ? 'left-0' : 'right-0'` with logical `end-0` (line `103`), preserve `{effectiveIsAdmin && (` verbatim on line `151`, guard the header unread count (line `118`), `<Settings />` button (lines `126–135`), and filter bar (lines `193–230`) with `Boolean(token)`, and render the localized guest sign-in prompt card (`"سجّل الدخول لتلقي الإشعارات"` / `"Sign in to get notified"`) linking to `/auth/login` when `!token` (line `234`).
- [ ] **Task 2.6 (`T014`)**: In `frontend/src/components/dashboard/LearnerDashboardView.tsx`, import `TicketLedgerDrawer` (line `11`), add `const [isTicketsDrawerOpen, setIsTicketsDrawerOpen] = useState(false);` (line `40`), convert Metric 3 (`Active Raffle Tickets`, lines `193–206`) into an interactive `<button type="button" onClick={() => setIsTicketsDrawerOpen(true)}>` with `"عرض التذاكر"` / `"View Tickets"`, and mount `<TicketLedgerDrawer isOpen={isTicketsDrawerOpen} onClose={() => setIsTicketsDrawerOpen(false)} />` (line `282`).

---

## 5. Phase 3: Mobile Top Header Wallet Pill & 5-Tab Bottom Social Bar (`HeaderHUD.tsx`) (`/muaz-skill`, `/rtl-logical-guard`, `/nextjs-fullstack`, `/clean-code-guard`)
- [ ] **Task 3.1 (`T008`)**: In `frontend/src/components/layout/HeaderHUD.tsx` (lines `7–26`), remove unused `Menu` (line `17`), import `Home`, `BookOpen`, and `Bell` from `lucide-react`, add `useEffect` hooks closing mobile drawers on `[pathname]` change and `>= 1024px` resize, and define `closeMobileDrawers`, `handleRouteTabClick` (with active-tab smooth scroll-to-top), `handleToggleMobileNotifications`, `handleToggleMobileProfile`, and full route-tree exclusive active-tab booleans (`isCourseLearnRoute`, `isHomeTabActive`, `isDrawsTabActive`, `isLearningTabActive`, `isNotificationsTabActive`, `isProfileTabActive`).
- [ ] **Task 3.2 (`T009`, `T013`)**: Update the mobile top header (`< 1024px`) in `HeaderHUD.tsx`:
  - Keep Brand Logo on the start and Mobile Search trigger button (lines `301–309`) on the end.
  - Insert the Mobile Wallet Balance pill (`<Link href="/affiliate" className="lg:hidden ...">`) after line `309` (do NOT call `useAffiliateDashboard()` so `0` extra network requests are fired on page mount).
  - Change the top Ticket Counter button (line `316`) from `flex` to `hidden lg:flex` and register `window.addEventListener('knzin:open-tickets-drawer', () => setIsTicketsDrawerOpen(true))` in `useEffect` (lines `131–140`).
  - Wrap the top `<NotificationBell />` (lines `325–331`) in `<div className="hidden lg:flex">`.
  - Change the top guest Sign In link (line `348`) from `hidden sm:inline-flex` to `hidden lg:inline-flex`.
  - Remove the top mobile Hamburger `<Menu />` button (lines `540–549`).
- [ ] **Task 3.3 (`T010`, `T011`, `T016`)**: Wrap `HeaderHUD`'s return in a React Fragment (`<>...</>`) and render the fixed 5-tab bottom social navigation bar **as a sibling outside `<header>`** (`<nav dir={isRtl ? 'rtl' : 'ltr'} className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-surface/95 backdrop-blur-md border-t border-border-subtle pb-[env(safe-area-inset-bottom)]">`) with `grid grid-cols-5 items-stretch h-16 max-w-7xl mx-auto px-1`:
  - **Slot 1**: `Home` (`/`) — `Home` icon + `الرئيسية` / `Home` micro-label (`onClick={() => handleRouteTabClick('/')}`).
  - **Slot 2**: `Draws` (`/raffle`) — `Trophy` icon + `t('raffle')` micro-label (`onClick={() => handleRouteTabClick('/raffle')}`).
  - **Slot 3**: `My Learning` (`/dashboard`, `data-tour="header-tickets"`) — `BookOpen` icon + `دوراتي` / `My Learning` micro-label (`onClick={() => handleRouteTabClick('/dashboard')}`).
  - **Slot 4**: `Notifications` (`NotificationDrawer` toggle) — `Bell` icon + `الإشعارات` / `Alerts` micro-label + real `unreadCount` badge (`Boolean(user && unreadCount > 0)` at `-top-1.5 -end-2` wrapped in `<bdi dir="ltr">`).
  - **Slot 5**: `Profile` (`MobileNavSheet` toggle, `data-tour="header-menu"`) — User Initial Avatar circle (with `bg-brand-gold` dot at `-top-0.5 -end-0.5` if `isAdmin`) or `UserIcon` for guests + `حسابي` / `Profile` (`الحساب` / `Account` for guests) micro-label.

---

## 6. Phase 4: MobileNavSheet Parity (`MobileNavSheet.tsx`) (`/muaz-skill`, `/rtl-logical-guard`, `/test-guard`)
- [ ] **Task 4.1 (`T015`, `T016`)**: In `frontend/src/components/layout/MobileNavSheet.tsx`, import `Sparkles` from `lucide-react` and `useTour` from `@/components/tour/TourProvider`, add `totalTickets?: number` and `onOpenTickets?: () => void` to `MobileNavSheetProps`, add `overflow-y-auto` to `SheetContent` (line `101`), add the Interactive Tour replay button (`startTour('public')`) after line `208`, wire the Tickets `<button>` to display `<bdi dir="ltr">{totalTickets}</bdi>` and call `onOpenTickets` (lines `218–228`), wire the Wallet card as `<Link href="/affiliate" onClick={close}>` (lines `230–236`), and pass `totalTickets` and `onOpenTickets` from `HeaderHUD.tsx` (lines `557–568`).

---

## 7. Phase 5: Invariant Testing, TypeScript & RTL Audit (`/test-guard`, `/testing-qa`, `/rtl-logical-guard`)
- [ ] **Task 5.1 (`T017`)**: Create `frontend/src/tests/MobileSocialNavigationInvariants.test.ts` pinning all 7 structural, breakpoint, auth, ticket drawer, tour spotlight auto-flip, and RTL logical CSS invariants.
- [ ] **Task 5.2 (`T018`)**: Run `npx tsc --noEmit` inside `frontend/` and verify `0` TypeScript errors.
- [ ] **Task 5.3 (`T019`)**: Run `npm test` inside `frontend/` and confirm all `44` test files / `71` `describe` suites (`43` existing files / `70` suites + `1` new) pass 100%.
- [ ] **Task 5.4**: Deliver the 6-part Final Report and Manual Browser-Testing Checklist (without opening a browser).

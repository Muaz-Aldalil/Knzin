---
description: "Executable, dependency-ordered task list for Feature 016: Mobile Social-Media Bottom Navigation"
---

# Tasks: 016-mobile-social-bottom-navigation

**Input**: Design documents from `/specs/016-mobile-social-bottom-navigation/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md`) and `/docs/precode/mobile-social-nav/`

**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `quickstart.md`

**Tests**: Includes automated invariant tests (`MobileSocialNavigationInvariants.test.ts`) and verification of all 43 existing test files / 70 `describe` suites (`44` files / `71` total suites).

**Organization**: Tasks are grouped by Setup, Foundational prerequisites, and User Stories (`US1`–`US4`) with explicit **SkillBindings** and exact **File & Line Targets** so the IDE agent executes with **zero assumptions**.

## Mandatory Active Skills for Execution

1. **`/speckit-implement`** (`D:\Work Projects\Knzin Project\.agents\skills\speckit-implement\SKILL.md`) — Phase-by-phase task runner & gatekeeper.
2. **`/engineering-workflow`** (`D:\Work Projects\Knzin Project\.agents\skills\engineering-workflow\SKILL.md`) — 6 Laws of Cognition (`Law 1: Zero Blind Code Writing`, `Law 2: 6-State Completeness Matrix`, `Law 4: Surgical Parsimony`, `Law 6: Radical Intellectual Humility`) & structured Final Report.
3. **`/impeccable`** (`D:\Work Projects\Knzin Project\.agents\skills\impeccable\SKILL.md`, `reference/operate.md`, `reference/craft-floor.md`) — Operate-mode UX precision, earned familiarity, container-escaping overlays, interactive state completeness, `tabular-nums`, and strict adherence to the approved brief (*"The brief wins; Refinement preserves"*).
4. **`/design-taste-frontend`** (`D:\Work Projects\Knzin Project\.agents\skills\taste-skill\SKILL.md`) — Single-component / existing-brand protocol (`SKILL.md` lines `374–385`: skip `draw.mjs`, preserve KNZiN's `Mesopotamian Prestige` tokens, 1–2 word micro-labels, zero visual bloat, and no headless browser launches).
5. **`/muaz-skill`** (`D:\Work Projects\Knzin Project\.agents\skills\muaz-skill\SKILL.md`) — Semantic design token compliance (`bg-surface`, `bg-surface-secondary`, `border-border-subtle`, `text-content-primary`, `bg-primary`, `text-accent`, `text-brand-gold`) & `min-h-[44px]` touch ergonomics.
6. **`/rtl-logical-guard`** (`D:\Work Projects\Knzin Project\.agents\skills\rtl-logical-guard\SKILL.md`) — Strict CSS Logical Properties (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`) & `<bdi dir="ltr">` numeric isolation.
7. **`/nextjs-fullstack`** (`D:\Work Projects\Knzin Project\.agents\skills\nextjs-fullstack\SKILL.md`) — Next.js 16 App Router `"use client"` boundaries, `@/i18n/routing` links, and CSS `backdrop-blur-md` containing-block safety.
8. **`/clean-code-guard`** (`D:\Work Projects\Knzin Project\.agents\skills\clean-code-guard\SKILL.md`) — Zero unused imports, zero dead code, and 100% desktop (`>= 1024px`) preservation.
9. **`/test-guard`** & **`/testing-qa`** (`D:\Work Projects\Knzin Project\.agents\skills\test-guard\SKILL.md`, `D:\Work Projects\Knzin Project\.agents\skills\testing-qa\SKILL.md`) — TypeScript (`npx tsc --noEmit`) and Node test runner (`npm test`) invariant enforcement.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Every task cites the exact skill(s), target file path, and line numbers

---

## Phase 1: Setup (Pre-Edit Inspection & Baseline Verification)

**Active Skills**: `/speckit-implement`, `/engineering-workflow`, `/clean-code-guard`, `/test-guard`  
**Purpose**: Verify existing navigation components, exact line numbers, and pinned test contracts before modifying code.

- [x] T001 `[Skill: /clean-code-guard]` Read `frontend/src/components/layout/HeaderHUD.tsx` (lines `1–591`) and verify the `lucide-react` imports (lines `7–26`), `useEffect` event listeners (lines `119–140`), `<header>` scroll classes (lines `181–188`), desktop `<nav className="hidden lg:flex ...">` (lines `211–295`), top-end tools (lines `299–550`), and drawer mounts (lines `554–588`).
- [x] T002 [P] `[Skill: /clean-code-guard]` Read `frontend/src/components/layout/MobileNavSheet.tsx` (lines `1–358`), `frontend/src/components/tour/TourProvider.tsx` (lines `1–228`), and `frontend/src/components/tour/TourSpotlightOverlay.tsx` (lines `1–231`) to verify props, `SheetContent` classes (line `101`), `How It Works` button (lines `186–208`), `Wallet & Tickets` grid (lines `217–237`), footer toggles (`data-testid="mobile-sheet-theme-toggle"` on line `328` above `data-testid="mobile-sheet-language-toggle"` on line `342`), and tour popover coordinate calculation (`TourSpotlightOverlay.tsx` lines `87–132`).
- [x] T003 [P] `[Skill: /test-guard]` Read `frontend/src/tests/NavbarDropdownInvariants.test.ts`, `frontend/src/tests/RoleAwareNavigation.test.ts`, `frontend/src/tests/NavigationInvariants.test.ts`, `frontend/src/tests/FirstVisitUserAndAdminJourneysInvariants.test.ts`, `frontend/src/tests/NotificationDualPersonaInvariants.test.ts`, `frontend/src/tests/NotificationCenter.test.ts`, and `frontend/src/tests/TicketLedgerDrawer.test.ts` to confirm all pinned string, ordering, and regex assertions.

---

## Phase 2: Foundational (Viewport Clearance, Responsive Tour Target Resolution & Tooltip Auto-Flip)

**Active Skills**: `/nextjs-fullstack`, `/muaz-skill`, `/rtl-logical-guard`, `/test-guard`  
**Purpose**: Ensure the application frame, floating WhatsApp button, and onboarding tour engine support a fixed `h-16` mobile bottom bar before rendering the bar itself.

- [x] T004 [P] `[Skill: /nextjs-fullstack, /muaz-skill]` In `frontend/src/components/layout/SiteFrame.tsx` (lines `25–35`), wrap `<main>` and `{!isAuth && <Footer />}` inside `<div className="flex-1 flex flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">` so the `h-16` (`4rem`) fixed bottom bar never overlaps `<Footer />` on public pages or `<main>` on `/auth/*` pages below `1024px`.
- [x] T005 [P] `[Skill: /muaz-skill, /rtl-logical-guard]` In `frontend/src/components/layout/FloatingWhatsAppButton.tsx` (line `53`), change `fixed bottom-6 end-6 z-40` to `fixed bottom-20 lg:bottom-6 end-6 z-40` so the `56x56px` WhatsApp button clears the `64px` mobile bottom bar while keeping `bottom-6` on desktop (`>= 1024px`).
- [x] T006 [P] `[Skill: /nextjs-fullstack, /test-guard]` In `frontend/src/components/tour/TourProvider.tsx` (lines `57–89`), add a helper `function getVisibleTarget(selector: string): Element | null { const nodes = Array.from(document.querySelectorAll(selector)); return nodes.find((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) || null; }` and use `getVisibleTarget(currentStep.targetSelector)` inside both `updateTargetRect` (line `63`) and the scroll `useEffect` (line `78`).
- [x] T007 [P] `[Skill: /nextjs-fullstack, /muaz-skill]` In `frontend/src/components/tour/TourSpotlightOverlay.tsx` (lines `87–132`), update the `'bottom'` placement branch (`lines 100–103`) so that if `targetRect.bottom + popoverHeight + padding > viewportHeight && targetRect.top - popoverHeight - 12 >= padding`, it auto-flips `calculatedTop = targetRect.top - popoverHeight - 12` so the `220px` tooltip renders cleanly **above** the bottom navigation bar instead of clamping directly over the spotlighted bottom tab.

**Checkpoint**: Viewport clearance, responsive `data-tour` target resolution, and bottom-bar tour tooltip auto-flip are ready.

---

## Phase 3: User Story 1 - 5-Tab Bottom Social-Media Navigation on Mobile (Priority: P1) 🎯 MVP

**Active Skills**: `/muaz-skill`, `/rtl-logical-guard`, `/nextjs-fullstack`, `/clean-code-guard`  
**Goal**: Replace the mobile top hamburger button with a fixed 5-tab bottom social-media navigation bar (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`) on `< 1024px` (`lg:hidden`) with full route-tree active matching, active-tab smooth scroll-to-top, and automatic drawer cleanup on route change or desktop resize, while preserving desktop navigation (`>= 1024px`, `lg:flex`) 100% unchanged.

**Independent Test**: Render `/`, `/courses/[slug]`, `/courses/[slug]/learn`, and `/raffle` below `1024px` and above `1024px`; verify the 5-tab bottom bar appears only below `1024px` with exclusive active-tab highlighting, stays fixed at the viewport bottom when scrolling (`window.scrollY > 15`), scrolls smoothly to top when re-tapping an active route tab, and follows RTL/LTR logical ordering.

### Implementation for User Story 1

- [x] T008 [US1] `[Skill: /clean-code-guard, /nextjs-fullstack]` In `frontend/src/components/layout/HeaderHUD.tsx`:
  - On lines `7–26` (`lucide-react` imports), remove unused `Menu` (line `17`) and add `Home`, `BookOpen`, and `Bell`.
  - Add a `useEffect` watching `[pathname]` to automatically close mobile drawers on route changes: `useEffect(() => { setIsMobileMenuOpen(false); setIsNotificationDrawerOpen(false); setIsTicketsDrawerOpen(false); }, [pathname]);`.
  - Add a `useEffect` watching `window.matchMedia('(min-width: 1024px)')` to close `isMobileMenuOpen` when resizing across the `1024px` desktop breakpoint.
  - After line `178`, define mutually exclusive drawer and route-tab handlers:
    - `const closeMobileDrawers = () => { setIsNotificationDrawerOpen(false); setIsMobileMenuOpen(false); };`
    - `const handleRouteTabClick = (targetPath: '/' | '/raffle' | '/dashboard') => { closeMobileDrawers(); if (pathname === targetPath && typeof window !== 'undefined') { window.scrollTo({ top: 0, behavior: 'smooth' }); } };`
    - `const handleToggleMobileNotifications = () => { setIsMobileMenuOpen(false); setIsNotificationDrawerOpen((prev) => !prev); };`
    - `const handleToggleMobileProfile = () => { setIsNotificationDrawerOpen(false); setIsMobileMenuOpen((prev) => !prev); };`
  - Define exclusive active-tab booleans covering the full `app/[locale]/*` route tree:
    - `const isDrawerActive = isNotificationDrawerOpen || isMobileMenuOpen;`
    - `const isCourseLearnRoute = /^\/courses\/[^/]+\/learn(?:\/|$)/.test(pathname);`
    - `const isHomeTabActive = !isDrawerActive && !isCourseLearnRoute && (pathname === '/' || pathname.startsWith('/courses'));`
    - `const isDrawsTabActive = !isDrawerActive && (pathname.startsWith('/raffle') || pathname.startsWith('/draws'));`
    - `const isLearningTabActive = !isDrawerActive && (isCourseLearnRoute || pathname.startsWith('/dashboard') || pathname.startsWith('/course-player') || pathname.startsWith('/lessons') || pathname.startsWith('/tickets'));`
    - `const isNotificationsTabActive = isNotificationDrawerOpen || (!isMobileMenuOpen && pathname.startsWith('/notifications'));`
    - `const isProfileTabActive = !isNotificationDrawerOpen && (isMobileMenuOpen || pathname.startsWith('/affiliate') || pathname.startsWith('/account') || pathname.startsWith('/orders') || pathname.startsWith('/profile') || pathname.startsWith('/auth'));`
- [x] T009 [US1] `[Skill: /clean-code-guard]` In `frontend/src/components/layout/HeaderHUD.tsx` (lines `540–549`), remove the mobile top `<Menu />` hamburger trigger `<button>` (`lg:hidden`).
- [x] T010 [US1] `[Skill: /nextjs-fullstack, /muaz-skill, /rtl-logical-guard]` In `frontend/src/components/layout/HeaderHUD.tsx` (lines `180–589`), wrap the component return in a React Fragment (`<>...</>`) so `<header>` closes after the top bar/dialogs, and render the fixed 5-tab bottom `<nav dir={isRtl ? 'rtl' : 'ltr'} aria-label={isRtl ? 'شريط التنقل السفلي للهاتف' : 'Mobile bottom navigation'} className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-surface/95 backdrop-blur-md border-t border-border-subtle pb-[env(safe-area-inset-bottom)]">` as a sibling outside `<header>` with `<div className="grid grid-cols-5 items-stretch h-16 max-w-7xl mx-auto px-1">`:
  - **Tab 1 (`Home`)**: `<Link href="/" onClick={() => handleRouteTabClick('/')} aria-current={isHomeTabActive ? 'page' : undefined} ...>` with `<Home className="w-5 h-5" />` and `{isRtl ? 'الرئيسية' : 'Home'}`.
  - **Tab 2 (`Draws`)**: `<Link href="/raffle" onClick={() => handleRouteTabClick('/raffle')} aria-current={isDrawsTabActive ? 'page' : undefined} ...>` with `<Trophy className="w-5 h-5" />` and `{t('raffle')}`.
  - **Tab 3 (`My Learning`)**: `<Link href="/dashboard" data-tour="header-tickets" onClick={() => handleRouteTabClick('/dashboard')} aria-current={isLearningTabActive ? 'page' : undefined} ...>` with `<BookOpen className="w-5 h-5" />` and `{isRtl ? 'دوراتي' : 'My Learning'}`.
  - **Tab 4 (`Notifications`)**: `<button type="button" onClick={handleToggleMobileNotifications} aria-expanded={isNotificationDrawerOpen} ...>` with `<Bell className="w-5 h-5" />` and `{isRtl ? 'الإشعارات' : 'Alerts'}`.
  - **Tab 5 (`Profile`)**: `<button type="button" data-tour="header-menu" onClick={handleToggleMobileProfile} aria-expanded={isMobileMenuOpen} ...>` with user initial badge (`(firstName || user.email).charAt(0)` + `isAdmin` gold dot) or `<UserIcon className="w-5 h-5" />` for guests, and `{user ? (isRtl ? 'حسابي' : 'Profile') : (isRtl ? 'الحساب' : 'Account')}`.

**Checkpoint**: User Story 1 is functional—mobile users can switch across all 5 primary tabs from the bottom bar while desktop navigation remains untouched.

---

## Phase 4: User Story 2 - Authentic Notification Badge & Guest Notification Drawer Prompt (Priority: P1)

**Active Skills**: `/muaz-skill`, `/rtl-logical-guard`, `/nextjs-fullstack`, `/test-guard`  
**Goal**: Display a genuine unread badge (`Boolean(user && unreadCount > 0)`) on the bottom `Notifications` tab and render a localized "Sign in to get notified" prompt with a `/auth/login` CTA inside `NotificationDrawer.tsx` when opened by an unauthenticated guest (`!token`) while preserving `{effectiveIsAdmin && (` verbatim for `NotificationDualPersonaInvariants.test.ts`.

**Independent Test**: Open the `Notifications` bottom tab as a guest (`!token`) and confirm the sign-in prompt and `/auth/login` CTA appear without preferences/filter clutter; sign in and confirm the real `unreadCount` badge behavior.

### Implementation for User Story 2

- [x] T011 [P] [US2] `[Skill: /muaz-skill, /rtl-logical-guard]` Inside Tab 4 (`Notifications`) in `frontend/src/components/layout/HeaderHUD.tsx`, wrap `<Bell className="w-5 h-5" />` in `<span className="relative inline-flex">` and render `{Boolean(user && unreadCount > 0) && (<span className="absolute -top-1.5 -end-2 min-w-[16px] h-[16px] px-1 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center shadow-2xs ring-2 ring-surface"><bdi dir="ltr">{unreadCount > 99 ? '99+' : unreadCount}</bdi></span>)}`.
- [x] T012 [P] [US2] `[Skill: /rtl-logical-guard, /nextjs-fullstack, /muaz-skill, /test-guard]` In `frontend/src/components/notifications/NotificationDrawer.tsx`:
  - Lines `5–16`: Import `{ Link } from '@/i18n/routing'` and add `Bell, LogIn` to `lucide-react` imports.
  - Line `103`: Replace `${isRtl ? 'left-0' : 'right-0'}` with logical `end-0`.
  - Line `118`: Change `{unreadCount > 0 && (` to `{Boolean(token && unreadCount > 0) && (`.
  - Lines `126–135`: Wrap the header `<Settings />` button in `{Boolean(token) && (...)}`.
  - Line `151`: Preserve `{effectiveIsAdmin && (` **verbatim** (`effectiveIsAdmin` is already `false` when `!token`, and `NotificationDualPersonaInvariants.test.ts` line `43` asserts the exact string `{effectiveIsAdmin && (`).
  - Lines `193–230`: Wrap the All/Unread filter bar `<div>` in `{Boolean(token) && (...)}`.
  - Line `234`: In the scrollable body, add `!token ? (...)` as the first branch rendering the centered guest sign-in prompt card (`"سجّل الدخول لتلقي الإشعارات"` / `"Sign in to get notified"`) with `<Link href="/auth/login" onClick={onClose} ...><LogIn className="w-4 h-4" /><span>{isRtl ? 'تسجيل الدخول / حساب جديد' : 'Sign In / Register'}</span></Link>`.

**Checkpoint**: User Stories 1 and 2 work together seamlessly for both guests and authenticated users.

---

## Phase 5: User Story 3 - Streamlined Mobile Top Header Wallet Pill & Dashboard Ticket Ledger (Priority: P1)

**Active Skills**: `/muaz-skill`, `/rtl-logical-guard`, `/nextjs-fullstack`  
**Goal**: Streamline the mobile top header (`< 1024px`) to show `Brand Logo + Search + Wallet Pill (/affiliate)` while hiding duplicate mobile top icons, and make the `Active Raffle Tickets` metric card in `LearnerDashboardView.tsx` (`/dashboard`) open `TicketLedgerDrawer`.

**Independent Test**: On `< 1024px`, verify the top header shows only Logo, Search, and Wallet pill (`href="/affiliate"`), then open `/dashboard` and tap the `Active Raffle Tickets` card to verify `TicketLedgerDrawer` opens.

### Implementation for User Story 3

- [x] T013 [US3] `[Skill: /muaz-skill, /rtl-logical-guard, /nextjs-fullstack]` In `frontend/src/components/layout/HeaderHUD.tsx`:
  - After the mobile Search button (line `309`), insert the Mobile Wallet Balance pill: `<Link href="/affiliate" className="lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-secondary hover:text-content-primary text-xs font-medium transition-colors shrink-0" title={isRtl ? 'رصيد المحفظة والأرباح' : 'Wallet & Earnings'} aria-label={isRtl ? 'رصيد المحفظة والأرباح' : 'Wallet & Earnings'}><Wallet className="w-3.5 h-3.5 text-emerald-500 shrink-0" /><span><bdi dir="ltr">0</bdi> {tCommon('currencyIqd')}</span></Link>`. (Do NOT call `useAffiliateDashboard()` in `HeaderHUD.tsx` so `0` extra network requests are fired on page mount.)
  - Line `316`: Change the top Ticket Counter button class from `flex items-center ...` to `hidden lg:flex items-center ...` (preserving `data-tour="header-tickets"` on line `314` and `setIsTicketsDrawerOpen(true)` on line `313` for `TicketLedgerDrawer.test.ts`).
  - Lines `325–331`: Wrap `<NotificationBell ... />` inside `<div className="hidden lg:flex">` (preserving `<NotificationBell`, `unreadCount={unreadCount}`, and `setIsNotificationDrawerOpen(true)` for `NotificationCenter.test.ts` and `NotificationDualPersonaInvariants.test.ts`).
  - Line `348`: Change the top guest Sign-In `<Link href="/auth/login">` class from `hidden sm:inline-flex ...` to `hidden lg:inline-flex ...`.
  - Lines `131–140`: In `useEffect`, register `const handleCustomTicketsOpen = () => setIsTicketsDrawerOpen(true); window.addEventListener('knzin:open-tickets-drawer', handleCustomTicketsOpen);` and remove it in the cleanup function so `Footer.tsx`'s ticket button also opens the controlled `TicketLedgerDrawer`.
- [x] T014 [P] [US3] `[Skill: /muaz-skill, /rtl-logical-guard, /nextjs-fullstack]` In `frontend/src/components/dashboard/LearnerDashboardView.tsx`:
  - Line `11`: Import `{ TicketLedgerDrawer } from '@/components/layout/TicketLedgerDrawer'`.
  - Line `40`: Add `const [isTicketsDrawerOpen, setIsTicketsDrawerOpen] = useState(false);`.
  - Lines `193–206` (Metric 3): Replace the static `<div>` with `<button type="button" onClick={() => setIsTicketsDrawerOpen(true)} className="w-full p-5 rounded-2xl bg-surface hover:bg-surface-secondary/70 border border-border-subtle hover:border-accent/40 shadow-2xs flex items-center justify-between gap-4 text-start transition-all cursor-pointer group">` containing the `<Ticket className="w-6 h-6" />` icon badge, `<bdi dir="ltr">{summary.total_tickets_count}</bdi>`, `{isRtl ? 'تذاكر سحب ترويجية نشطة' : 'Active Raffle Tickets'}`, and a `<span className="text-[11px] font-bold text-accent group-hover:underline shrink-0">{isRtl ? 'عرض التذاكر' : 'View Tickets'}</span>` action label.
  - Line `282`: Mount `<TicketLedgerDrawer isOpen={isTicketsDrawerOpen} onClose={() => setIsTicketsDrawerOpen(false)} />`.

**Checkpoint**: Mobile top header is uncluttered and promotional tickets are interactively accessible inside `/dashboard`.

---

## Phase 6: User Story 4 - Profile Tab Secondary Navigation & Tour Parity (Priority: P2)

**Active Skills**: `/muaz-skill`, `/rtl-logical-guard`, `/nextjs-fullstack`, `/test-guard`  
**Goal**: Ensure the 5th bottom tab (`Profile`) opens `MobileNavSheet` with smooth vertical scrolling (`overflow-y-auto`), displays the real `totalTickets` count (opening `TicketLedgerDrawer`), and includes the Interactive Tour replay button (`startTour('public')`) while preserving all pinned test invariants.

**Independent Test**: Tap `Profile` on `< 1024px`, verify real ticket count, tour replay trigger (with tooltip auto-flip above the bottom bar), theme/language toggles, and admin link (when `isAdmin`), and confirm all existing `NavbarDropdownInvariants.test.ts` assertions pass.

### Implementation for User Story 4

- [x] T015 [P] [US4] `[Skill: /muaz-skill, /rtl-logical-guard, /test-guard]` In `frontend/src/components/layout/MobileNavSheet.tsx`:
  - Lines `14–30`: Add `Sparkles` to `lucide-react` imports and import `{ useTour } from '@/components/tour/TourProvider'`.
  - Lines `49–73`: Add `totalTickets?: number;` and `onOpenTickets?: () => void;` to `MobileNavSheetProps` (defaulting `totalTickets = 0`) and call `const { startTour } = useTour();`.
  - Line `101`: Add `overflow-y-auto` to `SheetContent` className (`"w-[85vw] sm:max-w-sm flex flex-col justify-between p-6 bg-surface border-border-subtle overflow-y-auto"`).
  - After line `208` (below `How It Works`): Add `<button type="button" onClick={() => { close(); startTour('public'); }} data-testid="mobile-sheet-start-tour" className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-brand-gold hover:bg-brand-gold/15 transition-colors text-start cursor-pointer border border-brand-gold/25 bg-brand-gold/10 mt-2"><div className="flex items-center gap-2.5 min-w-0"><Sparkles className="w-4 h-4 text-brand-gold shrink-0" /><span className="font-bold block text-xs text-brand-gold truncate">{isRtl ? 'الجولة الإرشادية التفاعلية' : 'Interactive Tour'}</span></div></button>`.
  - Lines `218–236`: Replace the Tickets `<Link href="/raffle">` card with `<button type="button" onClick={() => { close(); onOpenTickets?.(); }} className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle transition-colors text-start cursor-pointer"><Ticket className="w-4 h-4 text-accent shrink-0" /><div className="truncate"><span className="font-bold text-content-primary block"><bdi dir="ltr">{totalTickets}</bdi></span><span className="text-[10px] text-content-muted">{tCommon('tickets')}</span></div></button>` and change the adjacent Wallet `<div>` into `<Link href="/affiliate" onClick={close} className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle transition-colors"><Wallet className="w-4 h-4 text-emerald-500 shrink-0" /><div className="truncate"><span className="font-bold text-content-primary block"><bdi dir="ltr">0</bdi></span><span className="text-[10px] text-content-muted">{tCommon('currencyIqd')}</span></div></Link>`.
  - Lines `324–353`: Preserve `data-testid="mobile-sheet-theme-toggle"` strictly above `data-testid="mobile-sheet-language-toggle"` and `{isRtl ? 'ك' : 'K'}` / `{isRtl ? 'كَنزين' : 'KNZIN'}`.
- [x] T016 [US4] `[Skill: /nextjs-fullstack, /test-guard]` In `frontend/src/components/layout/HeaderHUD.tsx` (lines `557–568`), pass `totalTickets={totalTickets}` and `onOpenTickets={() => setIsTicketsDrawerOpen(true)}` into `<MobileNavSheet />`, and verify `data-tour="header-tickets"` is present on bottom Tab 3 (`My Learning`) and `data-tour="header-menu"` is present on bottom Tab 5 (`Profile`).

**Checkpoint**: All 4 user stories are complete and integrated.

---

## Phase 7: Polish, Automated Invariant Tests & Cross-Cutting Verification

**Active Skills**: `/test-guard`, `/testing-qa`, `/rtl-logical-guard`, `/muaz-skill`, `/clean-code-guard`  
**Purpose**: Pin the new mobile social navigation contracts in automated tests and run full static analysis, unit test suites, and RTL logical property audits.

- [x] T017 [P] `[Skill: /test-guard, /testing-qa, /rtl-logical-guard]` Create `frontend/src/tests/MobileSocialNavigationInvariants.test.ts` using `node:test` and `node:assert/strict` to verify:
  1. `HeaderHUD.tsx` renders the `fixed bottom-0 inset-x-0 z-40 lg:hidden` 5-tab `<nav>` as a sibling outside `</header>` with `grid-cols-5`, `Home`, `/raffle`, `/dashboard`, `handleRouteTabClick`, `handleToggleMobileNotifications`, `handleToggleMobileProfile`, and `isCourseLearnRoute`.
  2. `HeaderHUD.tsx` preserves desktop `<nav className="hidden lg:flex`, hides top Ticket button on mobile (`hidden lg:flex`), hides top `<NotificationBell` on mobile (`hidden lg:flex`), renders the mobile top Wallet pill (`href="/affiliate"` with `lg:hidden`), and contains zero `<Menu` mobile hamburger triggers.
  3. `NotificationDrawer.tsx` uses logical `end-0` (zero `left-0`/`right-0`), preserves `{effectiveIsAdmin && (`, branches on `!token`, and renders `"سجّل الدخول لتلقي الإشعارات"` / `"Sign in to get notified"` with `/auth/login`.
  4. `LearnerDashboardView.tsx` mounts `<TicketLedgerDrawer` and wires `setIsTicketsDrawerOpen(true)` on the Active Raffle Tickets metric card.
  5. `TourProvider.tsx` resolves `querySelectorAll` to visible elements (`width > 0 && height > 0`) and `TourSpotlightOverlay.tsx` auto-flips `'bottom'` placement above the target when near the bottom viewport edge.
  6. `SiteFrame.tsx` includes `pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0` and `FloatingWhatsAppButton.tsx` includes `bottom-20 lg:bottom-6`.
  7. Zero physical directional CSS classes (`/\b(left|right|ml|mr|pl|pr|text-left|text-right)-/`) exist in `HeaderHUD.tsx`, `MobileNavSheet.tsx`, `SiteFrame.tsx`, `FloatingWhatsAppButton.tsx`, `NotificationDrawer.tsx`, and `LearnerDashboardView.tsx`.
- [x] T018 `[Skill: /test-guard]` Run `npx tsc --noEmit` in `D:\Work Projects\Knzin Project\frontend` and verify `0` TypeScript errors.
- [x] T019 `[Skill: /test-guard, /testing-qa]` Run `npm test` in `D:\Work Projects\Knzin Project\frontend` and verify all `44` test files / `71` `describe` suites (`43` existing files / `70` suites + `1` new `MobileSocialNavigationInvariants.test.ts`) pass with `0` failures.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: `T001`–`T003` (Read-only inspection)
- **Phase 2 (Foundational)**: `T004`–`T007` can run in parallel (`[P]`) across `SiteFrame.tsx`, `FloatingWhatsAppButton.tsx`, `TourProvider.tsx`, and `TourSpotlightOverlay.tsx`
- **Phase 3 (US1 - P1 MVP)**: `T008` → `T009` → `T010` in `HeaderHUD.tsx`
- **Phase 4 (US2 - P1)**: `T011` (`HeaderHUD.tsx`) and `T012` (`[P]` in `NotificationDrawer.tsx`)
- **Phase 5 (US3 - P1)**: `T013` (`HeaderHUD.tsx`) and `T014` (`[P]` in `LearnerDashboardView.tsx`)
- **Phase 6 (US4 - P2)**: `T015` (`[P]` in `MobileNavSheet.tsx`) → `T016` (`HeaderHUD.tsx`)
- **Phase 7 (Verification)**: `T017` → `T018` → `T019`

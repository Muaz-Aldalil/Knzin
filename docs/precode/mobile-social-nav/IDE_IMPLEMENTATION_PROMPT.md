# IDE Implementation Prompt: Mobile 5-Tab Bottom Social-Media Navigation Bar

> **Usage**: In your Antigravity IDE window for **KNZiN (`D:\Work Projects\Knzin Project`)**, run:
> `Execute @docs/precode/mobile-social-nav/IDE_IMPLEMENTATION_PROMPT.md`

---

## Task: Replace the Mobile Hamburger Menu with a 5-Tab Bottom Social-Media Navigation Bar

Execute the Spec-Kit task plan at `specs/016-mobile-social-bottom-navigation/tasks.md` (`T001`–`T019`) and the 6 Pre-Coding Pillars at `docs/precode/mobile-social-nav/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`) with **zero assumptions**.

### Mandatory Skills, Exact `SKILL.md` Paths & CLI Engines to Load and Enforce
1. **`/impeccable`**:
   - Paths: `D:\Work Projects\Knzin Project\.agents\skills\impeccable\SKILL.md`, `D:\Work Projects\Knzin Project\.agents\skills\impeccable\reference\operate.md`, `D:\Work Projects\Knzin Project\.agents\skills\impeccable\reference\craft-floor.md`
   - Role: Enforce **Operate Mode** (`operate.md`: earned familiarity, one-thumb scanability, container-escaping overlays, 150–250ms state transitions, restrained inactive states with accent color reserved strictly for active selection and badges) and **Craft Floor** (`craft-floor.md`: all interactive states, `tabular-nums`, ≥4.5:1 contrast, focus rings, and *"The brief wins / Refinement preserves"*). Do NOT run `impeccable live` or launch browsers.
2. **`/design-taste-frontend`**:
   - Path: `D:\Work Projects\Knzin Project\.agents\skills\taste-skill\SKILL.md`
   - Role: Follow the **"Single Component / Existing Brand System"** rule (`SKILL.md` lines `374–385`): skip `draw.mjs` (preserve KNZiN's `Mesopotamian Prestige` palette and typography), enforce 1–2 word micro-labels (`<= 10 chars` median) that never wrap, avoid decorative bloat, and do NOT run browser `inspect.mjs`.
3. **`/speckit-implement` & `/spec-kit`**:
   - Paths: `D:\Work Projects\Knzin Project\.agents\skills\speckit-implement\SKILL.md`, `D:\Work Projects\Knzin Project\.agents\skills\spec-kit\SKILL.md`
   - Role: Execute `specs/016-mobile-social-bottom-navigation/tasks.md` (`T001`–`T019`) in strict dependency order and mark each task `[x]` upon verification.
4. **`/engineering-workflow`**:
   - Path: `D:\Work Projects\Knzin Project\.agents\skills\engineering-workflow\SKILL.md`
   - Role: Enforce the 6 Laws of Cognition (`Law 1: Zero Blind Code Writing`, `Law 2: 6-State Completeness Matrix`, `Law 4: Surgical Parsimony`, `Law 6: Radical Intellectual Humility`) and deliver the 6-part Final Report + Manual Browser-Testing Checklist.
5. **`/muaz-skill`**:
   - Path: `D:\Work Projects\Knzin Project\.agents\skills\muaz-skill\SKILL.md`
   - Role: Enforce KNZiN semantic design tokens (`bg-surface`, `bg-surface-secondary`, `bg-surface-elevated`, `border-border-subtle`, `text-content-primary`, `text-content-secondary`, `text-content-muted`, `bg-primary`, `text-accent`, `text-brand-gold`), `min-h-[44px]` touch targets, and anti-slop discipline.
   - CLI Engines: `python D:\Skills\.agents\skills\muaz-skill\scripts\token_audit.py`, `anti_slop.py`, `quality_gate.py`
6. **`/rtl-logical-guard`**:
   - Path: `D:\Work Projects\Knzin Project\.agents\skills\rtl-logical-guard\SKILL.md`
   - Role: Enforce 100% CSS Logical Properties (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `inset-x-*`), replace `isRtl ? 'left-0' : 'right-0'` with `end-0` in `NotificationDrawer.tsx` (line 103), wrap numeric badges in `<bdi dir="ltr">`, and guarantee `0` physical directional classes.
7. **`/nextjs-fullstack`**:
   - Path: `D:\Work Projects\Knzin Project\.agents\skills\nextjs-fullstack\SKILL.md`
   - Role: Enforce Next.js 16 App Router + React 19 `"use client"` boundaries, `@/i18n/routing` links, and render the fixed bottom `<nav>` as a Fragment sibling outside `<header>` in `HeaderHUD.tsx` so `<header>`'s `backdrop-blur-md` on scroll (`isScrolled === true`) never traps `position: fixed`.
8. **`/clean-code-guard`**:
   - Path: `D:\Work Projects\Knzin Project\.agents\skills\clean-code-guard\SKILL.md`
   - Role: Remove unused `Menu` import from `HeaderHUD.tsx` (line 17), add `Home`, `BookOpen`, `Bell` imports, introduce `0` new dependencies, and preserve desktop (`>= 1024px`) 100% unchanged.
9. **`/test-guard` & `/testing-qa`**:
   - Paths: `D:\Work Projects\Knzin Project\.agents\skills\test-guard\SKILL.md`, `D:\Work Projects\Knzin Project\.agents\skills\testing-qa\SKILL.md`
   - Role: Create `frontend/src/tests/MobileSocialNavigationInvariants.test.ts` and verify `npx tsc --noEmit` (`0` errors) and `npm test` (`44/44` test files / `71/71` `describe` suites passing).

### Objective & Strict Scope Restrictions
Replace the existing mobile hamburger menu navigation with a mobile-only (`< 1024px`, `lg:hidden`) fixed bottom social-media-style navigation bar so the application feels as simple and familiar as a mainstream social media app.
- **Mobile-Only (`< 1024px`, `lg:hidden`)**: Mobile navigation is the ONLY layout design change. Preserve the existing desktop navigation (`>= 1024px`, `lg:flex` / `xl:flex`) 100% as it is.
- **Zero Unnecessary Dependencies & Zero Extra Network Requests**: Use existing `lucide-react` icons, `@/i18n/routing`, and existing hooks/drawers. Do **NOT** call `useAffiliateDashboard()` inside `HeaderHUD.tsx` (which would fire an extra `GET /api/v1/affiliate/dashboard` HTTP request on every page mount and window focus).
- **Preserve All Existing Functionality & Pinned Tests**: Do not remove any existing links, permissions, or controls; preserve all invariants tested by `NavbarDropdownInvariants.test.ts`, `RoleAwareNavigation.test.ts`, `NavigationInvariants.test.ts`, `FirstVisitUserAndAdminJourneysInvariants.test.ts`, `NotificationDualPersonaInvariants.test.ts`, `NotificationCenter.test.ts`, and `TicketLedgerDrawer.test.ts`.
- **No Browser Testing**: Verify via CLI (`npx tsc --noEmit`, `npm test`, and RTL physical-class grep) and provide the Manual Browser-Testing Checklist.

---

### Phase 1: Inspect Before Editing (`T001`–`T003`)
Read and verify the exact implementation of these files before making any edits:
1. `frontend/src/components/layout/HeaderHUD.tsx` (lines `1–591`)
2. `frontend/src/components/layout/MobileNavSheet.tsx` (lines `1–358`)
3. `frontend/src/components/layout/SiteFrame.tsx` (lines `1–37`)
4. `frontend/src/components/layout/FloatingWhatsAppButton.tsx` (lines `1–80`)
5. `frontend/src/components/notifications/NotificationDrawer.tsx` (lines `1–305`)
6. `frontend/src/components/dashboard/LearnerDashboardView.tsx` (lines `1–285`)
7. `frontend/src/components/tour/TourProvider.tsx` (lines `1–228`)
8. `frontend/src/components/tour/TourSpotlightOverlay.tsx` (lines `1–231`)
9. `frontend/src/tests/NavbarDropdownInvariants.test.ts`, `frontend/src/tests/RoleAwareNavigation.test.ts`, `frontend/src/tests/NavigationInvariants.test.ts`, `frontend/src/tests/FirstVisitUserAndAdminJourneysInvariants.test.ts`, `frontend/src/tests/NotificationDualPersonaInvariants.test.ts`, `frontend/src/tests/NotificationCenter.test.ts`, and `frontend/src/tests/TicketLedgerDrawer.test.ts`

---

### Phase 2: Exact Implementation Specification (`T004`–`T016`)

#### 1. Mobile Top Header (`frontend/src/components/layout/HeaderHUD.tsx`)
- Keep all desktop (`>= 1024px`, `lg:flex` / `xl:flex`) elements and behavior 100% unchanged.
- Preserve the exact source ordering of `toggleTheme`, `toggleLanguage`, and `setIsHowItWorksOpen(true)` inside `HeaderHUD.tsx` (`headerHud.indexOf('toggleTheme') < headerHud.indexOf('toggleLanguage') < headerHud.indexOf('setIsHowItWorksOpen(true)')`, required by `NavbarDropdownInvariants.test.ts`), and never introduce the substring `localStorage` into `HeaderHUD.tsx` (forbidden by `RoleAwareNavigation.test.ts`).
- On Mobile & Tablet (`< 1024px`, `lg:hidden`):
  - **Logical Start**: Keep the Brand Logo (`كَنزين` / `KNZIN`, lines `193–207`).
  - **Logical End**:
    - Keep the Mobile Search icon trigger button (`lg:hidden`, lines `301–309`, `onClick={() => setIsSearchOpen(true)}`).
    - Insert a Mobile Wallet Balance pill right after line `309` (`<Link href="/affiliate" className="lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-secondary hover:text-content-primary text-xs font-medium transition-colors shrink-0" title={isRtl ? 'رصيد المحفظة والأرباح' : 'Wallet & Earnings'} aria-label={isRtl ? 'رصيد المحفظة والأرباح' : 'Wallet & Earnings'}>`) containing `<Wallet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />` and `<span><bdi dir="ltr">0</bdi> {tCommon('currencyIqd')}</span>`.
    - Hide the top Ticket Counter button on mobile by changing line `316` from `flex` to `hidden lg:flex` (keep `data-tour="header-tickets"` on line `314` and `setIsTicketsDrawerOpen(true)` on line `313` for desktop and `TicketLedgerDrawer.test.ts`).
    - Hide the top `<NotificationBell />` (lines `325–331`) on mobile by wrapping it in `<div className="hidden lg:flex">` (preserving `<NotificationBell`, `unreadCount={unreadCount}`, and `setIsNotificationDrawerOpen(true)` for `NotificationCenter.test.ts` and `NotificationDualPersonaInvariants.test.ts`).
    - Hide the top guest Sign In button (line `348`) below `lg` by changing `hidden sm:inline-flex` to `hidden lg:inline-flex`.
    - Remove the mobile Hamburger `<Menu />` button (lines `540–549`) from the top header.

#### 2. 5-Tab Bottom Social-Media Navigation Bar (`frontend/src/components/layout/HeaderHUD.tsx`)
- In `HeaderHUD.tsx` (lines `7–26`), remove unused `Menu` (line `17`) and import `Home`, `BookOpen`, and `Bell` from `lucide-react`.
- **CRITICAL CSS CONTAINING-BLOCK RULE**: Because `<header>` applies `backdrop-blur-md` when `isScrolled === true`, any `position: fixed` descendant inside `<header>` would be trapped inside the `64px` top header box when scrolling. Wrap `HeaderHUD`'s return in a React Fragment (`<>...</>`) and render the fixed bottom `<nav>` **as a sibling outside `<header>`** (alongside the drawers/modals):
  - `dir={isRtl ? 'rtl' : 'ltr'}`
  - `className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-surface/95 backdrop-blur-md border-t border-border-subtle pb-[env(safe-area-inset-bottom)]"`
  - `aria-label={isRtl ? 'شريط التنقل السفلي للهاتف' : 'Mobile bottom navigation'}`
  - Inner grid: `<div className="grid grid-cols-5 items-stretch h-16 max-w-7xl mx-auto px-1">`
- **Drawer Lifecycle, Mutual Exclusion, Re-Tap Scroll-to-Top & Full Route-Tree Active Tab Logic**:
  - Add a `useEffect` watching `[pathname]` to automatically close open mobile drawers when navigating:
    ```tsx
    useEffect(() => {
      setIsMobileMenuOpen(false);
      setIsNotificationDrawerOpen(false);
      setIsTicketsDrawerOpen(false);
    }, [pathname]);
    ```
  - Add a `useEffect` watching `window.matchMedia('(min-width: 1024px)')` to close `isMobileMenuOpen` when crossing to desktop.
  - Define mutual-exclusion and route-tab handlers:
    - `const closeMobileDrawers = () => { setIsNotificationDrawerOpen(false); setIsMobileMenuOpen(false); };`
    - `const handleRouteTabClick = (targetPath: '/' | '/raffle' | '/dashboard') => { closeMobileDrawers(); if (pathname === targetPath && typeof window !== 'undefined') { window.scrollTo({ top: 0, behavior: 'smooth' }); } };`
    - `const handleToggleMobileNotifications = () => { setIsMobileMenuOpen(false); setIsNotificationDrawerOpen((prev) => !prev); };`
    - `const handleToggleMobileProfile = () => { setIsNotificationDrawerOpen(false); setIsMobileMenuOpen((prev) => !prev); };`
  - Compute exclusive active states covering all `app/[locale]/*` routes so at most ONE tab is active at any time:
    - `const isDrawerActive = isNotificationDrawerOpen || isMobileMenuOpen;`
    - `const isCourseLearnRoute = /^\/courses\/[^/]+\/learn(?:\/|$)/.test(pathname);`
    - `const isHomeTabActive = !isDrawerActive && !isCourseLearnRoute && (pathname === '/' || pathname.startsWith('/courses'));`
    - `const isDrawsTabActive = !isDrawerActive && (pathname.startsWith('/raffle') || pathname.startsWith('/draws'));`
    - `const isLearningTabActive = !isDrawerActive && (isCourseLearnRoute || pathname.startsWith('/dashboard') || pathname.startsWith('/course-player') || pathname.startsWith('/lessons') || pathname.startsWith('/tickets'));`
    - `const isNotificationsTabActive = isNotificationDrawerOpen || (!isMobileMenuOpen && pathname.startsWith('/notifications'));`
    - `const isProfileTabActive = !isNotificationDrawerOpen && (isMobileMenuOpen || pathname.startsWith('/affiliate') || pathname.startsWith('/account') || pathname.startsWith('/orders') || pathname.startsWith('/profile') || pathname.startsWith('/auth'));`
- **The 5 Evenly Distributed Tabs (Logical Start -> End)**:
  Each tab must have `min-h-[44px]`, `relative flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer select-none`, strictly CSS Logical Properties (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`), a top active bar (`{isActive && <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-primary" />}`), an icon (`w-5 h-5`), and a micro-label (`text-[10px] sm:text-[11px] leading-tight truncate max-w-full px-0.5 max-[340px]:sr-only`):
  1. **Home (Courses)** (`/`) — `<Link href="/" onClick={() => handleRouteTabClick('/')}>`, icon `Home`, label `isRtl ? 'الرئيسية' : 'Home'`, `aria-current={isHomeTabActive ? 'page' : undefined}`.
  2. **Draws** (`/raffle`) — `<Link href="/raffle" onClick={() => handleRouteTabClick('/raffle')}>`, icon `Trophy`, label `t('raffle')`, `aria-current={isDrawsTabActive ? 'page' : undefined}`.
  3. **My Learning (Center Tab)** (`/dashboard`) — `<Link href="/dashboard" data-tour="header-tickets" onClick={() => handleRouteTabClick('/dashboard')}>`, icon `BookOpen`, label `isRtl ? 'دوراتي' : 'My Learning'`, `aria-current={isLearningTabActive ? 'page' : undefined}`.
  4. **Notifications** (`NotificationDrawer` trigger) — `<button type="button" onClick={handleToggleMobileNotifications} aria-expanded={isNotificationDrawerOpen}>`, icon `Bell`, label `isRtl ? 'الإشعارات' : 'Alerts'`.
     - **Real Notification Badge**: Render ONLY when `Boolean(user && unreadCount > 0)` inside a `<span className="relative inline-flex">` around `<Bell />`:
       ```tsx
       {Boolean(user && unreadCount > 0) && (
         <span className="absolute -top-1.5 -end-2 min-w-[16px] h-[16px] px-1 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center shadow-2xs ring-2 ring-surface">
           <bdi dir="ltr">{unreadCount > 99 ? '99+' : unreadCount}</bdi>
         </span>
       )}
       ```
  5. **Profile / Account** (`MobileNavSheet` trigger) — `<button type="button" data-tour="header-menu" onClick={handleToggleMobileProfile} aria-expanded={isMobileMenuOpen}>`, label `user ? (isRtl ? 'حسابي' : 'Profile') : (isRtl ? 'الحساب' : 'Account')`.
     - Icon: When `user` is logged in, render a circular initial badge (`<span className="relative w-5 h-5 rounded-full bg-primary/15 text-primary border border-primary/30 text-[10px] font-bold flex items-center justify-center uppercase">{(firstName || user.email).charAt(0)}</span>`, plus `{isAdmin && <span className="absolute -top-0.5 -end-0.5 w-2 h-2 rounded-full bg-brand-gold ring-1 ring-surface" />}`); when guest (`!user`), render `<UserIcon className="w-5 h-5" />`.

#### 3. Guest Sign-In Prompt inside `NotificationDrawer.tsx` (`frontend/src/components/notifications/NotificationDrawer.tsx`)
- Replace `isRtl ? 'left-0' : 'right-0'` on the slide-over panel (line `103`) with logical `end-0` so the file has zero physical directional CSS classes.
- Import `Link` from `@/i18n/routing` and `LogIn`, `Bell` from `lucide-react`.
- **CRITICAL TEST INVARIANT**: On line `151`, preserve `{effectiveIsAdmin && (` **verbatim** (`effectiveIsAdmin` is already `false` when `!token`, and `NotificationDualPersonaInvariants.test.ts` line `43` asserts the exact string `{effectiveIsAdmin && (`).
- When `!token` (guest/unauthenticated user):
  - Hide the header unread badge (`Boolean(token && unreadCount > 0)`), the header "Notification Preferences" `<Settings />` button (`Boolean(token)`), and the All/Unread filter bar (`Boolean(token)`).
  - Inside the drawer body, render a clean localized sign-in prompt card:
    - Icon: `<Bell className="w-6 h-6 text-primary" />` inside a `w-12 h-12 rounded-2xl bg-primary/10` container
    - Title: `{isRtl ? 'سجّل الدخول لتلقي الإشعارات' : 'Sign in to get notified'}`
    - Description: `{isRtl ? 'سجّل الدخول لمتابعة تنبيهات دوراتك المهنية، تذاكر السحب المجانية، ونتائج السحوبات المباشرة فور صدورها.' : 'Sign in to receive instant alerts about your vocational courses, bonus draw tickets, and live draw results.'}`
    - CTA: `<Link href="/auth/login" onClick={onClose} className="mt-4 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-xs"><LogIn className="w-4 h-4" /><span>{isRtl ? 'تسجيل الدخول / حساب جديد' : 'Sign In / Register'}</span></Link>`

#### 4. Interactive Tickets Card in Learner Dashboard (`frontend/src/components/dashboard/LearnerDashboardView.tsx`)
- Import `TicketLedgerDrawer` from `@/components/layout/TicketLedgerDrawer` and add `const [isTicketsDrawerOpen, setIsTicketsDrawerOpen] = useState(false);`.
- Convert Metric 3 (`Active Raffle Tickets` / `تذاكر سحب ترويجية نشطة`) into an interactive `<button type="button" onClick={() => setIsTicketsDrawerOpen(true)} className="w-full p-5 rounded-2xl bg-surface hover:bg-surface-secondary/70 border border-border-subtle hover:border-accent/40 shadow-2xs flex items-center justify-between gap-4 text-start transition-all cursor-pointer group">` that displays `summary.total_tickets_count`, the label, and a subtle action pill (`{isRtl ? 'عرض التذاكر' : 'View Tickets'}`).
- Mount `<TicketLedgerDrawer isOpen={isTicketsDrawerOpen} onClose={() => setIsTicketsDrawerOpen(false)} />` at the bottom of `LearnerDashboardView`, and register `window.addEventListener('knzin:open-tickets-drawer', () => setIsTicketsDrawerOpen(true))` in `HeaderHUD.tsx` so footer ticket links also open the drawer.

#### 5. Secondary Navigation, Tour Target Visibility & Bottom-Bar Tooltip Auto-Flip (`MobileNavSheet.tsx`, `TourProvider.tsx` & `TourSpotlightOverlay.tsx`)
- In `frontend/src/components/layout/MobileNavSheet.tsx`:
  - Add `overflow-y-auto` to `SheetContent` so short mobile screens scroll smoothly without clipping the footer toggles.
  - Pass `totalTickets?: number` and `onOpenTickets?: () => void` from `HeaderHUD.tsx` into `MobileNavSheet` so the Tickets card inside the sheet displays `<bdi dir="ltr">{totalTickets}</bdi>` (instead of hardcoded `0`) and opens `TicketLedgerDrawer` on click, and make the adjacent Wallet card a `<Link href="/affiliate" onClick={close}>`.
  - Add an Interactive Tour replay button (`useTour().startTour('public')`) inside `MobileNavSheet` right below the `How It Works` button so mobile users can replay the onboarding tour from their Profile sheet.
  - Strictly preserve `data-testid="mobile-sheet-theme-toggle"` above `data-testid="mobile-sheet-language-toggle"` and `{isRtl ? 'ك' : 'K'}` / `{isRtl ? 'كَنزين' : 'KNZIN'}`.
- In `frontend/src/components/tour/TourProvider.tsx` (`lines 57–89`):
  - Update DOM target lookup (`updateTargetRect` and the scroll `useEffect`) to pick the first **visible** matching element (`const nodes = Array.from(document.querySelectorAll(currentStep.targetSelector)); const el = nodes.find((n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) || null;`) so `data-tour="header-tickets"` and `data-tour="header-menu"` automatically spotlight the desktop header buttons on `>= 1024px` and the mobile bottom bar tabs on `< 1024px`.
- In `frontend/src/components/tour/TourSpotlightOverlay.tsx` (`lines 87–132`):
  - In the `'bottom'` placement branch (`lines 100–103`), check if placing the `220px` tooltip below `targetRect.bottom` would overflow the viewport bottom (`targetRect.bottom + popoverHeight + padding > viewportHeight && targetRect.top - popoverHeight - 12 >= padding`); when true, auto-flip `calculatedTop = targetRect.top - popoverHeight - 12` so the tooltip renders cleanly **above** the mobile bottom navigation bar instead of clamping directly over the spotlighted tab.

#### 6. Safe-Area & Overlap Protection (`SiteFrame.tsx` & `FloatingWhatsAppButton.tsx`)
- In `frontend/src/components/layout/SiteFrame.tsx`, wrap `<main>` and `{!isAuth && <Footer />}` inside `<div className="flex-1 flex flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">` so the fixed `h-16` bottom bar never covers either the page content (on `/auth/*` pages) or the bottom of `<Footer />` (on public pages) below `1024px`.
- In `frontend/src/components/layout/FloatingWhatsAppButton.tsx`, change `bottom-6` to `bottom-20 lg:bottom-6` so the floating WhatsApp button sits cleanly above the mobile bottom navigation bar.

---

### Phase 3: Verification & Final Report (`T017`–`T019`)
1. Create `frontend/src/tests/MobileSocialNavigationInvariants.test.ts` verifying all 7 structural, breakpoint, auth, ticket drawer, tour spotlight auto-flip, and RTL logical CSS invariants.
2. Run `npx tsc --noEmit` inside `frontend/` and verify `0` errors.
3. Run `npm test` inside `frontend/` and verify all `44` test files / `71` `describe` suites pass.
4. Verify zero forbidden physical directional classes (`left-`, `right-`, `ml-`, `mr-`, `pl-`, `pr-`, `text-left`, `text-right`) in the modified code.
5. Do NOT perform browser testing. Provide the 6-part Final Report and the Manual Browser-Testing Checklist.

# Implementation Plan: Mobile Social-Media Bottom Navigation

**Branch**: `016-mobile-social-bottom-navigation` | **Date**: 2026-10-15 | **Spec**: [spec.md](file:///D:/Work%20Projects/Knzin%20Project/specs/016-mobile-social-bottom-navigation/spec.md)

**Input**: Feature specification from `/specs/016-mobile-social-bottom-navigation/spec.md` and Pre-Code 6-Pillar Architecture from `/docs/precode/mobile-social-nav/`

---

## Summary

Replace the mobile top-corner hamburger trigger in `HeaderHUD.tsx` (`< 1024px`, `lg:hidden`) with a fixed 5-tab bottom social-media navigation bar (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`) while streamlining the mobile top header to display Brand Logo + Search + Wallet Pill (`href="/affiliate"`). Move mobile promotional Ticket Ledger access into the Learner Dashboard (`LearnerDashboardView.tsx` Metric 3 card opening `TicketLedgerDrawer`), add a friendly localized sign-in prompt for guests opening `NotificationDrawer.tsx` (while preserving `{effectiveIsAdmin && (` verbatim for `NotificationDualPersonaInvariants.test.ts`), resolve `data-tour` targets to the visible breakpoint element in `TourProvider.tsx` with bottom-bar tooltip auto-flip above the bar in `TourSpotlightOverlay.tsx`, enforce full route-tree active-tab coverage + active-tab smooth scroll-to-top + route/resize drawer auto-close in `HeaderHUD.tsx`, and add safe-area / bottom-bar clearance in `SiteFrame.tsx` (`pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0`) and `FloatingWhatsAppButton.tsx` (`bottom-20 lg:bottom-6`). Desktop navigation (`>= 1024px`, `lg:flex`) remains 100% untouched.

---

## Technical Context

**Language/Version**: TypeScript 5.x, React 19, Next.js 16 (App Router with Turbopack)

**Primary Dependencies**: `next-intl` (RTL/LTR routing & translations), `lucide-react` (existing icon library), `@radix-ui/react-dialog` (`Sheet` in `MobileNavSheet.tsx`), `@tanstack/react-query` (`useNotifications`, `useLearnerTickets`, `useLearnerDashboard`, `useAdminAccess`)

**Storage**: N/A (Zero database migrations; reads existing backend endpoints and existing `localStorage` tour keys)

**Testing**: Native Node.js test runner (`npm test` across 43 existing `.test.ts` files / 70 `describe` suites + 1 new `.test.ts` file = 44 files / 71 `describe` suites) + TypeScript compiler (`npx tsc --noEmit`)

**Target Platform**: Mobile & Tablet Web (`< 1024px`, `320px–1023px`) while preserving Desktop Web (`>= 1024px`) unchanged

**Project Type**: Full-stack web application (`frontend/` Next.js 16 + `backend/` Laravel 11)

**Performance Goals**: `0` additional network requests (verified: `useAffiliateDashboard` is intentionally NOT called in `HeaderHUD.tsx` because it fires `GET /api/v1/affiliate/dashboard` on every mount and window focus), `0 KB` new third-party dependencies, `CLS = 0.00`, `INP <= 200ms`

**Constraints**: Strictly mobile-only layout change (`lg:hidden`); zero physical directional CSS classes (`rtl-logical-guard`); preserve all pinned selectors across `NavbarDropdownInvariants.test.ts`, `RoleAwareNavigation.test.ts`, `NavigationInvariants.test.ts`, `FirstVisitUserAndAdminJourneysInvariants.test.ts`, `NotificationDualPersonaInvariants.test.ts`, `NotificationCenter.test.ts`, and `TicketLedgerDrawer.test.ts`

**Scale/Scope**: 8 existing frontend component files modified + 1 new invariant test suite created (`9` frontend files total: `1 CREATE + 8 MODIFY + 0 DELETE`); 0 backend files modified

---

## Constitution Check

*GATE: Evaluated against `.specify/memory/constitution.md` before Phase 0 research and re-verified after `/engineering-workflow` audit.*

| Principle | Status | Verification Evidence |
| :--- | :--- | :--- |
| **I. Evidence-First & Brownfield Engineering** | **PASS** | Inspected `HeaderHUD.tsx`, `MobileNavSheet.tsx`, `SiteFrame.tsx`, `FloatingWhatsAppButton.tsx`, `NotificationDrawer.tsx`, `LearnerDashboardView.tsx`, `TourProvider.tsx`, `TourSpotlightOverlay.tsx`, `useAffiliateDashboard.ts`, all `app/[locale]/*` routes, and all 7 navigation/notification/tour test suites prior to finalizing design. |
| **II. Full-Stack Ownership** | **PASS** | Verified end-to-end data flow from Laravel Sanctum APIs (`/api/v1/notifications`, `/api/v1/learner/dashboard`, `/api/v1/learner/tickets`, `/api/v1/admin/me`) through React Query hooks to UI components. |
| **IV. No-Guessing & Reconciled Truth** | **PASS** | All 5 product/UX questions resolved with the owner during `/grill-me` session (`2026-10-14`), and all 5 technical edge cases verified against the codebase during `/engineering-workflow` audit (`2026-10-15`). |
| **V. Arabic-First RTL/LTR, Responsive & Accessibility** | **PASS** | Enforces CSS Logical Properties (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`), `<bdi dir="ltr">` numeric isolation, `>= 44x44px` touch targets, `aria-current="page"`, and `aria-expanded`. |
| **VI & VII. Legal Decoupling & Server-Authoritative Finance** | **PASS** | Promotional tickets remain framed as complimentary rewards; unread badges and admin links rely strictly on backend truth (`useNotifications`, `useAdminAccess`). |
| **XI. Spec Kit SDD Lifecycle** | **PASS** | Full artifact chain (`spec.md` → `plan.md` → `research.md` → `data-model.md` → `quickstart.md` → `checklist.md` → `tasks.md` → `analysis.md`) authored and cross-audited before implementation. |
| **XII. Simplicity & Controlled Scope** | **PASS** | Zero new dependencies, zero extra API calls on mount, zero speculative abstractions, and zero unrequested changes to desktop navigation (`>= 1024px`). |

---

## Mandatory Skills, Skill Paths & CLI Verification Engines (Zero Assumptions)

Every phase of this implementation plan is governed by the following concrete skills and CLI engines. The executing agent in the IDE MUST load and enforce these skills rather than making ad-hoc assumptions:

| Skill Name | Exact `SKILL.md` Path | Concrete Responsibility & CLI Engine in This Feature |
| :--- | :--- | :--- |
| **`/speckit-implement`** & **`/spec-kit`** | `C:\Users\HP\.gemini\config\skills\speckit-implement\SKILL.md`<br>`C:\Users\HP\.gemini\config\skills\spec-kit\SKILL.md` | Executes `specs/016-mobile-social-bottom-navigation/tasks.md` in strict phase order (`T001`–`T019`), halting on any failed gate and marking tasks `[x]` upon verification. Prerequisite script: `powershell -ExecutionPolicy Bypass -File .\.specify\scripts\powershell\check-prerequisites.ps1 -Json -RequireSpec -RequireTasks` |
| **`/engineering-workflow`** | `D:\Skills\.agents\skills\engineering-workflow\SKILL.md` | Enforces the 6 Laws of Cognition (`Law 1: Zero Blind Code Writing`, `Law 2: 3-Layer Stack Synchronization`, `Law 4: Surgical Parsimony`, `Law 6: Radical Intellectual Humility`) and the 6-part Final Report + Manual Browser-Testing Checklist. |
| **`/impeccable`** | `D:\Work Projects\Knzin Project\.agents\skills\impeccable\SKILL.md`<br>`D:\Work Projects\Knzin Project\.agents\skills\impeccable\reference\operate.md`<br>`D:\Work Projects\Knzin Project\.agents\skills\impeccable\reference\craft-floor.md` | Enforces **Operate Mode** (`operate.md`: scanability, earned familiarity, container-escaping overlays, 150–250ms state transitions, restrained inactive state with semantic accent only on active tab/badges) and **Craft Floor** (`craft-floor.md`: all interactive states, `tabular-nums`, ≥4.5:1 contrast, themed focus rings, and *"The brief wins / Refinement preserves"*). Do NOT run `impeccable live` or browser-launching commands. |
| **`/design-taste-frontend`** | `D:\Work Projects\Knzin Project\.agents\skills\taste-skill\SKILL.md` | Applies the **"Single Component / Existing Brand System"** protocol (`SKILL.md` lines `374–385`): skip `draw.mjs` (preserve KNZiN's `Mesopotamian Prestige` palette & typography), enforce 1–2 word micro-labels with zero wrapping, eliminate decorative clutter, and do NOT launch headless Chrome (`inspect.mjs`). |
| **`/muaz-skill`** | `D:\Work Projects\Knzin Project\.agents\skills\muaz-skill\SKILL.md` | Enforces KNZiN's semantic design tokens (`bg-surface`, `bg-surface-secondary`, `bg-surface-elevated`, `border-border-subtle`, `text-content-primary`, `text-content-secondary`, `text-content-muted`, `bg-primary`, `text-accent`, `text-brand-gold`), `>= 44x44px` (`min-h-[44px]`) touch targets, and anti-slop discipline.<br>**CLI Engines**:<br>• `python D:\Skills\.agents\skills\muaz-skill\scripts\token_audit.py`<br>• `python D:\Skills\.agents\skills\muaz-skill\scripts\anti_slop.py`<br>• `python D:\Skills\.agents\skills\muaz-skill\scripts\quality_gate.py` |
| **`/rtl-logical-guard`** | `D:\Work Projects\Knzin Project\.agents\skills\rtl-logical-guard\SKILL.md` | Enforces 100% CSS Logical Properties (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `inset-x-*`), replaces `isRtl ? 'left-0' : 'right-0'` with `end-0` in `NotificationDrawer.tsx` (line 103), wraps numeric badges/counts in `<bdi dir="ltr">`, and verifies `0` physical directional classes (`left-*`, `right-*`, `ml-*`, `mr-*`, `pl-*`, `pr-*`, `text-left`, `text-right`). |
| **`/nextjs-fullstack`** | `D:\Work Projects\Knzin Project\.agents\skills\nextjs-fullstack\SKILL.md` | Enforces Next.js 16 App Router + React 19 `"use client"` boundary rules, locale-aware routing via `@/i18n/routing` (`Link`, `usePathname`, `useRouter`), and prevents CSS `backdrop-blur-md` containing-block traps by rendering the fixed bottom `<nav>` as a Fragment sibling outside `<header>` in `HeaderHUD.tsx`. |
| **`/clean-code-guard`** | `D:\Work Projects\Knzin Project\.agents\skills\clean-code-guard\SKILL.md` | Enforces surgical edits: removes unused `Menu` icon import when removing the mobile hamburger button in `HeaderHUD.tsx` (line 17), adds `Home`, `BookOpen`, `Bell` imports, introduces `0` new dependencies, and leaves desktop navigation (`>= 1024px`) 100% untouched. |
| **`/test-guard`** & **`/testing-qa`** | `D:\Work Projects\Knzin Project\.agents\skills\test-guard\SKILL.md`<br>`D:\Work Projects\Knzin Project\.agents\skills\testing-qa\SKILL.md` | Enforces passing `npx tsc --noEmit` (`0` errors) and `npm test` across all `43` existing test files / `70` suites (`NavbarDropdownInvariants.test.ts`, `RoleAwareNavigation.test.ts`, `NavigationInvariants.test.ts`, `FirstVisitUserAndAdminJourneysInvariants.test.ts`, `NotificationDualPersonaInvariants.test.ts`, `NotificationCenter.test.ts`, `TicketLedgerDrawer.test.ts`) plus the new `MobileSocialNavigationInvariants.test.ts` (`44` files / `71` suites total). |
| **`/web-precode`** | `D:\Work Projects\Knzin Project\.agents\skills\web-precode\SKILL.md` | Governs the 6 Pre-Coding Pillars in `docs/precode/mobile-social-nav/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`).<br>**CLI Engine**: `python D:\Skills\.agents\scripts\agent_os.py precode audit "D:\Work Projects\Knzin Project\docs\precode\mobile-social-nav"` |

---

## Project Structure

### Documentation (this feature)

```text
specs/016-mobile-social-bottom-navigation/
├── spec.md              # Feature specification (/speckit-specify & /speckit-clarify)
├── plan.md              # This technical implementation plan (/speckit-plan)
├── research.md          # Phase 0 architectural decisions & rationale (/speckit-plan)
├── data-model.md        # Phase 1 state & entity contracts (/speckit-plan)
├── quickstart.md        # Phase 1 CLI verification & manual test runbook (/speckit-plan)
├── checklist.md         # Phase 5 requirements quality checklist (/speckit-checklist)
├── tasks.md             # Phase 6 dependency-ordered executable tasks (/speckit-tasks)
├── analysis.md          # Phase 7 cross-artifact consistency report (/speckit-analyze)
└── checklists/
    └── requirements.md  # Built-in spec quality checklist
```

### Source Code (repository root `D:\Work Projects\Knzin Project`)

```text
frontend/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── HeaderHUD.tsx              # [MODIFY] Mobile top Wallet pill + Fragment sibling 5-tab fixed bottom bar (<1024px) + route/resize drawer cleanup + re-tap scroll-to-top
│   │   │   ├── MobileNavSheet.tsx         # [MODIFY] Add overflow-y-auto, real totalTickets & tour replay button
│   │   │   ├── SiteFrame.tsx              # [MODIFY] Wrap <main> and <Footer /> in pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0
│   │   │   └── FloatingWhatsAppButton.tsx # [MODIFY] Shift bottom-6 to bottom-20 lg:bottom-6 to clear bottom bar
│   │   ├── notifications/
│   │   │   └── NotificationDrawer.tsx     # [MODIFY] Replace left-0/right-0 with end-0; render guest "Sign in to get notified" CTA when !token while preserving {effectiveIsAdmin && (
│   │   ├── dashboard/
│   │   │   └── LearnerDashboardView.tsx   # [MODIFY] Make Metric 3 (Active Raffle Tickets) open TicketLedgerDrawer
│   │   └── tour/
│   │       ├── TourProvider.tsx           # [MODIFY] Resolve data-tour targetSelector to visible element (width > 0 && height > 0)
│   │       └── TourSpotlightOverlay.tsx   # [MODIFY] Auto-flip 'bottom' placement above target when spotlighting bottom bar tabs
│   └── tests/
│       ├── NavbarDropdownInvariants.test.ts               # [VERIFY] Existing pinned invariants
│       ├── RoleAwareNavigation.test.ts                    # [VERIFY] Existing pinned invariants
│       ├── NavigationInvariants.test.ts                   # [VERIFY] Existing pinned invariants
│       ├── FirstVisitUserAndAdminJourneysInvariants.test.ts # [VERIFY] Existing pinned invariants
│       ├── NotificationDualPersonaInvariants.test.ts      # [VERIFY] Existing pinned invariants
│       ├── NotificationCenter.test.ts                     # [VERIFY] Existing pinned invariants
│       ├── TicketLedgerDrawer.test.ts                     # [VERIFY] Existing pinned invariants
│       └── MobileSocialNavigationInvariants.test.ts       # [CREATE] New invariant test suite for Feature 016
```

**Structure Decision**: Existing Next.js 16 `frontend/src/components/` architecture is preserved. The mobile bottom `<nav>` is rendered inside `HeaderHUD.tsx` as a sibling outside `<header>` (wrapped in `<>...</>`) so it shares `HeaderHUD` state directly without being trapped by `<header>`'s `backdrop-blur-md` containing block on scroll.

---

## Technical Mapping (`FR-###` to Implementation)

| Requirement | Target File(s) | Concrete Technical Mechanism |
| :--- | :--- | :--- |
| **FR-001, FR-002, FR-003** | `frontend/src/components/layout/HeaderHUD.tsx` | Remove mobile `<Menu />` button; wrap return in `<>...</>` and render sibling `<nav dir={isRtl ? 'rtl' : 'ltr'} className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-surface/95 backdrop-blur-md border-t border-border-subtle pb-[env(safe-area-inset-bottom)]">` containing a `grid-cols-5 h-16` bar (`Home`, `Draws`, `My Learning`, `Notifications`, `Profile`) with `min-h-[44px]`, top `h-0.5 bg-primary` active pill, `lucide-react` icons, and `10px–11px` micro-labels. |
| **FR-004** | `frontend/src/components/layout/HeaderHUD.tsx` | Mutual-exclusion state handlers (`handleToggleMobileNotifications`, `handleToggleMobileProfile`, `closeMobileDrawers`, `handleRouteTabClick` with active-tab smooth scroll-to-top), full `app/[locale]/*` route-tree active matching (`isCourseLearnRoute = /^\/courses\/[^/]+\/learn(?:\/\|$)/.test(pathname)` routes to `My Learning`), and `useEffect` hooks auto-closing mobile drawers on `[pathname]` change or `>= 1024px` resize. |
| **FR-005** | `frontend/src/components/layout/HeaderHUD.tsx` | Render `<span className="absolute -top-1.5 -end-2 ..."><bdi dir="ltr">{unreadCount > 99 ? '99+' : unreadCount}</bdi></span>` inside Tab 4 (`Notifications`) strictly when `Boolean(user && unreadCount > 0)`. |
| **FR-006** | `frontend/src/components/notifications/NotificationDrawer.tsx` | Replace `isRtl ? 'left-0' : 'right-0'` with logical `end-0`; preserve `{effectiveIsAdmin && (` verbatim on line `151`; branch on `!token`: hide the header `<Settings />` button and All/Unread filter bar, and render a centered guest card (`"سجّل الدخول لتلقي الإشعارات"` / `"Sign in to get notified"`) with `<Link href="/auth/login" onClick={onClose}>`. |
| **FR-007** | `frontend/src/components/layout/HeaderHUD.tsx` | Add `<Link href="/affiliate" className="lg:hidden ...">` Wallet pill in top header; change top Ticket button to `hidden lg:flex`, wrap top `<NotificationBell />` in `<div className="hidden lg:flex">`, change top guest Sign-In link to `hidden lg:inline-flex`, and listen for `knzin:open-tickets-drawer` in `HeaderHUD`. |
| **FR-008** | `frontend/src/components/dashboard/LearnerDashboardView.tsx` | Add `isTicketsDrawerOpen` state, convert Metric 3 (`Active Raffle Tickets`) into a `<button type="button" onClick={() => setIsTicketsDrawerOpen(true)}>`, and mount `<TicketLedgerDrawer isOpen={isTicketsDrawerOpen} onClose={() => setIsTicketsDrawerOpen(false)} />`. |
| **FR-009** | `MobileNavSheet.tsx`, `TourProvider.tsx`, `TourSpotlightOverlay.tsx` | Pass `totalTickets` and `onOpenTickets` to `MobileNavSheet`, add `startTour('public')` button below `How It Works`, add `overflow-y-auto` to `SheetContent`, update `TourProvider.tsx` to query `querySelectorAll` and select the first element with `rect.width > 0 && rect.height > 0`, and update `TourSpotlightOverlay.tsx` (`lines 87–132`) to auto-flip `'bottom'` placement above the spotlighted element when `targetRect.bottom + popoverHeight + padding > viewportHeight`. |
| **FR-010** | `SiteFrame.tsx`, `FloatingWhatsAppButton.tsx` | Wrap `<main>` and `{!isAuth && <Footer />}` in `<div className="flex-1 flex flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">` in `SiteFrame.tsx` so neither `<main>` (on auth pages) nor `<Footer />` (on public pages) is covered by the bottom bar; update `FloatingWhatsAppButton.tsx` from `bottom-6` to `bottom-20 lg:bottom-6`. |

---

## Complexity Tracking

> Zero constitutional violations. No complexity exceptions required.

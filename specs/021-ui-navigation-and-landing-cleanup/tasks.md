# Tasks: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

**Input**: Design documents from `/specs/021-ui-navigation-and-landing-cleanup/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/ui-navigation-contracts.md`, `quickstart.md`) and `/docs/precode/021-ui-navigation-and-landing-cleanup/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`)
**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/ui-navigation-contracts.md`

**Tests**: Included and mandatory per `/test-guard` and `/engineering-workflow`.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Exact repo-relative file paths and bound skills are included in every task

---

## Phase 1: Foundational (Global Radix `[data-state="closed"]` Pointer-Events Fix — Req 2)

**Purpose**: Unblock all closed Radix triggers across the application before modifying header dropdowns or syllabus accordions.

- [X] T001 Update `frontend/src/app/globals.css` (lines 476–485) so `[data-state="closed"] { pointer-events: none; }` is scoped strictly to closing overlay/content layers (`[data-slot$="-overlay"][data-state="closed"]`, `[data-slot$="-content"][data-state="closed"]:not([data-slot="accordion-content"])`, `[role="dialog"][data-state="closed"]`) while keeping closed interactive triggers (`button[data-state="closed"]`, `[role="button"][data-state="closed"]`, `[data-slot$="-trigger"][data-state="closed"]`, `[data-slot="accordion-item"][data-state="closed"]`) at `pointer-events: auto` (**Skills**: `/impeccable`, `/shadcn-ui`, `/muaz-skill`, `/nextjs-fullstack`)
- [X] T002 Update `frontend/src/tests/MotionAndScrollSmoothnessInvariants.test.ts` to assert the scoped `[data-state="closed"]` overlay vs. trigger pointer-event rules in `frontend/src/app/globals.css` (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)

---

## Phase 2: User Story 1 - Visitor Header Sign-In CTA, Compact Preferences Menu & Working Radix Dropdowns (Priority: P1) 🎯 MVP

**Goal**: Replace the unauthenticated visitor `زائر` (`Guest`) dropdown in `HeaderHUD.tsx` with a clear Sign-In CTA (`/auth/login`) and a compact Preferences trigger (`Theme`, `Language`, `How It Works`) while preserving `#user-menu-trigger` for authenticated learners and admins (Req 1 Option A & Req 2).

**Independent Test**: Render `HeaderHUD.tsx` when `!isAuthenticated` and when `isAuthenticated` (`learner` and `admin`), verifying `data-testid="preferences-menu-trigger"` for guests and `#user-menu-trigger` for signed-in users.

- [X] T003 [US1] Update `frontend/src/components/layout/HeaderHUD.tsx` so unauthenticated visitors see the Sign-In CTA (`/auth/login`, `data-testid="header-signin-cta"`) and a compact Preferences trigger (`data-testid="preferences-menu-trigger"`) containing only Theme, Language, and How It Works (removing the `زائر` profile badge and guest login block from the menu), while authenticated learners and admins retain `#user-menu-trigger` (**Skills**: `/impeccable`, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`)

---

## Phase 3: User Story 2 - Streamlined Homepage Sequence, Hero Bar Removal & Duplicate Draw Sections Removal (Priority: P1)

**Goal**: Remove the Hero bottom promotional bar (Req 3 Option A), remove the lower 3-card draw row and lower Ticket Ladder + 2 promo cards while keeping the single main grand-prize/draw card (Req 4 Option A), and remove `<TheHookSection />` while ordering the homepage strictly as `1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog` (with `<ResumeHeroCard />` at the start of Courses for signed-in learners) $\rightarrow$ `<FaqAccordion />` (Req 5 Option A).

**Independent Test**: Inspect `CatalogClientView.tsx` and `HeroGrandPrizeCountdown.tsx` to verify the exact section order and confirm all removed promotional sub-sections are absent.

- [X] T004 [P] [US2] Update `frontend/src/components/draws/HeroGrandPrizeCountdown.tsx` to keep the main grand-prize/draw card immediately below the Hero (lines 79–198) and remove the lower 3-card Monthly/Weekly/Daily draw-track row (lines 200–240) (**Skills**: `/impeccable`, `/muaz-skill`, `/nextjs-fullstack`, `/rtl-logical-guard`)
- [X] T005 [US2] Update `frontend/src/components/catalog/CatalogClientView.tsx` to: (a) remove the entire Hero bottom promotional bar (3 bullets, payment methods list, and duplicate secondary scroll link — Req 3 Option A); (b) remove `<TheHookSection />` from the render tree while keeping `TheHookSection.tsx` on disk (Req 5 Option A); (c) remove the lower Ticket Ladder (`ladderCms`) and 2 associated promo cards (`referralCms` & `freeCardCms` — Req 4 Option A); and (d) order sections strictly as `1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog` (with `<ResumeHeroCard />` placed at the start of Courses for signed-in learners) $\rightarrow$ `<FaqAccordion />` (**Skills**: `/impeccable`, `/muaz-skill`, `/nextjs-fullstack`, `/rtl-logical-guard`)

---

## Phase 4: User Story 3 - Streamlined 4-Part Global Footer (Priority: P2)

**Goal**: Remove the "Start Now" (`ابدأ الآن`) column and the brief KNZiN description paragraph from `Footer.tsx`, arranging retained content in the strict 4-part sequence: `1. KNZiN section` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name` (Req 6 Option A).

**Independent Test**: Inspect `Footer.tsx` DOM structure and test IDs (`footer-section-knzin`, `footer-section-social`, `footer-section-copyright`, `footer-section-company`) in strict order.

- [X] T006 [P] [US3] Update `frontend/src/components/layout/Footer.tsx` to remove the `ابدأ الآن` (`Start Now`) column and brief KNZiN description paragraph (`brand_desc_ar` / `brand_desc_en`), ordering retained sections strictly as `1. KNZiN section` (`data-testid="footer-section-knzin"`) $\rightarrow$ `2. Social media links` (`data-testid="footer-section-social"`) $\rightarrow$ `3. Copyright notice` (`data-testid="footer-section-copyright"`) $\rightarrow$ `4. Company name` (`data-testid="footer-section-company"`) (**Skills**: `/impeccable`, `/muaz-skill`, `/nextjs-fullstack`, `/rtl-logical-guard`)

---

## Phase 5: User Story 4 - Mobile Notification Drawer Reliability & Course Detail Sticky Bar Clearance (Priority: P1)

**Goal**: Ensure tapping the mobile bottom-navigation notification icon reliably opens `NotificationDrawer.tsx` (Req 7), and position `CourseProgressBar.tsx` above the `h-16` (`4rem`) mobile/tablet bottom navigation bar on `/[locale]/courses/[slug]` (Req 9 Option A).

**Independent Test**: Verify `z-[45]`, `touch-manipulation`, and `pointer-events-none` on `data-testid="mobile-bottom-nav-notifications"` in `HeaderHUD.tsx` and `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` in `CourseProgressBar.tsx`.

- [X] T007 [P] [US4] Update the mobile bottom navigation bar in `frontend/src/components/layout/HeaderHUD.tsx` and `frontend/src/components/notifications/NotificationDrawer.tsx` so the mobile nav container uses `z-[45]`, `data-testid="mobile-bottom-nav-notifications"` uses `touch-manipulation`, and its inner icon/badge spans use `pointer-events-none` (Req 7) (**Skills**: `/impeccable`, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`)
- [X] T008 [P] [US4] Update `frontend/src/components/course/CourseProgressBar.tsx` (`bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30`) and `frontend/src/components/course/CourseDetailClientView.tsx` (`pb-40 lg:pb-28`) so the sticky course bar clears the `h-16` mobile/tablet bottom navigation bar on `/[locale]/courses/[slug]` (Req 9 Option A) (**Skills**: `/impeccable`, `/muaz-skill`, `/nextjs-fullstack`, `/rtl-logical-guard`)

---

## Phase 6: Polish & Automated Invariant Verification (`/test-guard`)

- [X] T009 [P] Update `frontend/src/tests/RoleAwareNavigation.test.ts` and `frontend/src/tests/DrawTracksAndMarketingUiInvariants.test.ts` to match the streamlined homepage, visitor header, and 4-part footer contracts (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)
- [X] T010 Create `frontend/src/tests/UiNavigationAndLandingCleanupInvariants.test.ts` verifying Requirements 1, 2, 3, 4, 5, 6, 7, and 9 (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)
- [X] T011 Run `npm --prefix frontend exec tsc -- --noEmit` and `npm --prefix frontend test` to confirm `0` TypeScript errors and `100%` passing tests (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`)


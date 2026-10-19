# 06 — Implementation Plan: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Global Radix [data-state=closed] Pointer-Events Fix (Req 2)"] --> P2["Phase 2: Visitor Header & Mobile Bottom-Nav Notifications Fix (Reqs 1 & 7)"]
    P2 --> P3["Phase 3: Homepage Hero, Draw Sections & Sequence Cleanup (Reqs 3, 4 & 5)"]
    P3 --> P4["Phase 4: Footer 4-Part Redesign & Course Detail Nav Clearance (Reqs 6 & 9)"]
    P4 --> P5["Phase 5: Automated Invariant Tests & TypeScript Verification"]
```

---

## 2. Phased Task Battery (`11` Tasks — `1 CREATE + 11 MODIFY + 0 DELETE = 12 TOTAL` Files)

> **Skill Governance for `021-ui-navigation-and-landing-cleanup`**:
> - **Primary UI Skill**: `/impeccable`
> - **Supporting Frontend / UI / RTL Skills**: `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`
> - **Backend / Database Skills**: *None required (`021` is strictly Frontend UI/CSS/Navigation)*
> - **Quality & Test Guard Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`

### Phase 1: Foundational — Global Radix `[data-state="closed"]` Pointer-Events Fix (Req 2)
- [X] **T001** (**Skills**: `/impeccable` *(primary UI)*, `/shadcn-ui`, `/muaz-skill`, `/nextjs-fullstack`): Update `frontend/src/app/globals.css` (lines 476–485) so `[data-state="closed"]` pointer-events suppression applies only to closing overlay/content layers (`[data-slot$="-overlay"][data-state="closed"]`, `[data-slot$="-content"][data-state="closed"]:not([data-slot="accordion-content"])`, `[role="dialog"][data-state="closed"]`) while keeping interactive triggers (`button[data-state="closed"]`, `[role="button"][data-state="closed"]`, `[data-slot$="-trigger"][data-state="closed"]`, `[data-slot="accordion-item"][data-state="closed"]`) interactive (`pointer-events: auto`).
- [X] **T002** (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`): Update `frontend/src/tests/MotionAndScrollSmoothnessInvariants.test.ts` to assert that closed overlay/dialog layers disable pointer events while closed Radix trigger buttons remain interactive.

### Phase 2: User Story 1 — Visitor Header Sign-In CTA & Compact Preferences Menu (Req 1 Option A & Req 2)
- [X] **T003** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/layout/HeaderHUD.tsx` for **Requirement 1 (Option A)**:
  - When `!isAuthenticated`: remove the `زائر` (`Guest`) profile badge and guest login block from the dropdown; display the primary Sign-In CTA (`/auth/login`, `data-testid="header-signin-cta"`) alongside a compact Preferences icon trigger (`data-testid="preferences-menu-trigger"`) containing only **Theme**, **Language**, and **How It Works** (`كيف يعمل؟`).
  - When `isAuthenticated`: preserve `#user-menu-trigger` with full learner and administrator navigation (`لوحة التحكم` / `/admin`, `/dashboard`, `/affiliate`, preferences, logout).

### Phase 3: User Story 2 — Streamlined Homepage Sequence, Hero Bar Removal & Duplicate Draw Sections Removal (Reqs 3, 4 & 5 Option A)
- [X] **T004** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/draws/HeroGrandPrizeCountdown.tsx` for **Requirement 4 (Option A)** to keep the main grand-prize/draw card immediately below the Hero (lines 79–198) and remove the lower 3-card Monthly/Weekly/Daily draw row (lines 200–240).
- [X] **T005** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/catalog/CatalogClientView.tsx` for **Requirements 3, 4, and 5 (Option A)** to:
  - Remove the entire Hero bottom promotional bar (the 3 promotional bullets, the `Visa / Mastercard`, `Apple Pay / Google Pay`, `USDT` payment methods list, and the secondary `تصفح الدورات المتاحة ↓` scroll link), keeping only the primary Hero CTA (`استكشف الدورات المتاحة`).
  - Stop rendering `<TheHookSection />` (retaining `TheHookSection.tsx` on disk).
  - Remove the lower Ticket Ladder (`ladderCms`) and its 2 associated promotional cards (`referralCms` & `freeCardCms`, lines 214–360).
  - Enforce the strict primary sequence: `1. Hero` $\rightarrow$ `2. Main prize/draw card (<HeroGrandPrizeCountdown />)` $\rightarrow$ `3. Courses/catalog` (moving `<ResumeHeroCard />` to the start of the Courses section for signed-in learners) $\rightarrow$ `<FaqAccordion />`.

### Phase 4: User Story 3 — Streamlined 4-Part Global Footer (Req 6 Option A)
- [X] **T006** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/layout/Footer.tsx` for **Requirement 6 (Option A)**:
  - Remove the "Start Now" (`ابدأ الآن`) column and the brief KNZiN description paragraph (`brand_desc_ar` / `brand_desc_en`).
  - Arrange the retained footer content in the strict 4-part order: `1. KNZiN section (brand identity + navigation/legal links)` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name (DigAge Solutions / ديجتال أيج)`.

### Phase 5: User Story 4 — Mobile Notification Drawer Reliability & Course Detail Sticky Bar Clearance (Reqs 7 & 9 Option A)
- [X] **T007** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/shadcn-ui`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update the mobile bottom navigation bar in `frontend/src/components/layout/HeaderHUD.tsx` and `frontend/src/components/notifications/NotificationDrawer.tsx` for **Requirement 7**:
  - Elevate the mobile bottom nav container to `z-[45]`, add `touch-manipulation` to `data-testid="mobile-bottom-nav-notifications"`, and add `pointer-events-none` to its inner icon and badge spans so tapping the mobile notification icon reliably opens `NotificationDrawer`.
- [X] **T008** (**Skills**: `/impeccable` *(primary UI)*, `/muaz-skill`, `/nextjs-fullstack`, `/rtl-logical-guard`): Update `frontend/src/components/course/CourseProgressBar.tsx` and `frontend/src/components/course/CourseDetailClientView.tsx` for **Requirement 9 (Option A)**:
  - Position `CourseProgressBar.tsx` at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` so it clears the `h-16` (`4rem`) mobile/tablet bottom navigation bar.
  - Increase `CourseDetailClientView.tsx` bottom padding to `pb-40 lg:pb-28`.

### Phase 6: Automated Invariant Tests & Quality Gates (`/test-guard`)
- [X] **T009** (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`): Update existing test suites (`frontend/src/tests/RoleAwareNavigation.test.ts` and `frontend/src/tests/DrawTracksAndMarketingUiInvariants.test.ts`) to align with the approved homepage, header, and footer structure.
- [X] **T010** (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`): Create `frontend/src/tests/UiNavigationAndLandingCleanupInvariants.test.ts` verifying Requirements 1, 2, 3, 4, 5, 6, 7, and 9.
- [X] **T011** (**Skills**: `/test-guard`, `/testing-qa`, `/clean-code-guard`): Run `npm --prefix frontend exec tsc -- --noEmit` and `npm --prefix frontend test` to confirm `0` TypeScript errors and `100%` passing tests.

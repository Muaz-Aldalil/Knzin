# Phase 0 Research & Root-Cause Decisions: `021-ui-navigation-and-landing-cleanup`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/plan.md)  
**Date**: 2026-10-18

---

## 1. Root Cause of Nonfunctional Radix Dropdowns & Accordions (Req 2)

- **Observed Symptom**: Clicking `#user-menu-trigger` in `HeaderHUD.tsx` or closed syllabus accordion items in `CoursePartList.tsx` does nothing.
- **Root Cause**: `frontend/src/app/globals.css` lines 476–478 define:
  ```css
  [data-state="closed"] {
    pointer-events: none;
  }
  ```
  Radix UI primitives (`DropdownMenuTrigger`, `AccordionItem`, `AccordionTrigger`, `DialogTrigger`, `SheetTrigger`, `DrawerTrigger`) set `data-state="closed"` on the trigger button itself whenever the menu/accordion/dialog is closed. Applying `pointer-events: none` globally to `[data-state="closed"]` disables clicks on every closed trigger.
- **Decision**: Scope `pointer-events: none` to closing overlay/content layers (`[data-slot$="-overlay"][data-state="closed"]`, `[data-slot$="-content"][data-state="closed"]:not([data-slot="accordion-content"])`, `[role="dialog"][data-state="closed"]`) and explicitly enforce `pointer-events: auto` on interactive triggers (`button[data-state="closed"]`, `[role="button"][data-state="closed"]`, `[data-slot$="-trigger"][data-state="closed"]`, `[data-slot="accordion-item"][data-state="closed"]`).

---

## 2. Visitor Header Controls vs. Authenticated Account Menu (Req 1 — Option A)

- **Decision**: When `!isAuthenticated`, remove the `زائر` (`Guest`) profile badge and the duplicate guest login card inside the dropdown; render the primary Sign-In CTA (`/auth/login`) next to a compact Preferences icon trigger (`data-testid="preferences-menu-trigger"`) containing **Theme**, **Language**, and **How It Works**. When `isAuthenticated`, preserve `#user-menu-trigger` and all learner/admin links.
- **Rationale**: Eliminates the confusing "Guest Account" identity while keeping essential site preferences (`Theme`, `Language`, `How It Works`) accessible in 1 click on desktop and mobile.

---

## 3. Homepage Section Consolidation & Sequence (Reqs 3, 4 & 5 — Option A)

- **Decision**:
  1. Remove the entire Hero bottom promotional bar (`CatalogClientView.tsx` lines 159–201: 3 bullets, payment methods list, and secondary scroll link).
  2. Keep the main grand-prize/draw card immediately below the Hero (`HeroGrandPrizeCountdown.tsx` lines 79–198) and remove the lower 3-card Monthly/Weekly/Daily row (`HeroGrandPrizeCountdown.tsx` lines 200–240) plus the lower Ticket Ladder (`ladderCms`) and 2 associated promo cards (`CatalogClientView.tsx` lines 214–360).
  3. Stop rendering `<TheHookSection />` in `CatalogClientView.tsx` (preserving `TheHookSection.tsx` on disk for unit tests), move `<ResumeHeroCard />` into the top of the Courses section for signed-in learners, and keep `<FaqAccordion />` below Courses.
- **Rationale**: Creates an immediate, high-conversion `1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog` flow with zero duplicate draw blocks.

---

## 4. Mobile Notification Trigger & Course Detail Sticky Bar Clearance (Reqs 7 & 9 — Option A)

- **Decision**:
  1. Elevate the mobile bottom navigation bar in `HeaderHUD.tsx` to `z-[45]`, add `touch-manipulation` to `data-testid="mobile-bottom-nav-notifications"`, and apply `pointer-events-none` to inner icon/badge spans.
  2. Position `CourseProgressBar.tsx` at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` and increase `CourseDetailClientView.tsx` bottom padding to `pb-40 lg:pb-28`.
- **Rationale**: Prevents fixed bottom bars from colliding on `< 1024px` viewports and guarantees reliable touch activation on mobile notifications.

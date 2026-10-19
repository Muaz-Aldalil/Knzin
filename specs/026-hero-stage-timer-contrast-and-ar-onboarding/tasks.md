# Tasks: Volumetric 3D Hero Stage, Arabic "How KNZiN Works" Visuals, Centered Undismissable Bottom Bar, High-Contrast In-Image Timer & Full-Stack Sync (`026-hero-stage-timer-contrast-and-ar-onboarding`)

**Input**: Design documents from `/specs/026-hero-stage-timer-contrast-and-ar-onboarding/` (`spec.md`, `plan.md`, `checklist.md`) and `/docs/precode/026-hero-stage-timer-contrast-and-ar-onboarding/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`)

---

## Phase 1: Foundational — Backend CMS Defaults, Database Sync & Weekly Draw Tier Parity (`US5`)

- [X] T001 [P] [US5] Update canonical `hero.hero_image_url` (`'/images/hero/hero-direction-1-architectural-stage.jpg'`) and 4-step `site_shell.how_it_works_steps` defaults in `backend/app/Services/LandingCmsService.php`
- [X] T002 [P] [US5] Add `weekly` tier validation rule (`in:hourly,daily,weekly,monthly`) to `backend/app/Http/Requests/Admin/StoreDrawRequest.php` and `backend/app/Http/Requests/Admin/UpdateDrawRequest.php`
- [X] T003 [P] [US5] Add `<option value="weekly">` to the draw tier selector (`data-testid="select-draw-tier"`) in `frontend/src/components/admin/DrawForm.tsx`

---

## Phase 2: User Story 1 — Volumetric 3D Hero Stage & Non-Repetitive Vision Copy (`US1`)

- [X] T004 [P] [US1] Render the volumetric architectural stage backdrop (`hero-direction-1-architectural-stage.jpg` / `heroCms?.hero_image_url`) with `#0a0d14` dark stage base, calibrated vignette scrim, high-contrast typography, and non-repetitive Vision subheading in `frontend/src/components/catalog/CatalogClientView.tsx`

---

## Phase 3: User Story 2 & 3 — Arabic "How KNZiN Works" Illustrations & Centered Undismissable Bottom Bar (`US2` & `US3`)

- [X] T005 [P] [US2] Wire locale-aware Arabic (`step-1-course-ar.jpg` .. `step-4-partner-ar.jpg`) and English (`step-1-course.jpg` .. `step-4-partner.jpg`) step illustrations in `frontend/src/components/layout/HowItWorksModal.tsx`
- [X] T006 [P] [US3] Center the trigger button (`justify-center`) and remove `isDismissed` state, `sessionStorage` persistence, `useAnimatedPresence`, and the close `X` button in `frontend/src/components/layout/HowItWorksBottomBar.tsx`

---

## Phase 4: User Story 4 — High-Contrast In-Image Countdown Timer Overlay (`US4`)

- [X] T007 [US4] Add `variant?: 'default' | 'overlay'` with high-contrast dark obsidian digit wells (`bg-slate-950/95`), white/amber-gold `font-black` numerals, and `text-white font-extrabold drop-shadow` unit labels (`days`, `hours`, `minutes`, `seconds`) and colons (`:`) in `frontend/src/components/draws/CountdownClock.tsx`
- [X] T008 [US4] Pass `variant="overlay"` to `<CountdownClock />` and wrap `data-testid="hero-in-image-timer"` in a dark glassmorphic backing plate (`bg-slate-950/80 backdrop-blur-md border-white/20`) over a deepened `from-black/95 via-black/75 to-black/55` scrim in `frontend/src/components/draws/HeroGrandPrizeCountdown.tsx`

---

## Phase 5: Verification & Full-Stack Invariant Tests

- [X] T009 [P] Update frontend invariant assertions in `frontend/src/tests/HowItWorksInvariants.test.ts` and `frontend/src/tests/PolymarketInteractiveDrawsInvariants.test.ts` to verify Arabic/English step illustrations, centered undismissable bottom bar, volumetric Hero stage, and high-contrast overlay timer
- [X] T010 [P] Update backend CMS assertions in `backend/tests/Feature/Admin/AdminLandingCmsTest.php` and `backend/tests/Feature/Admin/SiteWideCmsTest.php` and run full verification (`npx tsc --noEmit`, `npx tsx --test`, and `php artisan test`)

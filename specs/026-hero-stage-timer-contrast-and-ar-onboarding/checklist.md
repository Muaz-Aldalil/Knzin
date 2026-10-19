# Quality & Acceptance Checklist: Volumetric 3D Hero Stage, Arabic "How KNZiN Works" Visuals, Centered Undismissable Bottom Bar, High-Contrast In-Image Timer & Full-Stack Sync (`026-hero-stage-timer-contrast-and-ar-onboarding`)

## 1. Volumetric Hero Stage, Non-Repetition & Theme Resilience (`US1` / `FR-001`)
- [X] **CHK-001**: `<section data-testid="hero-section" data-tour="public-hero">` renders `<img data-testid="hero-stage-backdrop" />` using `heroCms?.hero_image_url?.trim() || '/images/hero/hero-direction-1-architectural-stage.jpg'`.
- [X] **CHK-002**: `<section data-testid="hero-section">` includes an explicit dark obsidian base (`bg-[#0a0d14]`) and calibrated scrim (`from-slate-950/60 via-slate-950/45 to-slate-950/90`) so white (`text-white`) and gold (`text-amber-400`) Hero typography maintains `AAA` contrast in both Dark Mode and Light Mode.
- [X] **CHK-003**: `defaultHookSubheading` in `CatalogClientView.tsx` matches the pure Vision quote (`TheHookInvariants.test.ts`) and removes the duplicate `$2.00 / $10.00 / $12.00 / 12 tickets` sentence.
- [X] **CHK-004**: The Hero section contains zero floating stat cards, zero price pills, zero ticket badges, and zero duplicate widgets from lower sections.
- [X] **CHK-005**: `min-h-[100vh] min-h-[100dvh]` and `data-testid="hero-primary-cta"` invariants in `UiNavigationAndLandingCleanupInvariants.test.ts` pass `100%`.

## 2. Arabic (`ar`) vs. English (`en`) "How KNZiN Works" Step Illustrations (`US2` / `FR-002`)
- [X] **CHK-006**: All 4 Arabic images (`step-1-course-ar.jpg`, `step-2-tickets-ar.jpg`, `step-3-draws-ar.jpg`, `step-4-partner-ar.jpg`) exist in `frontend/public/images/how-it-works/`.
- [X] **CHK-007**: In `HowItWorksModal.tsx`, when `locale === 'ar'` (`isAr === true`), Steps 1–4 resolve to `/images/how-it-works/step-1-course-ar.jpg` .. `step-4-partner-ar.jpg`.
- [X] **CHK-008**: In `HowItWorksModal.tsx`, when `locale === 'en'` (`isAr === false`), Steps 1–4 resolve to `/images/how-it-works/step-1-course.jpg` .. `step-4-partner.jpg`.
- [X] **CHK-009**: Step 2 Arabic card (`step-2-tickets-ar.jpg`) displays full, unclipped Arabic text on both the front `$10` card and back `$2` card.

## 3. Permanently Centered & Undismissable "How KNZiN Works?" Bottom Bar (`US3` / `FR-003`)
- [X] **CHK-010**: `HowItWorksBottomBar.tsx` centers `data-testid="how-it-works-bar-trigger"` horizontally using `justify-center`.
- [X] **CHK-011**: `HowItWorksBottomBar.tsx` contains zero dismiss `<X />` button, zero `isDismissed` state, and zero `sessionStorage` (`knzin_how_it_works_bar_dismissed_v1`) persistence.
- [X] **CHK-012**: `data-testid="how-it-works-bottom-bar"` remains permanently mounted (`always there`) across page reloads and modal open/close cycles.
- [X] **CHK-013**: Mobile bottom clearance (`bottom-16 lg:bottom-0 z-40`) keeps the bar positioned cleanly above the mobile bottom navigation bar on `< 1024px` and at the viewport bottom on `lg+`.

## 4. High-Contrast In-Image Countdown Timer (`US4` / `FR-004`)
- [X] **CHK-014**: `CountdownClock.tsx` supports `variant?: 'default' | 'overlay'` and renders `bg-slate-950/95` digit wells with `text-white font-black` (`Days`, `Hours`, `Minutes`) and `text-amber-300 border-amber-400/70 font-black` (`Seconds`) when `variant="overlay"`.
- [X] **CHK-015**: Unit labels (`يوم / ساعة / دقيقة / ثانية` | `Days / Hours / Minutes / Seconds`) and colons (`:`) in `CountdownClock.tsx` (`variant="overlay"`) render in `text-white font-extrabold` with dark drop shadows (`drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]`) instead of `text-content-muted`.
- [X] **CHK-016**: `HeroGrandPrizeCountdown.tsx` passes `variant="overlay"` to `<CountdownClock />` inside `data-testid="hero-in-image-timer"` wrapped in a dark glassmorphic backing plate (`bg-slate-950/80 backdrop-blur-md border-white/20`) over a deepened `from-black/95 via-black/75 to-black/55` gradient scrim.
- [X] **CHK-017**: Timer contrast remains identical and `AAA`-legible when toggling between Dark Mode and Light Mode.

## 5. Backend CMS Defaults, Database Sync & Weekly Draw Tier Parity (`US5` / `FR-005` / `FR-006`)
- [X] **CHK-018**: `LandingCmsService.php` sets `hero.hero_image_url` to `'/images/hero/hero-direction-1-architectural-stage.jpg'`.
- [X] **CHK-019**: `LandingCmsService.php` defines all 4 steps in `site_shell.how_it_works_steps` (including Step 4 for the `40%` partner program).
- [X] **CHK-020**: `StoreDrawRequest.php` and `UpdateDrawRequest.php` validate `tier` with `'in:hourly,daily,weekly,monthly'`.
- [X] **CHK-021**: `DrawForm.tsx` (`data-testid="select-draw-tier"`) includes `<option value="weekly">`.
- [X] **CHK-022**: Frontend (`npx tsc --noEmit` & `npx tsx --test`) and Backend (`php artisan test`) suites pass `100%`.

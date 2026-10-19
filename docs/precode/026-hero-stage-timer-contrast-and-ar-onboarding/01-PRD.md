# 01 — Product Requirements Document (PRD): Volumetric 3D Hero Stage, Arabic "How KNZiN Works" Visuals, Centered Undismissable Bottom Bar, High-Contrast In-Image Timer & Backend/DB Sync (`026-hero-stage-timer-contrast-and-ar-onboarding`)

## 1. Executive Summary & Core Value Proposition

KNZiN (`كَنزين`) is delivering five cohesive storefront, onboarding, and full-stack synchronization upgrades across its bilingual (`AR` / `EN`) applied vocational learning and promotional cash-draw platform:

1. **Volumetric 3D Architectural Hero Stage & Non-Repetitive Vision Copy (`CatalogClientView.tsx`)**:
   - Elevate the flat, empty-canvas Hero section (`data-testid="hero-section"`) into a full-viewport (`min-h-[100vh] min-h-[100dvh]`) architectural keynote stage backed by `/images/hero/hero-direction-1-architectural-stage.jpg` (resolved dynamically from `heroCms?.hero_image_url` with local asset fallback).
   - Remove the duplicate second sentence (`$2.00` per part / `$10.00` bundle / `12` tickets) from `defaultHookSubheading` so the Hero section never repeats pricing, ticket counts, or widgets that already exist in Section 2 (`HeroGrandPrizeCountdown` + `LatestThreeWinnersRow`), Section 3 (`Courses Catalog`), or the `"How KNZiN Works"` modal.
2. **Arabic-Localized `"How KNZiN Works"` Visual Onboarding Stepper (`HowItWorksModal.tsx`)**:
   - Serve the 4 bespoke, reference-matched Arabic illustrations (`step-1-course-ar.jpg`, `step-2-tickets-ar.jpg`, `step-3-draws-ar.jpg`, `step-4-partner-ar.jpg`) to Arabic (`locale === 'ar'`) visitors while preserving the 4 English illustrations (`step-1-course.jpg` .. `step-4-partner.jpg`) for English (`locale === 'en'`) visitors.
3. **Permanently Centered & Undismissable `"How KNZiN Works?"` Bottom Trigger Bar (`HowItWorksBottomBar.tsx`)**:
   - Center the `"كيف يعمل كَنزين؟ / How KNZiN Works?"` trigger button horizontally (`justify-center`) inside the persistent bottom bar across all viewports (`375px` mobile through `1440px+` widescreen).
   - Make the bar permanently mounted (`always there`) and undismissable by removing the close `<X />` button, `isDismissed` state, `useAnimatedPresence` exit hiding, and `sessionStorage` dismissal persistence.
4. **High-Contrast In-Image Draw Countdown Timer (`Day / Hour / Minute / Second`) (`CountdownClock.tsx` & `HeroGrandPrizeCountdown.tsx`)**:
   - Eliminate low-contrast legibility issues where the banknote prize photography behind `data-testid="hero-in-image-timer"` overpowers the countdown timer digits (`DD:HH:MM:SS`), colons (`:`), and unit labels (`يوم / ساعة / دقيقة / ثانية` | `Days / Hours / Minutes / Seconds`) in both Dark and Light site themes.
   - Introduce `variant="overlay"` in `CountdownClock.tsx` paired with a deepened image gradient scrim and a dark glassmorphic timer backing plate in `HeroGrandPrizeCountdown.tsx`.
5. **Backend CMS Defaults & Admin Weekly Draw Tier Parity (`LandingCmsService.php`, `StoreDrawRequest.php`, `UpdateDrawRequest.php`, `DrawForm.tsx`)**:
   - Synchronize `LandingCmsService.php` canonical defaults (`hero.hero_image_url` and 4-step `site_shell.how_it_works_steps`) with the MySQL `platform_settings` table.
   - Add `'weekly'` to the allowed `tier` validation rules in `StoreDrawRequest.php` and `UpdateDrawRequest.php`, and add the `<option value="weekly">` selector to `DrawForm.tsx` so Admin Draw creation matches the database schema (`2026_10_15_000001_add_universal_catalog_and_media_columns.php`) and public 3-tier draw showcase.

---

## 2. Target Personas & User Journeys

- **US-01 (First-Time Storefront Visitor — Volumetric Hero Stage & Focused Vision)**: As a first-time visitor landing on `/ar` or `/en`, I want to experience an atmospheric 3D architectural Hero stage that communicates KNZiN's core mission (*"Skill & Capital Together"*) with high-contrast typography and a single clear CTA, so that I immediately grasp the platform's vision without seeing duplicate pricing or draw cards that belong in lower sections.
- **US-02 (Arabic Learner — Native Arabic Onboarding Artwork)**: As an Arabic-speaking learner opening `"كيف يعمل كَنزين؟"`, I want all 4 step illustrations inside the onboarding modal to display native Arabic typography and UI labels matching the exact visual style of the English cards, so that I can understand the 4-step journey in my own language.
- **US-03 (Storefront Explorer — Permanently Centered & Undismissable Bottom Trigger)**: As a user browsing courses or draws on any viewport, I want the `"كيف يعمل كَنزين؟ / How KNZiN Works?"` trigger bar to remain permanently centered at the bottom of the screen and never disappear via accidental dismissal, so that I can open the 4-step guide at any point during my session.
- **US-04 (Draw Participant — High-Contrast In-Image Countdown Telemetry)**: As a visitor inspecting the active promotional draw card in Dark or Light mode, I want the countdown timer digits (`DD:HH:MM:SS`), colons (`:`), and unit labels (`Day / Hour / Minute / Second` | `يوم / ساعة / دقيقة / ثانية`) inside the prize image card to have crisp, high-contrast separation from the background banknote photo, so that I can read the exact remaining time at a glance.
- **US-05 (Platform Administrator — Full-Stack CMS & Weekly Draw Management)**: As a platform administrator with `manage_platform_settings`, I want the Backend CMS (`landing.hero` and `landing.site_shell`) to store the canonical Hero stage image URL and all 4 onboarding steps, and I want to create or update `weekly` tier draws from the Admin Draw form without hitting a `422` validation rejection.

---

## 3. Functional Requirements (`FR-001` – `FR-006`)

- **FR-001 (P0 — Volumetric 3D Hero Stage & Non-Repetitive Vision Copy)**:
  - `CatalogClientView.tsx` MUST render `<section data-testid="hero-section" data-tour="public-hero">` with `min-h-[100vh] min-h-[100dvh]`, an explicit dark obsidian base surface (`bg-[#0a0d14]`) so white and gold typography maintains `AAA` contrast in both Dark and Light site themes (including prior to image load), `<img src={heroImageUrl} data-testid="hero-stage-backdrop" />` (resolving `heroCms?.hero_image_url?.trim() || '/images/hero/hero-direction-1-architectural-stage.jpg'`), and a calibrated vertical/radial vignette scrim (`bg-gradient-to-b from-slate-950/60 via-slate-950/45 to-slate-950/90`).
  - `defaultHookSubheading` in `CatalogClientView.tsx` MUST use only the canonical Vision quote (`"نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك، نحن نعلمك مهارات العمل الحر، ونمنحك فرصة لربح تمويل مشروعك في نفس الوقت."` / `"We believe youth need both skill and capital together. Therefore, we teach you freelance skills, while giving you the chance to win funding for your project at the same time."`), removing the duplicate second sentence mentioning `$2.00`, `$10.00`, `$12.00`, and `12` tickets.
- **FR-002 (P0 — Locale-Switched Arabic & English `"How KNZiN Works"` Illustrations)**:
  - `HowItWorksModal.tsx` MUST wire `steps[0..3].image` using explicit ternary string literals based on `isAr` (`locale === 'ar'`):
    - Step 1: `isAr ? '/images/how-it-works/step-1-course-ar.jpg' : '/images/how-it-works/step-1-course.jpg'`
    - Step 2: `isAr ? '/images/how-it-works/step-2-tickets-ar.jpg' : '/images/how-it-works/step-2-tickets.jpg'`
    - Step 3: `isAr ? '/images/how-it-works/step-3-draws-ar.jpg' : '/images/how-it-works/step-3-draws.jpg'`
    - Step 4: `isAr ? '/images/how-it-works/step-4-partner-ar.jpg' : '/images/how-it-works/step-4-partner.jpg'`
- **FR-003 (P0 — Permanently Centered & Undismissable `"How KNZiN Works?"` Bottom Bar)**:
  - `HowItWorksBottomBar.tsx` MUST remove `STORAGE_KEY`, `isDismissed` state, `sessionStorage` read/write effects, `handleDismiss`, `useAnimatedPresence`, and the close `<X />` button (`aria-label="Dismiss bar"`).
  - The bar (`data-testid="how-it-works-bottom-bar"`) MUST remain permanently mounted (`always there`) and center `data-testid="how-it-works-bar-trigger"` horizontally using `flex items-center justify-center`.
- **FR-004 (P0 — High-Contrast In-Image Countdown Timer Overlay)**:
  - `CountdownClock.tsx` MUST accept `variant?: 'default' | 'overlay'` (defaulting to `'default'`).
  - When `variant="overlay"` is active:
    - Days, Hours, and Minutes digit slots MUST render with `bg-slate-950/95 border border-white/25 text-white font-black shadow-md`.
    - Seconds digit slot MUST render with `bg-slate-950/95 border border-amber-400/70 text-amber-300 font-black shadow-md`.
    - Unit labels (`days`, `hours`, `minutes`, `seconds` — `يوم / ساعة / دقيقة / ثانية`) MUST render with `text-white font-extrabold text-[11px] tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]`.
    - Colon separators (`:`) MUST render with `text-white font-black drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]`.
  - `HeroGrandPrizeCountdown.tsx` MUST pass `variant="overlay"` to `<CountdownClock />`, deepen the prize image gradient overlay to `bg-gradient-to-t from-black/95 via-black/75 to-black/55`, and wrap the timer inside `data-testid="hero-in-image-timer"` with a dark glassmorphic backing plate (`rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/20 px-3.5 py-2 shadow-xl`).
- **FR-005 (P0 — Backend CMS Canonical Defaults & Database Synchronization)**:
  - `LandingCmsService.php` MUST set `hero.hero_image_url` to `'/images/hero/hero-direction-1-architectural-stage.jpg'` and update `site_shell.how_it_works_steps` to include all 4 canonical onboarding steps (adding Step 4 for the `40%` partner referral program).
- **FR-006 (P0 — Backend & Admin Weekly Draw Tier Validation Parity)**:
  - `StoreDrawRequest.php` and `UpdateDrawRequest.php` MUST validate `tier` using `'in:hourly,daily,weekly,monthly'`, and `DrawForm.tsx` MUST include `<option value="weekly">` inside `data-testid="select-draw-tier"`.

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### User Story 1 — Volumetric 3D Hero Stage & Non-Repetitive Vision Copy (Priority: P0)
- **Given** a visitor loading `/ar` or `/en` in either Dark Mode or Light Mode across Mobile (`375px`), Tablet (`768px`), or Desktop (`1440px`),
- **When** `<section data-testid="hero-section" data-tour="public-hero">` renders,
- **Then** the volumetric 3D architectural stage image (`/images/hero/hero-direction-1-architectural-stage.jpg` or the CMS-configured `hero_image_url`) renders behind a calibrated dark vignette scrim over a `#0a0d14` base surface, the headline and Vision subheading display with `AAA` contrast without repeating `$2.00 / $10.00 / 12 tickets` pricing mechanics, and the single `data-testid="hero-primary-cta"` button scrolls smoothly to `#catalog`.

### User Story 2 — Arabic `"How KNZiN Works"` Step Illustrations (Priority: P0)
- **Given** a visitor browsing the Arabic storefront (`/ar`),
- **When** the user clicks `data-testid="how-it-works-bar-trigger"` and steps through Steps 1 to 4 in `HowItWorksModal`,
- **Then** `data-testid="how-it-works-step-image-1"` through `4` render `/images/how-it-works/step-1-course-ar.jpg`, `/images/how-it-works/step-2-tickets-ar.jpg`, `/images/how-it-works/step-3-draws-ar.jpg`, and `/images/how-it-works/step-4-partner-ar.jpg` respectively, while `/en` continues to render `step-1-course.jpg` through `step-4-partner.jpg`.

### User Story 3 — Permanently Centered & Undismissable `"How KNZiN Works?"` Bottom Bar (Priority: P0)
- **Given** a visitor on any public storefront page (`/ar` or `/en`),
- **When** `data-testid="how-it-works-bottom-bar"` renders at the bottom of the viewport,
- **Then** the trigger button (`data-testid="how-it-works-bar-trigger"`) is horizontally centered (`justify-center`), no close/dismiss `X` button exists inside the bar, and the bar remains permanently present across page reloads and modal open/close cycles.

### User Story 4 — High-Contrast In-Image Countdown Timer (`Day / Hour / Minute / Second`) (Priority: P0)
- **Given** a visitor viewing `HeroGrandPrizeCountdown` (`data-testid="hero-grand-prize-card"`) in either Dark Mode or Light Mode,
- **When** the active draw countdown clock renders inside `data-testid="hero-in-image-timer"` over the prize banknote image,
- **Then** the timer is housed inside a dark glassmorphic backing plate (`bg-slate-950/80 backdrop-blur-md border-white/20`), the `DD`, `HH`, `MM`, and `SS` digit wells use deep obsidian backgrounds (`bg-slate-950/95`) with pure white/amber-gold `font-black` numerals, and the `Day / Hour / Minute / Second` (`يوم / ساعة / دقيقة / ثانية`) unit labels and `:` colons render in `text-white font-extrabold` with dark drop shadows.

### User Story 5 — Backend CMS Sync & Weekly Draw Tier Parity (Priority: P0)
- **Given** an authenticated administrator with `manage_platform_settings` capability,
- **When** querying `/api/v1/content/landing`, `/api/v1/content/site-wide`, or submitting a `POST /api/v1/admin/draws` / `PATCH /api/v1/admin/draws/{id}` request with `tier = "weekly"`,
- **Then** `landing.hero.hero_image_url` returns `'/images/hero/hero-direction-1-architectural-stage.jpg'`, `landing.site_shell.how_it_works_steps` returns all 4 canonical steps, and the `weekly` draw request succeeds with HTTP `200`/`201`.

---

## 5. Explicitly Out of Scope

- **No Repeated Widgets in Hero**: Adding floating stat cards, `$2 / $10` price pills, `+12 Tickets` badges, winner avatars, or secondary countdown clocks inside `data-testid="hero-section"` is strictly out of scope and prohibited.
- **No Financial or Entitlement Formula Changes**: Course part pricing (`$2.00` = `1` ticket), full bundle pricing (`$10.00` = `12` tickets), and partner referral commissions (`40%` = `$4.00` per bundle) remain 100% unchanged.
- **No New Database Migrations**: The `draws.tier` column already supports `weekly` via migration `2026_10_15_000001_add_universal_catalog_and_media_columns.php`, and `platform_settings` stores JSON payloads without schema changes.

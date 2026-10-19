# 06 — Implementation Plan (`026-hero-stage-timer-contrast-and-ar-onboarding`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Backend CMS Defaults & DB Sync"] --> P3["Phase 3: Volumetric Hero Stage & Vision Copy"]
    P2["Phase 2: Backend & Admin Weekly Draw Tier Parity"] --> P5["Phase 5: Full-Stack Verification & Invariant Tests"]
    P3 --> P5
    P4["Phase 4: High-Contrast Timer, Centered Bar & Arabic Modal Images"] --> P5
```

---

## 2. Phased Task Battery

### Phase 1: Backend CMS Defaults & Database Synchronization
- [X] **Task 1.1**: Update `backend/app/Services/LandingCmsService.php` (`getDefaults('hero')` and `getDefaults('site_shell')`) to set `'hero_image_url' => '/images/hero/hero-direction-1-architectural-stage.jpg'`, update `how_it_works_subtitle_ar/en`, and add Step 4 (`40% Partners — Instant Cash Commission`) to `site_shell.how_it_works_steps`.
- [X] **Task 1.2**: Synchronize official CMS defaults to the development database via `LandingCmsService::syncOfficialDefaultsToDatabase()` (verifying non-test database binding first).

### Phase 2: Backend & Admin Weekly Draw Tier Validation Parity
- [X] **Task 2.1**: Update `backend/app/Http/Requests/Admin/StoreDrawRequest.php` and `backend/app/Http/Requests/Admin/UpdateDrawRequest.php` so `'tier'` accepts `'in:hourly,daily,weekly,monthly'`.
- [X] **Task 2.2**: Update `frontend/src/components/admin/DrawForm.tsx` (`data-testid="select-draw-tier"`) to include `<option value="weekly">{isAr ? 'أسبوعي (Weekly)' : 'Weekly'}</option>`.

### Phase 3: Volumetric 3D Hero Stage & Non-Repetitive Vision Copy
- [X] **Task 3.1**: Update `frontend/src/components/catalog/CatalogClientView.tsx` to strip the duplicate `$2.00 / $10.00 / 12 tickets` sentence from `defaultHookSubheading` and render `<section data-testid="hero-section" data-tour="public-hero">` with `bg-[#0a0d14]`, `<img src={heroImageUrl} data-testid="hero-stage-backdrop" />` (defaulting to `/images/hero/hero-direction-1-architectural-stage.jpg`), a calibrated dark radial/vertical scrim, and high-contrast white/gold typography.

### Phase 4: High-Contrast In-Image Timer, Centered Undismissable Bottom Bar & Arabic Modal Illustrations
- [X] **Task 4.1**: Update `frontend/src/components/layout/HowItWorksModal.tsx` (`steps` 1–4) to select `/images/how-it-works/step-1-course-ar.jpg` .. `step-4-partner-ar.jpg` when `isAr` is `true` and `step-1-course.jpg` .. `step-4-partner.jpg` when `isAr` is `false`.
- [X] **Task 4.2**: Update `frontend/src/components/layout/HowItWorksBottomBar.tsx` to remove `STORAGE_KEY`, `isDismissed`, `sessionStorage` logic, `handleDismiss`, `useAnimatedPresence`, and the close `<X />` button, and center `data-testid="how-it-works-bar-trigger"` horizontally (`justify-center`).
- [X] **Task 4.3**: Update `frontend/src/components/draws/CountdownClock.tsx` (`variant?: 'default' | 'overlay'`) and `frontend/src/components/draws/HeroGrandPrizeCountdown.tsx` (`data-testid="hero-in-image-timer"`) to render high-contrast obsidian digit wells (`bg-slate-950/95 border-white/25 text-white font-black` and `border-amber-400/70 text-amber-300`), bold white unit labels (`text-white font-extrabold drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]`), and a dark glassmorphic timer backing plate (`bg-slate-950/80 backdrop-blur-md border-white/20`) over a deepened `from-black/95 via-black/75 to-black/55` image scrim.

### Phase 5: Quality Verification, Invariant Tests & Pre-Flight Clearance
- [X] **Task 5.1**: Update `frontend/src/tests/HowItWorksInvariants.test.ts` and `frontend/src/tests/PolymarketInteractiveDrawsInvariants.test.ts` to assert Arabic/English onboarding image existence and locale wiring, centered undismissable bottom bar invariants, Hero stage backdrop and non-repetitive copy invariants, and high-contrast `variant="overlay"` timer invariants.
- [X] **Task 5.2**: Update `backend/tests/Feature/Admin/AdminLandingCmsTest.php` and `backend/tests/Feature/Admin/SiteWideCmsTest.php` to verify `hero.hero_image_url`, 4-step `site_shell.how_it_works_steps`, and `weekly` draw tier creation, then run both frontend (`npx tsc --noEmit` + `npx tsx --test`) and backend (`php artisan test`) test suites.

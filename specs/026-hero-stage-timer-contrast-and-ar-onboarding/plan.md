# Implementation Plan: Volumetric 3D Hero Stage, Arabic "How KNZiN Works" Visuals, Centered Undismissable Bottom Bar, High-Contrast In-Image Timer & Full-Stack Sync

**Branch**: `026-hero-stage-timer-contrast-and-ar-onboarding` | **Date**: 2026-10-19 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/026-hero-stage-timer-contrast-and-ar-onboarding/spec.md)
**Input**: Feature specification from `/specs/026-hero-stage-timer-contrast-and-ar-onboarding/spec.md` and 6 Pre-Coding Pillar documents in `/docs/precode/026-hero-stage-timer-contrast-and-ar-onboarding/`

## Summary

1. **Volumetric 3D Hero Stage & Non-Repetitive Copy (`CatalogClientView.tsx`)**: Render `/images/hero/hero-direction-1-architectural-stage.jpg` (resolved from `heroCms?.hero_image_url` with fallback) inside `<section data-testid="hero-section" data-tour="public-hero">` over an explicit `#0a0d14` dark obsidian base and calibrated `from-slate-950/60 via-slate-950/45 to-slate-950/90` vignette scrim, while stripping the duplicate `$2.00 / $10.00 / 12 tickets` sentence from `defaultHookSubheading`.
2. **Arabic `"How KNZiN Works"` Illustrations (`HowItWorksModal.tsx`)**: Wire `steps[0..3].image` to load `/images/how-it-works/step-1-course-ar.jpg` .. `step-4-partner-ar.jpg` when `isAr` is `true` and `step-1-course.jpg` .. `step-4-partner.jpg` when `isAr` is `false`.
3. **Permanently Centered & Undismissable Bottom Bar (`HowItWorksBottomBar.tsx`)**: Remove `STORAGE_KEY`, `isDismissed`, `sessionStorage` effects, `handleDismiss`, `useAnimatedPresence`, and the close `<X />` button, and center `data-testid="how-it-works-bar-trigger"` with `justify-center`.
4. **High-Contrast In-Image Draw Timer (`CountdownClock.tsx` & `HeroGrandPrizeCountdown.tsx`)**: Add `variant?: 'default' | 'overlay'` to `CountdownClock.tsx` (`bg-slate-950/95` wells, `text-white` / `text-amber-300` `font-black` digits, `text-white font-extrabold drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]` unit labels and colons) and wrap the timer in `HeroGrandPrizeCountdown.tsx` inside a `bg-slate-950/80 backdrop-blur-md border-white/20` backing plate over a `from-black/95 via-black/75 to-black/55` scrim.
5. **Backend CMS Defaults & Weekly Draw Tier Parity (`LandingCmsService.php`, `StoreDrawRequest.php`, `UpdateDrawRequest.php`, `DrawForm.tsx`)**: Set canonical `hero.hero_image_url` and 4-step `site_shell.how_it_works_steps` in `LandingCmsService.php`, sync to `platform_settings`, and add `'weekly'` tier support to backend request validators and the Admin Draw form.

## Technical Context

**Language/Version**: TypeScript 5.x, React 19, Next.js 16.3.6 (App Router), PHP 8.3/8.4, Laravel 11
**Primary Dependencies**: `next-intl`, `lucide-react`, `@radix-ui/react-dialog`, `tailwindcss` (`^4`)
**Storage**: Existing `platform_settings` and `draws` tables (`0` new migrations)
**Testing**: Node native TypeScript test runner (`npx tsx --test`) + PHPUnit/Pest (`php artisan test`)
**Scale/Scope**: `0 CREATE + 13 MODIFY + 0 DELETE = 13 TOTAL` source/test files (plus `5` pre-generated image assets in `frontend/public/images/`)

## Project Structure

### Static Image Assets Ready in `frontend/public/images/` (`5` files)

```text
frontend/public/images/
├── hero/
│   └── hero-direction-1-architectural-stage.jpg                               [READY]
└── how-it-works/
    ├── step-1-course-ar.jpg                                                   [READY]
    ├── step-2-tickets-ar.jpg                                                  [READY]
    ├── step-3-draws-ar.jpg                                                    [READY]
    └── step-4-partner-ar.jpg                                                  [READY]
```

### Source & Test Code (`0 CREATE + 13 MODIFY + 0 DELETE = 13 TOTAL`)

```text
backend/
├── app/
│   ├── Http/
│   │   └── Requests/
│   │       └── Admin/
│   │           ├── StoreDrawRequest.php                                       [MODIFY]
│   │           └── UpdateDrawRequest.php                                      [MODIFY]
│   └── Services/
│       └── LandingCmsService.php                                              [MODIFY]
└── tests/
    └── Feature/
        └── Admin/
            ├── AdminLandingCmsTest.php                                        [MODIFY]
            └── SiteWideCmsTest.php                                            [MODIFY]

frontend/
└── src/
    ├── components/
    │   ├── admin/
    │   │   └── DrawForm.tsx                                                   [MODIFY]
    │   ├── catalog/
    │   │   └── CatalogClientView.tsx                                          [MODIFY]
    │   ├── draws/
    │   │   ├── CountdownClock.tsx                                             [MODIFY]
    │   │   └── HeroGrandPrizeCountdown.tsx                                    [MODIFY]
    │   └── layout/
    │       ├── HowItWorksBottomBar.tsx                                        [MODIFY]
    │       └── HowItWorksModal.tsx                                            [MODIFY]
    └── tests/
        ├── HowItWorksInvariants.test.ts                                       [MODIFY]
        └── PolymarketInteractiveDrawsInvariants.test.ts                       [MODIFY]
```

## Preserved Test & DOM Invariants

- **`CatalogClientView.tsx`**: Preserves `data-testid="hero-section"`, `data-tour="public-hero"`, `min-h-[100vh] min-h-[100dvh]`, `data-testid="hero-primary-cta"`, and the strict section order (`1. Hero` → `2. Draws & Winners Showcase` → `3. Courses` → `4. FAQ`).
- **`HowItWorksBottomBar.tsx` & `HowItWorksModal.tsx`**: Preserves `data-testid="how-it-works-bottom-bar"`, `data-testid="how-it-works-bar-trigger"`, `hideCloseButton` on `ResponsiveModalContent`, `data-testid="how-it-works-close-button"`, `data-testid="how-it-works-prev-cta"` (`w-[13%]`), and `data-testid="how-it-works-primary-cta"` (`w-[87%]`).
- **`HeroGrandPrizeCountdown.tsx`**: Preserves `data-testid="hero-grand-prize-card"`, `data-testid="hero-draw-image-timer-overlay"`, `data-testid="hero-in-image-timer"`, `data-testid="hero-draw-controls"`, and `data-testid="hero-active-draw-heading"`.

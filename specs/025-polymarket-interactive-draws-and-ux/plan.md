# Implementation Plan: Polymarket-Inspired Interactive Draw Carousel, Last 3 Winners Row, Search Dropdown & Onboarding Refinement

**Branch**: `025-polymarket-interactive-draws-and-ux` | **Date**: 2026-10-18 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/025-polymarket-interactive-draws-and-ux/spec.md)
**Input**: Feature specification from `/specs/025-polymarket-interactive-draws-and-ux/spec.md` and 6 Pre-Coding Pillar documents in `/docs/precode/025-polymarket-interactive-draws-and-ux/`

## Summary

1. **Polymarket Split Showcase (`LatestThreeWinnersRow.tsx`, `HeroGrandPrizeCountdown.tsx`, & `CatalogClientView.tsx`)**: On Desktop (`lg+`), render the Interactive Draw Card on the left (`lg:order-1 lg:col-span-8`) and the Last 3 Winners stacked on the right (`lg:order-2 lg:col-span-4`); when resizing (`< lg`), render the Last 3 Winners first (`order-1`) and then the Interactive Draw Card (`order-2`). Each winner card shows the winner's profile image (`avatar_url`), their chosen profile first name beside it, and the prize won below it.
2. **Interactive 3-Card Hero Draw Carousel (`HeroGrandPrizeCountdown.tsx`)**: Upgrade the hero draw card into a Polymarket-style 3-card interactive switcher (`Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`) with 3 bottom progress indicator dots on the start side, 2 directional draw-name buttons on the end side (left in AR RTL / right in EN LTR), and the active draw's name in the `"All markets"` heading slot below.
3. **Search Results Dropdown +15% on Desktop & Tablet (`SearchCommandDialog.tsx`)**: Increase dropdown width and max-height by +15% on Desktop and Tablet (`sm:` / `lg:` / `xl:`) while keeping Mobile (`< 640px`) unchanged.
4. **`"How KNZiN Works"` Cleanup & `13% / 87%` Stepper Buttons (`HowItWorksBottomBar.tsx`, `HowItWorksModal.tsx`, `dialog.tsx`, `responsive-modal.tsx`)**: Remove the old 4-step inline text strip and duplicate modal close `X`, and split the stepper action row into a `13%`-width `Previous` button and an `87%`-width `Next` button.

## Technical Context

**Language/Version**: TypeScript 5.x, React 19, Next.js 16.3.6 (App Router), PHP 8.3/8.4, Laravel 11
**Primary Dependencies**: `next-intl`, `lucide-react`, `@radix-ui/react-dialog`, `tailwindcss` (`^4`)
**Storage**: Existing `draws`, `prizes`, `draw_winners`, `tickets`, `users` tables (`0` new migrations)
**Testing**: Node native TypeScript test runner (`npx tsx --test`) + PHPUnit/Pest
**Scale/Scope**: `2 CREATE + 12 MODIFY + 0 DELETE = 14 TOTAL` code files

## Project Structure

### Source Code (`2 CREATE + 12 MODIFY + 0 DELETE = 14 TOTAL`)

```text
backend/
└── app/
    └── Http/
        ├── Controllers/
        │   └── DrawController.php                                             [MODIFY]
        └── Resources/
            └── DrawWinnerResource.php                                         [MODIFY]

frontend/
├── messages/
│   ├── ar.json                                                                [MODIFY]
│   └── en.json                                                                [MODIFY]
└── src/
    ├── components/
    │   ├── catalog/
    │   │   └── CatalogClientView.tsx                                          [MODIFY]
    │   ├── draws/
    │   │   ├── HeroGrandPrizeCountdown.tsx                                    [MODIFY]
    │   │   └── LatestThreeWinnersRow.tsx                                      [CREATE]
    │   ├── layout/
    │   │   ├── HowItWorksBottomBar.tsx                                        [MODIFY]
    │   │   └── HowItWorksModal.tsx                                            [MODIFY]
    │   ├── search/
    │   │   └── SearchCommandDialog.tsx                                        [MODIFY]
    │   └── ui/
    │       ├── dialog.tsx                                                     [MODIFY]
    │       └── responsive-modal.tsx                                           [MODIFY]
    ├── data/
    │   └── mock-draws.ts                                                      [MODIFY]
    ├── types/
    │   └── draws.ts                                                           [MODIFY]
    └── tests/
        ├── HowItWorksInvariants.test.ts                                       [MODIFY]
        └── PolymarketInteractiveDrawsInvariants.test.ts                       [CREATE]
```

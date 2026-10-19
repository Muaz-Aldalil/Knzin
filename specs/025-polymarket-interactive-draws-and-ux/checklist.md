# Specification & Engineering Quality Checklist: `025-polymarket-interactive-draws-and-ux`

**Purpose**: Validate Last 3 Winners Row placement/anatomy, Interactive 3-Card Hero Draw Carousel (`Drow cards.mp4`), +15% Desktop/Tablet Search Dropdown sizing, and `"How KNZiN Works"` cleanup + `13% / 87%` button split.
**Created**: 2026-10-18 | **Updated**: 2026-10-18
**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/025-polymarket-interactive-draws-and-ux/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/025-polymarket-interactive-draws-and-ux/plan.md)

## Storefront Winners & Interactive Draw Carousel (`US1`, `US2`)

- [x] CHK001 Is `<LatestThreeWinnersRow />` rendered in `CatalogClientView.tsx` strictly after `data-testid="hero-section"` and before `<HeroGrandPrizeCountdown />`, showing 3 cards with each winner's profile image, first name beside the image, and prize won below the name? [Spec FR-001]
- [x] CHK002 Does `HeroGrandPrizeCountdown.tsx` switch interactively across the 3 draws (`Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`) with 3 progress dots on the start side, 2 directional draw-name buttons on the end side (left in AR / right in EN), and the active draw's name in the `"All markets"` heading slot below? [Spec FR-003]

## Search Dropdown & How KNZiN Works (`US3`, `US4`)

- [x] CHK003 Is `data-testid="search-anchored-dropdown-panel"` in `SearchCommandDialog.tsx` increased by +15% on Desktop and Tablet (`sm:` / `lg:` / `xl:`) while remaining unchanged on Mobile (`< 640px`)? [Spec FR-004]
- [x] CHK004 Is the old 4-step inline text strip removed from `HowItWorksBottomBar.tsx`, is the duplicate underlying close `X` suppressed in `HowItWorksModal.tsx`, and are the stepper buttons split into `13%` (`Previous`) and `87%` (`Next`)? [Spec FR-005, FR-006]

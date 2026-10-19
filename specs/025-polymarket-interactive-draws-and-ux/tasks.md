# Tasks: Polymarket-Inspired Interactive Draw Carousel, Last 3 Winners Row, Search Dropdown & Onboarding Refinement (`025-polymarket-interactive-draws-and-ux`)

**Input**: Design documents from `/specs/025-polymarket-interactive-draws-and-ux/` (`spec.md`, `plan.md`, `checklist.md`) and `/docs/precode/025-polymarket-interactive-draws-and-ux/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`)

---

## Phase 1: Foundational — Winner Profile First Name & Avatar Contract

- [X] T001 [P] [US1] Update `backend/app/Http/Controllers/DrawController.php` and `backend/app/Http/Resources/DrawWinnerResource.php` to eager-load `winner.ticket.user` and expose `first_name` and `avatar_url` in the `winner` object
- [X] T002 [P] [US1] Update `frontend/src/types/draws.ts` and `frontend/src/data/mock-draws.ts` to add `first_name` and `avatar_url` to `ConcludedDrawWinner` and populate the top 3 concluded draw fixtures

---

## Phase 2: User Story 1 — Last 3 Winners Row Between Hero & Promotional Draw Section (Priority: P1)

- [X] T003 [US1] Create `frontend/src/components/draws/LatestThreeWinnersRow.tsx` rendering 3 cards (`draws.slice(0, 3)`) with each winner's profile image on the start side, their chosen profile first name beside it, and the prize they won below their name
- [X] T004 [US1] Update `frontend/src/components/catalog/CatalogClientView.tsx` to render `<LatestThreeWinnersRow />` directly after `<section data-testid="hero-section">` and before `<HeroGrandPrizeCountdown />`

---

## Phase 3: User Story 2 — Interactive 3-Card Hero Draw Carousel (`Drow cards.mp4`) (Priority: P1)

- [X] T005 [US2] Upgrade `frontend/src/components/draws/HeroGrandPrizeCountdown.tsx` into an interactive 3-card switcher (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`) with 3 bottom progress indicator dots on the start side, 2 directional draw-name buttons (`< [Prev Draw]` / `[Next Draw] >`) on the end side (left in AR RTL / right in EN LTR), and the active draw's name in the `"All markets"` heading slot below

---

## Phase 4: User Story 3 & 4 — Search Dropdown (+15% Desktop/Tablet) & `"How KNZiN Works"` Cleanup + `13% / 87%` Buttons (Priority: P1)

- [X] T006 [P] [US3] Update `frontend/src/components/search/SearchCommandDialog.tsx` to increase the anchored results dropdown width and max-height by +15% on Desktop and Tablet (`sm:` / `lg:` / `xl:`) while keeping Mobile (`< 640px`) unchanged
- [X] T007 [P] [US4] Update `frontend/src/components/layout/HowItWorksBottomBar.tsx`, `frontend/src/components/ui/dialog.tsx`, and `frontend/src/components/ui/responsive-modal.tsx` to remove the old 4-step inline text strip and hide the duplicate underlying modal close `X` button
- [X] T008 [US4] Update `frontend/src/components/layout/HowItWorksModal.tsx`, `frontend/messages/ar.json`, and `frontend/messages/en.json` to render a `13%`-width `Previous` button (`w-[13%]`) beside an `87%`-width `Next` / `Get Started` button (`w-[87%]`)

---

## Phase 5: Verification & Invariant Tests

- [X] T009 [P] Update `frontend/src/tests/HowItWorksInvariants.test.ts` and create `frontend/src/tests/PolymarketInteractiveDrawsInvariants.test.ts` verifying all 4 user stories
- [X] T010 Run `npx tsc --noEmit` and `npx tsx --test` in `frontend/` to verify `0` TypeScript errors and `100%` passing invariant tests

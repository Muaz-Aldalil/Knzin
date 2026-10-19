# 06 — Implementation Plan (`025-polymarket-interactive-draws-and-ux`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Backend & Types (DrawWinner First Name + Avatar)"] --> P2["Phase 2: Last 3 Winners Row (LatestThreeWinnersRow + CatalogClientView)"]
    P2 --> P3["Phase 3: Interactive 3-Card Hero Draw Carousel (HeroGrandPrizeCountdown)"]
    P3 --> P4["Phase 4: Search Dropdown (+15% Desktop/Tablet) & How It Works (Cleanup + 13%/87% Buttons)"]
    P4 --> P5["Phase 5: Automated Invariant Tests & TypeScript Verification"]
```

---

## 2. Phased Task Battery

### Phase 1: Foundations — Winner Profile Data Contract (`Backend` + `Frontend Types/Mocks`)
- [X] **T001**: Update `backend/app/Http/Controllers/DrawController.php` and `backend/app/Http/Resources/DrawWinnerResource.php` to eager-load `winner.ticket.user` and include `first_name` and `avatar_url` in the `winner` payload.
- [X] **T002**: Update `frontend/src/types/draws.ts` and `frontend/src/data/mock-draws.ts` so `ConcludedDrawWinner` includes optional `first_name` and `avatar_url` fields with realistic profile avatars and first names on the top 3 concluded draws.

### Phase 2: Core Domain — Polymarket Split Layout (Draw Card Left + Winners Right on Desktop; Winners First then Draw Card on Resize)
- [X] **T003**: Create `frontend/src/components/draws/LatestThreeWinnersRow.tsx` rendering 3 cards (`draws.slice(0, 3)`) where each card displays the winner's profile image on the start side, their chosen profile first name beside the image, and the prize they won directly below their name, stacked vertically on Desktop (`lg:grid-cols-1`) with an `"Explore all"` bottom pill button, and `grid-cols-1 sm:grid-cols-3` when resized (`< lg`).
- [X] **T004**: Update `frontend/src/components/catalog/CatalogClientView.tsx` to wrap `<LatestThreeWinnersRow />` and `<HeroGrandPrizeCountdown />` inside `data-testid="draws-and-winners-showcase"` (`dir="ltr" className="my-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"`) so on Desktop (`lg+`) the Draw Card is on the left (`lg:order-1 lg:col-span-8`) and Winners are on the right (`lg:order-2 lg:col-span-4`), and when resizing (`< lg`) the Winners are first (`order-1`) followed by the Draw Card (`order-2`).

### Phase 3: Interactive 3-Card Hero Draw Carousel (`HeroGrandPrizeCountdown.tsx`)
- [X] **T005**: Upgrade `frontend/src/components/draws/HeroGrandPrizeCountdown.tsx` into an interactive 3-card switcher (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`) with:
  1. Progress indicator dots/pills (`[━━━━] • •`) on the bottom start side with 6s auto-advance (pausing on hover).
  2. Two directional draw-name buttons (`< [Prev Draw]` and `[Next Draw] >`) on the bottom end side (`ms-auto`, left in AR RTL / right in EN LTR).
  3. Dynamic active draw title (`data-testid="hero-active-draw-heading"`) in the `"All markets"` slot below the control bar.

### Phase 4: Search Dropdown (`+15%` Desktop/Tablet) & `"How KNZiN Works"` Cleanup + `13% / 87%` Buttons
- [X] **T006**: Update `frontend/src/components/search/SearchCommandDialog.tsx` to increase the anchored search results dropdown box size by **+15% on Desktop and Tablet (`sm:` / `lg:` / `xl:`)** while keeping **Mobile (`< 640px`)** unchanged.
- [X] **T007**: Update `frontend/src/components/layout/HowItWorksBottomBar.tsx`, `frontend/src/components/ui/dialog.tsx`, and `frontend/src/components/ui/responsive-modal.tsx` to remove the old 4-step inline text strip and suppress duplicate underlying modal close `X` buttons.
- [X] **T008**: Update `frontend/src/components/layout/HowItWorksModal.tsx`, `frontend/messages/ar.json`, and `frontend/messages/en.json` to split the bottom action row into a **`13%`-width `Previous` button** (`w-[13%]`) and an **`87%`-width `Next` / `Get Started` button** (`w-[87%]`).

### Phase 5: Quality Verification, Negative Testing & Pre-Flight Clearance
- [X] **T009**: Update `frontend/src/tests/HowItWorksInvariants.test.ts` and create `frontend/src/tests/PolymarketInteractiveDrawsInvariants.test.ts` verifying all 4 requirements (`LatestThreeWinnersRow`, 3-card interactive `HeroGrandPrizeCountdown`, `+15%` desktop/tablet search dropdown, and `HowItWorks` cleanup + `13% / 87%` button split).
- [X] **T010**: Run `npx tsc --noEmit` and `npx tsx --test` in `frontend/` and `php artisan test` in `backend/` to verify 0 errors.

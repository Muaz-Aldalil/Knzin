# Feature Specification: Polymarket-Inspired Interactive Draw Carousel, Last 3 Winners Row, Search Dropdown & Onboarding Refinement

**Feature Branch**: `025-polymarket-interactive-draws-and-ux`

**Created**: 2026-10-18 | **Updated**: 2026-10-18

**Status**: Ready for Implementation

**Input**: User requirements for Last 3 Winners Row (between Hero and Licensed Promotional Draw), Interactive 3-Card Hero Draw Carousel (`Drow cards.mp4`), Search Results Dropdown (+15% on Desktop & Tablet, unchanged on Mobile), and `"How KNZiN Works"` Old Section Removal + `13%` Previous / `87%` Next Button Split.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Polymarket Split Showcase: Draw Card on Left & Last 3 Winners on Right (`Desktop`), Winners First then Draw Card (`Resized`) (Priority: P1)

A visitor scrolling past the Hero section sees a Polymarket-style 2-column split showcase on Desktop (`lg+`) where the Interactive Draw Card is on the left side (`lg:order-1 lg:col-span-8`) and the Last 3 Winners are stacked on the right side (`lg:order-2 lg:col-span-4`). When resizing (`< lg`), the Last 3 Winners appear first (`order-1`) followed by the Interactive Draw Card (`order-2`). Each winner card shows the winner's chosen profile image beside their profile first name and, below the name, the prize they won.

**Why this priority**: Matches the Polymarket side-by-side desktop layout while prioritizing social proof on resized viewports.

**Independent Test**: Render `/ar` and `/en` and verify `data-testid="draws-and-winners-showcase"` renders `LatestThreeWinnersRow` (`order-1 lg:order-2 lg:col-span-4`) and `HeroGrandPrizeCountdown` (`order-2 lg:order-1 lg:col-span-8`).

**Acceptance Scenarios**:

1. **Given** a visitor loading `/ar` or `/en` on Desktop (`lg+`), **When** the showcase section renders, **Then** the Interactive Draw Card is on the left (`lg:order-1 lg:col-span-8`) and the 3 winner cards are stacked on the right (`lg:order-2 lg:col-span-4`).
2. **Given** a visitor resizing to Tablet/Mobile (`< lg`), **When** the showcase section stacks, **Then** the 3 winner cards appear first (`order-1`) and the Interactive Draw Card appears second (`order-2`).

---

### User Story 2 - Interactive 3-Card Hero Draw Carousel (`Drow cards.mp4`) (Priority: P1)

A visitor viewing the main Promotional Draw section can interactively switch between KNZiN's 3 active draws (**Daily Draw `$6,000`**, **Weekly Draw `$30,000`**, **Monthly Draw `$100,000`**) using the 2 bottom directional draw-name buttons (positioned on the right in English LTR and on the left in Arabic RTL) or the 3 progress dots, and sees the active draw's name in the `"All markets"` title slot below.

**Why this priority**: Matches the interactive Polymarket hero card experience shown in `Drow cards.mp4`.

**Independent Test**: Click `data-testid="hero-draw-prev-btn"` and `data-testid="hero-draw-next-btn"` in `HeroGrandPrizeCountdown.tsx` and verify the card cycles across Monthly (`$100,000`), Weekly (`$30,000`), and Daily (`$6,000`) while updating `data-testid="hero-active-draw-heading"` below.

**Acceptance Scenarios**:

1. **Given** a visitor on `/ar` or `/en`, **When** `HeroGrandPrizeCountdown.tsx` renders, **Then** 3 progress dots appear on the bottom start side, 2 draw-name buttons (`< [Prev Draw]` and `[Next Draw] >`) appear on the bottom end side (left in AR, right in EN), and the active draw's name appears in the `"All markets"` heading slot below.
2. **Given** a visitor clicking either bottom draw button, **When** the active card changes, **Then** the prize valuation, countdown timer, image, button labels, and dynamic draw heading update immediately.

---

### User Story 3 - Search Results Dropdown +15% on Desktop & Tablet (Priority: P1)

A user searching on a Desktop or Tablet screen sees a 15% larger search results dropdown box beneath the search input, while Mobile screens keep the existing compact dropdown size.

**Why this priority**: Improves readability and scanning of search results on larger viewports without crowding mobile screens.

**Independent Test**: Inspect `data-testid="search-anchored-dropdown-panel"` in `SearchCommandDialog.tsx` across Desktop, Tablet, and Mobile viewports.

**Acceptance Scenarios**:

1. **Given** a user typing a query on Desktop (`>= 1024px`) or Tablet (`>= 640px`), **When** the search results dropdown opens, **Then** its width and max-height are 15% larger (`sm:w-[437px] xl:w-[483px]`, `sm:max-h-[437px]` on desktop; `sm:max-h-[368px]` on tablet), while Mobile (`< 640px`) remains `w-full` and `max-h-[320px]`.

---

### User Story 4 - `"How KNZiN Works"` Old Section Removal & `13% / 87%` Stepper Buttons (Priority: P1)

A user viewing the page or opening `"How KNZiN Works"` sees only the new visual stepper (new images + new text) with the old inline 4-step text section and duplicate close `X` removed, and can navigate steps using a `13%`-width `Previous` button alongside an `87%`-width `Next` button.

**Why this priority**: Eliminates duplicate/overlapping old onboarding UI and gives users bidirectional step control with the exact requested `13% / 87%` split.

**Independent Test**: Open `HowItWorksModal.tsx` and verify the old 4-step inline text strip in `HowItWorksBottomBar.tsx` is removed, only a single close `X` is rendered, and `data-testid="how-it-works-prev-cta"` (`w-[13%]`) sits beside `data-testid="how-it-works-primary-cta"` (`w-[87%]`).

**Acceptance Scenarios**:

1. **Given** a user opening `"How KNZiN Works"`, **When** Steps 1–4 render, **Then** no old inline 4-step text strip or duplicate close `X` exists, the `Previous` button occupies `13%` width, and the `Next` button occupies `87%` width.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render `<LatestThreeWinnersRow />` in `CatalogClientView.tsx` directly after the Hero section and before `<HeroGrandPrizeCountdown />`, displaying 3 cards with each winner's profile image, chosen profile first name beside the image, and prize won below the name.
- **FR-002**: System MUST expose `first_name` and `avatar_url` on concluded draw winners (`DrawWinnerResource.php`, `types/draws.ts`, `mock-draws.ts`).
- **FR-003**: System MUST upgrade `HeroGrandPrizeCountdown.tsx` into an interactive 3-card switcher (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`) with 3 bottom progress dots on the start side, 2 directional draw-name buttons on the end side (left in AR, right in EN), and the active draw's name in the `"All markets"` heading slot below.
- **FR-004**: System MUST increase the search results dropdown box size (`SearchCommandDialog.tsx`) by **+15% on Desktop and Tablet (`sm:` / `lg:` / `xl:`)** while keeping **Mobile (`< 640px`)** unchanged.
- **FR-005**: System MUST remove the old 4-step inline text strip from `HowItWorksBottomBar.tsx` and suppress the duplicate underlying close `X` button in `ResponsiveModalContent` / `DialogContent`.
- **FR-006**: System MUST split the action row in `HowItWorksModal.tsx` into a **`13%`-width `Previous` button** (`w-[13%]`) and an **`87%`-width `Next` button** (`w-[87%]`).

## Success Criteria *(mandatory)*

- **SC-001**: 100% of homepage renders display `<LatestThreeWinnersRow />` (3 cards: profile photo + first name + prize won) between `hero-section` and `hero-grand-prize-card`.
- **SC-002**: 100% of clicks on the 2 bottom draw buttons or 3 progress dots in `HeroGrandPrizeCountdown.tsx` switch between the Daily (`$6,000`), Weekly (`$30,000`), and Monthly (`$100,000`) draws and update the active draw heading below.
- **SC-003**: Search results dropdown dimensions are +15% larger on Desktop and Tablet (`>= 640px`) and 0% changed on Mobile (`< 640px`).
- **SC-004**: 0 old inline 4-step text strips or duplicate close buttons remain on `"How KNZiN Works"`, and the stepper buttons enforce the `13%` (`Previous`) / `87%` (`Next`) width split.

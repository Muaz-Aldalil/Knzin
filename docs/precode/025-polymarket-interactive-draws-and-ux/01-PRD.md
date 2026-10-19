# 01 — Product Requirements Document (PRD): Polymarket-Inspired Interactive Draw Carousel, Last 3 Winners Row, Search Dropdown & Onboarding Refinement (`025-polymarket-interactive-draws-and-ux`)

## 1. Executive Summary & Core Value Proposition
KNZiN (`كَنزين`) is upgrading four high-visibility storefront interaction surfaces to match the tactile, high-clarity UX patterns demonstrated in Polymarket while preserving 100% of KNZiN's bilingual (`AR` / `EN`) vocational training and promotional draw domain rules:

1. **Requirement 1 — Polymarket-Style Split Showcase: Draw Card on Left & Last 3 Winners on Right (`Desktop`), Winners First then Draw Card (`Resized`) (`LatestThreeWinnersRow.tsx`, `HeroGrandPrizeCountdown.tsx`, & `CatalogClientView.tsx`)**:
   - Directly **after the Hero section** (`data-testid="hero-section"`), render a unified showcase grid (`data-testid="draws-and-winners-showcase"`):
     - **Desktop (`lg:` `>= 1024px`)**: A 12-column split layout (`dir="ltr"`) where the **Interactive Draw Card (`<HeroGrandPrizeCountdown />`) is on the LEFT side (`lg:order-1 lg:col-span-8`)** and the **Last 3 Draw Winners (`<LatestThreeWinnersRow />`) are stacked on the RIGHT side (`lg:order-2 lg:col-span-4`)**, matching the Polymarket layout screenshot (`media_1792347098361_25894bde.png`).
     - **When Resizing (`< 1024px` — Tablet & Mobile)**: The **Last 3 Winners render FIRST (`order-1`)**, followed by the **Interactive Draw Card (`order-2`)** directly below them.
   - Each of the 3 winner cards displays:
     - **Profile Image**: The winner's chosen profile avatar (`avatar_url` resolved from their profile, with a clean avatar fallback) on the logical start side.
     - **Beside the Image (Top)**: The winner's **first name** from their chosen profile.
     - **Below the Name**: The **draw prize** the user won (e.g., `$100,000 Cash`, `$30,000 Cash`, `$6,000 Cash`).
2. **Requirement 2 — Interactive 3-Card Hero Draw Carousel (`HeroGrandPrizeCountdown.tsx`)**:
   - Transform the static single-draw hero card into an interactive **3-card switcher** modeled on the Polymarket hero card (`Drow cards.mp4`), cycling through KNZiN's three active draws: **Daily Draw (`$6,000`)**, **Weekly Draw (`$30,000`)**, and **Monthly Draw (`$100,000`)**.
   - Directly below the big card container, render a control bar containing:
     - **Logical Start**: 3 progress indicator pills/dots (`[━━━━] • •`) with auto-advance progress fill (pauses on hover) and direct click selection.
     - **Logical End (Right in EN LTR / Left in AR RTL)**: Two rounded pill buttons with directional chevrons displaying the **Previous draw's name** and the **Next draw's name** (e.g., `< السحب اليومي` | `السحب الأسبوعي >` in AR; `< Daily Draw` | `Weekly Draw >` in EN).
   - **Dynamic Section Title (`"All markets"` slot)**: Below the control bar, dynamically display the **name of the active draw** (`السحب الشهري` / `السحب الأسبوعي` / `السحب اليومي` in AR; `Monthly Draw` / `Weekly Draw` / `Daily Draw` in EN).
3. **Requirement 3 — Search Results Dropdown Size Increase (+15% on Desktop & Tablet, Unchanged on Mobile) (`SearchCommandDialog.tsx`)**:
   - Increase the anchored search results dropdown container dimensions (width and max-height) by **+15% on Desktop and Tablet (`sm:` / `md:` / `lg:`)**, while keeping the **Mobile (`< 640px`)** dropdown size exactly as it currently is.
4. **Requirement 4 — `"How KNZiN Works"` Old Section Removal & `13% / 87%` Previous/Next Button Split (`HowItWorksBottomBar.tsx`, `HowItWorksModal.tsx`, `dialog.tsx`, `responsive-modal.tsx`)**:
   - **Remove Old Section & Duplicate Chrome**: Remove the old 4-step inline text strip (`1. اختر مهارتك... • 2. استلم تذاكر السحب... • 3. ادخل السحب... • 4. شارك واكسب 40%...`) from `HowItWorksBottomBar.tsx` and suppress the duplicate underlying close `X` button in `ResponsiveModalContent` when `HowItWorksModal` renders its own top-corner `X`, ensuring the new visual stepper (new bespoke images + new concise text) completely replaces the old section rather than rendering on top of it.
   - **`Previous` (`13%`) + `Next` (`87%`) Action Row**: Cut the `Next` button width by **13%** (`w-[87%]`) and add a `Previous` button (`w-[13%]`) beside it inside `HowItWorksModal.tsx`.

---

## 2. Target Personas & User Journeys

- **US-01 (Storefront Visitor — Polymarket Split Draw & Winners Showcase)**: As a visitor scrolling below the Hero section, on Desktop (`lg+`) I want to see the big Interactive Draw Card on the left side and the Last 3 Winners stacked on the right side; and when resizing to smaller viewports (`< lg`), I want the Last 3 Winners rendered first followed by the Interactive Draw Card below them.
- **US-02 (Prospective Learner — Interactive Draw Exploration)**: As a visitor inspecting the main promotional draw section, I want to switch interactively between the Monthly (`$100,000`), Weekly (`$30,000`), and Daily (`$6,000`) draws using the bottom Previous/Next draw-name buttons or indicator dots, and see the active draw's name as the section title below.
- **US-03 (Desktop & Tablet Searcher — Expanded Results Box)**: As a user searching on a desktop or tablet screen, I want a 15% larger search results dropdown box so course titles, prices, and draw matches are easier to scan, while mobile remains compact.
- **US-04 (First-Time Visitor — Clean Step-by-Step Onboarding)**: As a visitor learning how KNZiN works, I want only the new visual onboarding stepper (new artwork + concise text) with zero old inline text strip underneath, and I want a `Previous` (`13%` width) button beside the `Next` (`87%` width) button to step backward or forward at will.

---

## 3. Functional Requirements (`FR-001` – `FR-007`)

- **FR-001 (P0 — Desktop Left/Right Split & Resized Winners-First Ordering)**: `CatalogClientView.tsx` MUST render `data-testid="draws-and-winners-showcase"` directly after `<section data-testid="hero-section">`. On Desktop (`lg:grid-cols-12`, `dir="ltr"`), `<HeroGrandPrizeCountdown />` MUST occupy the left column (`lg:order-1 lg:col-span-8`) and `<LatestThreeWinnersRow />` MUST occupy the right column (`lg:order-2 lg:col-span-4`). When resizing (`< lg`), `<LatestThreeWinnersRow />` MUST render first (`order-1`) and `<HeroGrandPrizeCountdown />` MUST render second (`order-2`). Each of the 3 winner cards (`draws.slice(0, 3)`) MUST show: (a) the winner's profile image (`avatar_url` with clean fallback), (b) the winner's first name beside the image, and (c) the prize won below the first name.
- **FR-002 (P0 — Winner Profile First Name & Avatar Resolution)**: `DrawWinnerResource.php`, `types/draws.ts`, and `mock-draws.ts` MUST expose `first_name` and `avatar_url` on `winner` (resolving from the winning ticket's associated `User` profile when available, or extracting the first name cleanly from `winner_masked_name`).
- **FR-003 (P0 — Interactive 3-Card Hero Draw Switcher)**: `HeroGrandPrizeCountdown.tsx` MUST allow interactive switching across the 3 draw tiers (`monthly` `$100,000`, `weekly` `$30,000`, and `daily` `$6,000`), updating the card's title, prize valuation, badge, image, live countdown clock, and seed commitment hash for the active card.
- **FR-004 (P0 — Polymarket-Style Bottom Control Bar & Dynamic Draw Title)**: Directly below the main card in `HeroGrandPrizeCountdown.tsx`, the component MUST render:
  1. **Start side**: 3 progress indicator dots/pills (`data-testid="hero-draw-dot-{idx}"`) with a 6-second auto-advance fill bar on the active pill (pausing on card hover/focus).
  2. **End side (Right in EN LTR / Left in AR RTL)**: 2 pill buttons (`data-testid="hero-draw-prev-btn"` and `data-testid="hero-draw-next-btn"`) showing the adjacent draw names and directional chevrons (`<` / `>`).
  3. **Below Control Bar (`"All markets"` Title Slot)**: A prominent dynamic heading (`data-testid="hero-active-draw-heading"`) displaying the active draw's name (`السحب الشهري` / `السحب الأسبوعي` / `السحب اليومي` in AR; `Monthly Draw` / `Weekly Draw` / `Daily Draw` in EN).
- **FR-005 (P0 — Search Results Dropdown +15% on Desktop & Tablet Only)**: In `SearchCommandDialog.tsx`, the anchored dropdown panel (`data-testid="search-anchored-dropdown-panel"`) MUST increase its width and max-height by **+15% on tablet and desktop (`sm:` and `lg:`)**, while keeping mobile (`< 640px`) dimensions unchanged (`w-full`, `max-h-[320px]`).
- **FR-006 (P0 — Remove Old `"How KNZiN Works"` Inline Section & Duplicate Close Button)**: `HowItWorksBottomBar.tsx` MUST remove the old 4-step inline text strip (`1. اختر مهارتك... • 2. استلم تذاكر السحب... • 3. ادخل السحب... • 4. شارك واكسب 40%...`) and mobile inline text summary so only the compact trigger opens the new `HowItWorksModal`, and `ResponsiveModalContent` / `DialogContent` MUST hide the duplicate underlying close `X` when `HowItWorksModal` renders its own top-corner close `X`.
- **FR-007 (P0 — `"How KNZiN Works"` `13%` Previous / `87%` Next Button Split)**: In `HowItWorksModal.tsx`, the primary CTA row MUST place a `Previous` button (`data-testid="how-it-works-prev-cta"`, width `13%`) beside the `Next` / `Get Started` button (`data-testid="how-it-works-primary-cta"`, width `87%`), allowing users to step backward and forward across steps 1–4.

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### User Story 1 — Polymarket Split Showcase: Left Draw Card + Right Winners (`Desktop`) & Winners First (`Resized`) (Priority: P0)
- **Given** a visitor loading `/ar` or `/en`,
- **When** the storefront page renders `data-testid="draws-and-winners-showcase"` below `data-testid="hero-section"`,
- **Then** on Desktop (`lg+`) the Interactive Draw Card is on the left (`lg:order-1 lg:col-span-8`) and the Last 3 Winners rail is on the right (`lg:order-2 lg:col-span-4`), and when resizing (`< lg`) the Last 3 Winners appear first (`order-1`) followed by the Interactive Draw Card (`order-2`), with each winner card displaying their profile image, first name beside it, and prize won below their name.

### User Story 2 — Interactive 3-Card Hero Draw Carousel & Bottom Buttons (Priority: P0)
- **Given** a visitor viewing `HeroGrandPrizeCountdown.tsx` on `/ar` or `/en`,
- **When** they click either of the 2 bottom draw navigation buttons (`data-testid="hero-draw-prev-btn"` or `data-testid="hero-draw-next-btn"`) or one of the 3 progress dots,
- **Then** the hero card switches immediately between the Monthly (`$100,000`), Weekly (`$30,000`), and Daily (`$6,000`) draws, the 2 buttons sit on the logical end side (left in AR RTL, right in EN LTR) showing the adjacent draw names, and the `"All markets"` heading slot (`data-testid="hero-active-draw-heading"`) displays the active draw's name.

### User Story 3 — +15% Search Dropdown Size on Desktop & Tablet (Priority: P0)
- **Given** a user typing a search query in `SearchCommandDialog.tsx`,
- **When** the anchored results dropdown (`data-testid="search-anchored-dropdown-panel"`) opens on Desktop (`>= 1024px`) or Tablet (`>= 640px`),
- **Then** its width and max-height are 15% larger than the baseline desktop/tablet dimensions (`sm:w-[440px] xl:w-[485px] sm:max-h-[437px]` on desktop; `sm:max-h-[368px]` on tablet), while on Mobile (`< 640px`) it remains `w-full` and `max-h-[320px]`.

### User Story 4 — Clean `"How KNZiN Works"` Replacement & `13% / 87%` Buttons (Priority: P0)
- **Given** a user viewing the page or opening `HowItWorksModal.tsx`,
- **When** the `"How KNZiN Works"` modal is displayed,
- **Then** the old 4-step inline text strip and duplicate underlying close button are completely absent, and the bottom action bar renders a `13%`-width `Previous` button (`data-testid="how-it-works-prev-cta"`) alongside an `87%`-width `Next` button (`data-testid="how-it-works-primary-cta"`).

---

## 5. Explicitly Out of Scope
- Changing the navbar position of Search or any header items.
- Altering the conditional Login/Sign-Up stage rule on the final step of `HowItWorksModal.tsx` (remains shown only when `!isUserAuthenticated`).
- Modifying payment gateway logic, checkout pricing (`$2` part / `$10` bundle), or draw cryptographic seed verification rules.

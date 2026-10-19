# 03 — Application Flow & 5-State UI Matrix (`025-polymarket-interactive-draws-and-ux`)

## 1. Route Map

| Route Pattern | Access Level | Primary Components Touched |
|---|---|---|
| `/[locale]` (`/ar`, `/en`) | Public & Authenticated | `HeaderHUD.tsx`, `SearchCommandDialog.tsx`, `CatalogClientView.tsx`, `LatestThreeWinnersRow.tsx`, `HeroGrandPrizeCountdown.tsx`, `HowItWorksBottomBar.tsx`, `HowItWorksModal.tsx` |
| `/[locale]/raffle` | Public & Authenticated | `HeaderHUD.tsx`, `SearchCommandDialog.tsx`, `DrawsArena.tsx`, `HowItWorksBottomBar.tsx`, `HowItWorksModal.tsx` |
| `/api/v1/draws/concluded` | Public GET API | `DrawController.php`, `DrawWinnerResource.php` |

---

## 2. Mermaid Flowchart — Storefront & Interactive Component State Machine

```mermaid
flowchart TD
    Start["User Lands on /[locale]"] --> Header["HeaderHUD: Inline Search Input + How KNZiN Works Trigger"]
    Start --> Hero["1. Hero Section (Headline + Subtitle + Primary CTA)"]
    Hero --> Showcase{"Viewport Breakpoint?"}
    Showcase -- "Desktop (lg >= 1024px)" --> DesktopSplit["2-Column Split: Left (col-span-8) = Interactive 3-Card Draw Carousel | Right (col-span-4) = Last 3 Winners Stack"]
    Showcase -- "Resized / Tablet & Mobile (< 1024px)" --> ResizedStack["Stacked Order: 1st (order-1) = Last 3 Winners Row | 2nd (order-2) = Interactive 3-Card Draw Carousel"]
    DesktopSplit --> DrawControls["Bottom Bar under Left Card: 3 Progress Dots + 2 Prev/Next Draw Buttons"]
    ResizedStack --> DrawControls
    DrawControls --> ActiveDrawHeading["Dynamic Section Heading ('All markets' slot): Active Draw Name"]
    ActiveDrawHeading --> Courses["3. Courses Catalog Section (#catalog)"]

    Header --> SearchFocus{"User Types in Search?"}
    SearchFocus -- "Desktop / Tablet (>= 640px)" --> SearchDropDesktop["Anchored Dropdown (+15% Larger Width & Max-Height)"]
    SearchFocus -- "Mobile (< 640px)" --> SearchDropMobile["Anchored Dropdown (Original Compact Mobile Size)"]

    Header --> HowOpen{"User Opens How KNZiN Works?"}
    HowOpen --> StepView["New Visual Stepper Modal (Steps 1..4: Bespoke Image + Title + Short Text)"]
    StepView --> StepBtns["Bottom Action Row: Previous (13% Width) + Next (87% Width)"]
    StepBtns --> LastStepCheck{"Clicked Get Started on Step 4?"}
    LastStepCheck -- "User Logged In" --> CloseModal["Close Modal Immediately"]
    LastStepCheck -- "User Not Logged In" --> AuthStage["Render Conditional Login / Sign-Up Stage"]
```

---

## 3. The 5-State UI Matrix (`Idle`, `Loading`, `Success`, `Error`, `Empty`)

| Component / Surface | `Idle` State | `Loading` State | `Success` State | `Error` State | `Empty` State |
|---|---|---|---|---|---|
| **1. Last 3 Winners (`LatestThreeWinnersRow.tsx`)** | On Desktop (`lg+`), renders on the right side (`lg:col-span-4 lg:order-2`) as a vertical stack of 3 winner cards + `"Explore all"` pill; when resized (`< lg`), renders first (`order-1`, `grid-cols-1 sm:grid-cols-3`) above the draw card. Each card shows winner avatar, first name beside it, and prize won below. | While `useConcludedDraws()` is loading without initial data, renders 3 `h-20 rounded-xl bg-surface border border-border-subtle animate-pulse` skeleton cards. | Renders the 3 most recent verified winners with crisp profile images (or initial badge fallback), first names, and formatted `$USD` prize amounts. | If `/api/v1/draws/concluded` is unreachable, seamlessly falls back to `MOCK_CONCLUDED_DRAWS.slice(0, 3)` with zero broken UI. | If `draws.length === 0`, cleanly collapses (`return null`) so no empty gap appears. |
| **2. Interactive 3-Card Hero Draw Carousel (`HeroGrandPrizeCountdown.tsx`)** | On Desktop (`lg+`), renders on the left side (`lg:col-span-8 lg:order-1`); when resized (`< lg`), renders second (`order-2`) below the winners. Displays active draw card (Monthly `$100,000`), bottom control bar with 3 dots + 2 `< Prev Draw` / `Next Draw >` buttons, and active draw heading below. | Renders a stable `h-72 rounded-2xl bg-surface border border-border-subtle animate-pulse` skeleton while active draws hydrate. | Clicking either bottom button or dot transitions immediately between Monthly (`$100,000`), Weekly (`$30,000`), and Daily (`$6,000`) draws, updating the card content and the dynamic draw heading below. | Falls back to `MOCK_ACTIVE_DRAWS` (`Monthly`, `Weekly`, `Daily`) if the backend API is offline; if a countdown expires, displays `PulsatingLockBadge`. | If `draws` has fewer than 2 items, hides the Prev/Next buttons while still rendering the single card cleanly. |
| **3. Anchored Search Dropdown (`SearchCommandDialog.tsx`)** | Inline search input sits in its exact navbar slot; dropdown panel is hidden until `open && hasQuery`. | Shows a subtle inline spinner (`Loader2`) inside the input bar if catalog data is hydrating. | When typing a query, renders the anchored dropdown (`+15%` width & max-height on Desktop/Tablet, unchanged on Mobile) with matching courses and draws. | If catalog query errors, still searches across available fallback courses and navigation shortcuts without throwing. | When query matches 0 courses/draws, renders the compact `"No matching results"` message inside the anchored dropdown. |
| **4. `"How KNZiN Works"` Visual Stepper (`HowItWorksModal.tsx` & `HowItWorksBottomBar.tsx`)** | Old 4-step inline bottom text strip is removed; only the trigger button opens the modal at Step 1 (`activeStep = 0`). | During OTP submission on the conditional final stage (`!isLoggedIn`), locks the submit button with a `Loader2` spinner. | Steps 1–4 display bespoke artwork on top, concise text below, and `Previous` (`13%` width) + `Next` (`87%` width) buttons; Step 4 transitions to Login/Sign-Up if guest, or closes if logged in. | Invalid email or 6-digit OTP displays localized inline error message in `text-red-500` without closing the modal. | On Step 1 (`activeStep === 0`), the `13%` `Previous` button is disabled (`disabled:opacity-40`) so layout proportions (`13% / 87%`) never jump. |

---

## 4. Session & Auth Sequence
- When `isLoggedIn || Boolean(user)` is true: clicking `Get Started` on Step 4 of `HowItWorksModal` closes the modal immediately (`showAuthStage` is never shown).
- When `!isLoggedIn && !user`: clicking `Get Started` on Step 4 transitions to `data-testid="how-it-works-auth-stage"` (`Continue with Google` + Email OTP flow).

---

## 5. Edge & Resilience Protocols
- **RTL / LTR Button & Chevron Symmetry**: In Arabic (`dir="rtl"`), the 2 draw switcher buttons sit on the **left** (logical end) and chevrons flip automatically (`rtl:rotate-180`); in English (`dir="ltr"`), they sit on the **right** (logical end).
- **Avatar Image Error Recovery**: If a winner's `avatar_url` fails to load (`onError`), `LatestThreeWinnersRow` falls back to a styled circular initial avatar with their country flag badge.

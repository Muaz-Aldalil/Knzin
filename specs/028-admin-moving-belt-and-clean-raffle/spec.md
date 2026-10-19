# Feature Specification: Admin-Only Moving-Belt Live Broadcast Studio, Typewriter DB Serial Reveal, 3D Flipping Winner Card Overlay & Clean Raffle Arena

**Feature Branch**: `028-admin-moving-belt-and-clean-raffle`

**Created**: 2026-10-19 | **Updated**: 2026-10-19

**Status**: Ready for Review (Pre-Implementation Gate)

**Input**: Enhanced Prompt & User Decisions for redesigning `/[locale]/raffle` (`/ar/raffle` and `/en/raffle`) into a clean two-section public experience (3 Sleek Cash Prize Cards + Last 10 Cash Draw Winners table) while introducing an Admin-Only Single Moving-Belt Live Broadcast Studio modeled 1:1 on `moving belt.mp4` with Typewriter real database serial generation, customizable spin duration, Web Audio mechanical ticks, and a 3D-flipping Celebratory Winner Card popup with confetti sprinkles.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Admin-Only Single Moving-Belt Studio with Typewriter Serial Reveal & Custom Spin Timeout (Priority: P1)

An authenticated platform administrator recording a live draw broadcast for YouTube or Facebook Live on `/ar/raffle` (or `/en/raffle`) sees a single full-width Moving Belt Studio with a Tier Switcher (`Daily $6,000` / `Weekly $30,000` / `Monthly $100,000`), Spin Timeout controls (`8s`, `12s`, `15s`, `20s`, or custom seconds), and an Audio Mute toggle. Before clicking Start, the belt is stationary and every card slot shows `#KNZ-••••`. When the Admin clicks `Start Live Draw`, each card types out a strictly unique real `#KNZ-...` serial pulled from the database (Typewriter effect), and then the belt rolls Left-to-Right (`→`) like `moving belt.mp4` (slow start → fast roll → smooth deceleration over the Admin's timeout) until the hidden winning ticket stops dead-center under the pointer (`▼`).

**Why this priority**: Enables authentic, high-suspense live draw broadcasts where viewers can pause the video and verify that every `#KNZ-...` serial on the belt is a unique real database ticket and that the winning ticket was never sitting in plain sight before the spin.

**Independent Test**: Authenticate as an Admin with `manage_platform_settings`, configure a winner in `/ar/admin/draws/[id]`, open `/ar/raffle`, select a tier and timeout (e.g., `10s`), click `Start Live Draw`, and verify the stationary `#KNZ-••••` cards typewrite unique real DB serials before rolling and stopping dead-center on the winning ticket.

**Acceptance Scenarios**:

1. **Given** an authenticated Admin on `/ar/raffle` before clicking `Start Live Draw`, **When** viewing the Moving Belt, **Then** the belt is stationary (`0` speed) and all visible card slots display masked `#KNZ-••••` placeholders inside dark matte cards with varied radial glows (`blue`, `purple`, `emerald`, `crimson`, `gold`) and a center Ticket Emblem.
2. **Given** an Admin clicking `Start Live Draw`, **When** Step 1 begins, **Then** each card types out a 100% unique real `#KNZ-...` ticket serial from the database character-by-character (with zero duplicate serials across the entire belt, and with the winning ticket hidden deep off-screen at `LANDING_INDEX = 64`—never at the start, center, or end of the belt).
3. **Given** Step 1 Typewriter completion, **When** Step 2 begins, **Then** the belt rolls horizontally Left-to-Right (`→`) with a slow ramp-up, high-speed cruise, and smooth deceleration over the exact timeout in seconds selected by the Admin, playing mechanical tick sounds as each card crosses the center pointer (`▼` / `▲`) until the winning ticket locks dead-center.

---

### User Story 2 — 3D Flipping Celebratory Winner Card Popup, Confetti Sprinkles & Instant Last 10 Winners Publication (Priority: P1)

When the Moving Belt stops dead-center on the winning ticket, celebratory confetti sprinkles burst across the screen and a large Celebratory Winner Card zooms from the center of the belt and 3D-flips (`rotateY`) into the center of the viewport (like opening a rare package), displaying the Ticket Emblem, Winning Ticket Serial (`#KNZ-...`), Cash Prize (`$6,000` / `$30,000` / `$100,000 USD`), and Winner Masked Name + Country Flag, while automatically publishing the winner to `#1` in the `Last 10 Cash Draw Winners` table right below.

**Why this priority**: Delivers the climactic broadcast reveal moment for YouTube/Facebook Live viewers and ensures the public Hall of Fame table reflects the winner immediately.

**Independent Test**: Let the Moving Belt finish spinning on `/ar/raffle` and verify the 3D-flipping Winner Card overlay appears with confetti sprinkles and all 4 required fields, and that row `#1` of the `Last 10 Cash Draw Winners` table updates to show the winning ticket.

**Acceptance Scenarios**:

1. **Given** the Moving Belt coming to a stop on the winning ticket at the center pointer, **When** the spin completes, **Then** celebratory sprinkles burst across the page, a celebratory fanfare plays (unless muted), and the Winner Card 3D-flips (`rotateY`) to the center of the screen with an intense Gold/Tier halo glow.
2. **Given** the open 3D Winner Card overlay, **When** inspecting its contents, **Then** it displays the Ticket Emblem, Winning Ticket Serial (`#KNZ-...`), Cash Prize Valuation (`$6,000` / `$30,000` / `$100,000 USD`), and Winner Masked Name + Country Flag, along with options to close or `Spin Again` (for re-recording a take).
3. **Given** the spin completing on the belt, **When** inspecting the `Last 10 Cash Draw Winners` table below, **Then** the winning ticket is automatically published at `#1` at the top of the table.

---

### User Story 3 — Strict Admin Isolation & Clean Two-Section Public `/ar/raffle` Page for Learners (Priority: P1)

A regular learner or unauthenticated visitor opening `/ar/raffle` or `/en/raffle` never sees the Moving Belt Studio (`null`), and instead experiences a clean, uncluttered page containing only the 3 sleek Cash Prize Cards (`Monthly $100,000` Gold, `Weekly $30,000` Green, `Daily $6,000` Blue) and the `Last 10 Cash Draw Winners` table.

**Why this priority**: Eliminates all visual clutter from `/ar/raffle` while protecting the live broadcast studio from public access.

**Independent Test**: Load `/ar/raffle` and `/en/raffle` as a guest and as a regular non-admin learner, and verify the Moving Belt Studio is completely absent from the DOM and only the 3 sleek Cash Prize Cards and Last 10 Winners table are rendered.

**Acceptance Scenarios**:

1. **Given** a guest or non-admin learner visiting `/ar/raffle` or `/en/raffle`, **When** the page renders, **Then** the Moving-Belt Studio is not rendered anywhere in the DOM.
2. **Given** any visitor viewing `/ar/raffle` or `/en/raffle`, **When** inspecting the Active Cash Draws section, **Then** 3 sleek dark-surface Cash Prize Cards (`$100,000 USD` Gold, `$30,000 USD` Emerald Green, `$6,000 USD` Royal Blue) display the tier label, big USD cash number, live countdown clock, and course entry CTA button—with zero stock photos, zero seed hash boxes, and zero terms accordions.
3. **Given** any visitor scrolling down `/ar/raffle`, **When** inspecting the rest of the page, **Then** only the `Last 10 Cash Draw Winners` table is shown (`RaffleArenaCmsContent`, `LegalShieldCmsSection`, `WinnerKycCard`, and duplicate `ConcludedDrawsList` photo cards are removed).

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Moving-Belt Live Broadcast Studio MUST be visible only to authenticated Administrators (`useAdminSession` with `manage_platform_settings`) and MUST render `null` for all regular users and guests.
- **FR-002**: The Admin Moving-Belt Studio MUST render a single horizontal Moving Belt with a 3-Tier Switcher (`Daily $6,000` / `Weekly $30,000` / `Monthly $100,000`), Admin Spin Timeout controls (`8s`, `12s`, `15s`, `20s`, and custom seconds `3s`–`120s`) directly on the belt header, and a Web Audio Mute/Unmute toggle.
- **FR-003**: Each card on the Moving Belt MUST match `moving belt.mp4` (`w-[136px] h-[128px]`, dark matte surface, varied inner radial glows in blue, purple, emerald, crimson, and gold) displaying only the Ticket Emblem in the center and the `#KNZ-...` Ticket Serial at the bottom.
- **FR-004**: Before the Admin clicks `Start Live Draw`, the Moving Belt MUST remain stationary (`0` speed) and all visible card slots MUST display `#KNZ-••••`.
- **FR-005**: When the Admin clicks `Start Live Draw`, the belt MUST pull real `#KNZ-...` ticket serials from the `tickets` database table such that every card on the belt (`84` cards) has a 100% unique serial number (zero duplicates), and the winning ticket configured by the Admin in `/admin/draws/[id]` (Targeted or Auto-Random) is placed deep off-screen at `LANDING_INDEX = 64` (never at the start, center, or end).
- **FR-006**: Clicking `Start Live Draw` MUST execute Step 1 (character-by-character Typewriter reveal of each card's `#KNZ-...` serial) followed immediately by Step 2 (Left-to-Right `→` horizontal conveyor roll: slow start → fast roll → smooth deceleration over the Admin's chosen timeout with mechanical tick sounds) until the winning card stops dead-center under the pointer (`▼`).
- **FR-007**: When the belt stops on the winning card, Step 3 MUST burst celebratory confetti sprinkles across the screen, 3D-flip (`rotateY`) a large Celebratory Winner Card into the center of the screen (showing Ticket Emblem, Winning Serial `#KNZ-...`, Cash Prize `$ USD`, and Winner Masked Name + Flag), and automatically publish the winner to `#1` in the `Last 10 Cash Draw Winners` table.
- **FR-008**: `/[locale]/raffle` MUST remove `RaffleArenaCmsContent`, `LegalShieldCmsSection`, `WinnerKycCard`, and the duplicate `ConcludedDrawsList` photo cards, and redesign `DrawCard` into 3 sleek photo-free Cash Prize Cards (`$100,000` Gold, `$30,000` Green, `$6,000` Blue) without stock photos, seed hash boxes, or terms accordions.

### Success Criteria *(mandatory)*

- **SC-001**: `0` DOM nodes from `AdminMovingBeltStudio` are rendered when `/ar/raffle` or `/en/raffle` is visited by a guest or regular learner.
- **SC-002**: `100%` (`84 / 84`) of ticket serials on the Moving Belt are strictly unique (`Set` cardinality equals array length), and the winning ticket is located exclusively at off-screen `LANDING_INDEX = 64` prior to rolling.
- **SC-003**: Completing a spin on the Admin Moving Belt opens the 3D-flipping Winner Card popup with celebratory sprinkles and places the winner at row `#1` of the `Last 10 Cash Draw Winners` table.
- **SC-004**: `npx tsc --noEmit`, frontend test suites, and backend `php artisan test` pass with `0` errors.

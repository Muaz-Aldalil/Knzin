# 01 — Product Requirements Document (PRD): Admin-Only Moving-Belt Live Broadcast Studio, Typewriter DB Serial Reveal, 3D Flipping Winner Popup & Clean Raffle Arena (`028-admin-moving-belt-and-clean-raffle`)

## 1. Executive Summary & Core Value Proposition

KNZiN (`كَنزين`) is redesigning the Raffle Arena (`/[locale]/raffle` — `/ar/raffle` and `/en/raffle`) to achieve two critical product objectives:

1. **Clean, High-Impact Public Raffle Experience (For Learners & Guests)**:
   - Strip away all page clutter from `/[locale]/raffle` (removing the old static 3-track grid, `RaffleArenaCmsContent`, `LegalShieldCmsSection`, `WinnerKycCard`, and the duplicate `ConcludedDrawsList` photo cards).
   - Regular users and guests see **only two focused sections**:
     1. **Active Cash Draws (`السحوبات النقدية النشطة`)**: 3 sleek Cash Prize Cards (**Monthly `$100,000 USD`** in Gold, **Weekly `$30,000 USD`** in Emerald Green, and **Daily `$6,000 USD`** in Royal Blue) displaying the large USD cash figure, live server-synced countdown timer, and course entry CTA button—with zero stock photos, zero seed commitment hash boxes, and zero terms accordions.
     2. **Last 10 Cash Draw Winners (`آخر 10 فائزين في السحوبات النقدية`)**: A single, verified responsive table of the latest 10 winners (`#1`–`#10`).
2. **Admin-Only Single Moving-Belt Live Broadcast Studio (For YouTube / Facebook Live)**:
   - Strictly hidden (`null`) from regular users and guests; visible **only** when an authenticated Administrator (`useAdminSession()` with `manage_platform_settings`) views `/[locale]/raffle`.
   - Provides a **Single Full-Width Horizontal Moving Belt** (modeled 1:1 on `moving belt.mp4`) with a **Tier Switcher** (`Daily $6,000` / `Weekly $30,000` / `Monthly $100,000`), an **Admin Spin Timeout Controller** (`8s`, `12s`, `15s`, `20s`, or custom seconds `3s`–`120s`), and a **Web Audio Mechanical Tick & Fanfare Synthesizer** with a mute toggle.
   - Pulls **100% unique real ticket serials from the MySQL `tickets` table** so viewers watching the broadcast can see real `#KNZ-...` serials without a single duplicate across the belt.
   - Places the winning ticket (configured beforehand by the Admin in `/[locale]/admin/draws/[id]` as either a Targeted Ticket `#KNZ-ADM-...` / custom serial or an Auto-Random Real Ticket) deep in the **off-screen landing position** of the belt—never visible at the start, center, or end before spinning.
   - Executes a **3-Step Broadcast Sequence** when the Admin clicks `Start Live Draw`:
     - **Step 1 (Typewriter Serial Reveal)**: Masked card slots (`#KNZ-••••`) type out their unique real database `#KNZ-...` serials character-by-character like a typewriter.
     - **Step 2 (Moving Belt Conveyor Roll)**: The belt rolls horizontally Left-to-Right (`→`): slow start → high-speed roll → smooth deceleration over the Admin's chosen timeout until the hidden winning ticket stops **dead-center** under the pointer (`▼`).
     - **Step 3 (3D Flipping Celebratory Winner Card Popup + Confetti Sprinkles + Auto-Publish)**: A large Celebratory Winner Card zooms from the belt and **3D-flips (`rotateY`)** to the center of the screen with celebratory sprinkles across the page, showing the Ticket Emblem, Winning Serial (`#KNZ-...`), Cash Prize (`$6,000` / `$30,000` / `$100,000 USD`), and Winner Masked Name + Flag, while automatically publishing the winner to **`#1` in the `Last 10 Cash Draw Winners` table** below (and still allowing the Admin to re-spin if re-recording a take).

---

## 2. Target Personas & User Journeys

- **US-01 (Platform Administrator Recording Live Draw)**: As an authenticated Admin recording a live draw for YouTube or Facebook Live on `/ar/raffle`, I want to select the draw tier (`Daily` / `Weekly` / `Monthly`), set the exact spin duration in seconds, and click `Start Live Draw` so that real unique database tickets typewrite into the belt cards, the belt rolls smoothly (slow → fast → slow stop) onto the winning ticket configured in the Admin Dashboard, and a 3D-flipping Celebratory Winner Card pops up with confetti sprinkles and adds the winner to `#1` in the Last 10 Winners table.
- **US-02 (Public Learner / Visitor on `/ar/raffle`)**: As a regular learner or guest visiting `/ar/raffle` or `/en/raffle`, I want to see only the 3 sleek Active Cash Prize Cards (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily) and the Last 10 Cash Draw Winners table—without ever seeing the Admin Moving-Belt Studio or cluttered marketing/legal cards.

---

## 3. Functional Requirements (`FR-001` – `FR-009`)

- **FR-001 (P0 — Strict Admin Role Gate for Moving-Belt Studio)**:
  - The Moving-Belt Live Draw Studio component (`AdminMovingBeltStudio.tsx`) MUST check `useAdminSession()` (`!isUnauthenticated && !isForbidden && can('manage_platform_settings')`).
  - For guests and non-admin learners, the component MUST return `null` and render zero DOM nodes.
- **FR-002 (P0 — Single Moving Belt with Tier Switcher, Timeout Controller & Audio Toggle)**:
  - The Admin Studio header MUST provide:
    1. A 3-tab Tier Switcher (`Daily $6,000 USD` | `Weekly $30,000 USD` | `Monthly $100,000 USD`).
    2. Spin Timeout Controls directly on the header: preset buttons (`8s`, `12s`, `15s`, `20s`) and a custom numeric input (`3` to `120` seconds).
    3. A Mute/Unmute toggle controlling the Web Audio API sound engine.
    4. Primary action button: `بدء السحب المباشر` / `Start Live Draw` (plus `إعادة السحب` / `Spin Again`).
- **FR-003 (P0 — Real Unique Database Ticket Pool & Off-Screen Winner Placement API)**:
  - Backend endpoint `GET /api/v1/admin/draws/{drawId}/belt-pool` (and live execution endpoint `POST /api/v1/admin/draws/{drawId}/execute-live`) MUST return a pool of real ticket serials queried from the `tickets` table (`status = 'active'`).
  - All cards on the moving belt (`84` cards total) MUST have strictly unique `#KNZ-...` serial numbers (`new Set(serials).size === serials.length`).
  - The winning ticket serial (resolved from the draw's `DrawWinner` record configured in `/admin/draws/[id]`, or auto-selected if not yet set) MUST be placed exclusively at `LANDING_INDEX = 64` (deep off-screen: never in initial visible slots `0..13`, never in the center at start, never at index `0..15`, and never at index `75..83`).
- **FR-004 (P0 — Step 1: Stationary Masked State & Typewriter Serial Reveal)**:
  - Before clicking `Start Live Draw`, the belt MUST remain stationary (`translateX(0px)`) and every card slot MUST display `#KNZ-••••`.
  - When Admin clicks `Start Live Draw`, Step 1 runs a character-by-character Typewriter effect across the card serials (`#` → `#K` → `#KNZ-...`) accompanied by rapid typewriter audio clicks before the belt begins rolling.
- **FR-005 (P0 — Step 2: 1:1 `moving belt.mp4` Card Aesthetics & 3-Phase Conveyor Kinematics)**:
  - Each belt card MUST match `moving belt.mp4`: dark matte surface (`#121622`), rich varied inner radial glows (`blue #3b82f6`, `purple #8b5cf6`, `emerald #10b981`, `crimson #f43f5e`, `gold #f59e0b`), **Ticket Emblem/Icon in the center**, and **`#KNZ-...` Serial at the bottom**.
  - The belt MUST roll Left-to-Right (`→`) under a fixed center pointer needle (`▼` / `▲`): accelerating smoothly from rest (`0%–15%` of timeout), cruising at high speed (`15%–40%`), and decelerating along a smooth ease-out curve (`40%–100%`) over the exact Admin-configured timeout in seconds until `LANDING_INDEX = 64` locks dead-center under the pointer.
- **FR-006 (P0 — Step 3: 3D Flipping Celebratory Winner Card Overlay & Confetti Sprinkles)**:
  - The instant the belt stops on the winning card:
    1. Celebratory sprinkles / confetti particles burst across the viewport.
    2. A large Celebratory Winner Card zooms to the center of the screen and performs a **3D Y-axis flip (`rotateY(0deg -> 720deg)`)** with an intense Gold/Tier halo glow.
    3. The card displays: **Ticket Emblem**, **Winning Ticket Serial (`#KNZ-...`)**, **Cash Prize (`$6,000` / `$30,000` / `$100,000 USD`)**, and **Winner Masked Name + Country Flag**.
- **FR-007 (P0 — Automatic Publication to `#1` in Last 10 Cash Draw Winners Table)**:
  - When the belt stops and the 3D Winner Card flips open, the draw winner is automatically published/promoted so the winning entry immediately appears at **`#1` in the `Last 10 Cash Draw Winners` table** below on `/[locale]/raffle`, while still allowing the Admin to click `Spin Again` to re-record if needed.
- **FR-008 (P0 — Clean Public `/[locale]/raffle` Page with 3 Sleek Cash Prize Cards & Last 10 Winners Only)**:
  - `frontend/src/app/[locale]/raffle/page.tsx` MUST render only `<DrawsArena />` (removing `<Separator />`, `<RaffleArenaCmsContent />`, `<LegalShieldCmsSection />`, and `<WinnerKycCard />`).
  - `DrawCard.tsx` MUST render as a sleek, photo-free Cash Prize Card (`Monthly $100,000` Gold, `Weekly $30,000` Emerald Green, `Daily $6,000` Royal Blue) showing only the Tier label, big USD cash valuation, live `CountdownClock`, and solid course entry CTA button (removing stock photos, `SeedCommitmentBadge`, and `DrawTermsAccordion`).
  - `DrawsArena.tsx` MUST render only the Last 10 Cash Draw Winners table inside `#hall-of-fame` (removing the duplicate `<ConcludedDrawsList />` photo card grid).

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### User Story 1 — Admin-Only Moving Belt with Typewriter Reveal & Custom Timeout (Priority: P0)
- **Given** an authenticated Admin (`manage_platform_settings`) who has configured a winner (Targeted `#KNZ-ADM-0042` or Auto-Random) in `/ar/admin/draws/[id]` and opens `/ar/raffle`,
- **When** the Admin selects the draw tier (`Daily`, `Weekly`, or `Monthly`), sets the spin timeout (e.g., `12s`), and clicks `بدء السحب المباشر (Start Live Draw)`,
- **Then** the stationary `#KNZ-••••` cards first reveal unique real database `#KNZ-...` serials via a character-by-character Typewriter effect (with the winning ticket hidden off-screen at index `64` and zero duplicate serials on the belt), and then the belt rolls Left-to-Right (slow start → fast roll → gradual deceleration) for `12s` with mechanical tick sounds until it locks dead-center on the winning ticket.

### User Story 2 — 3D Flipping Celebratory Winner Card Popup & Auto-Update Last 10 Winners (Priority: P0)
- **Given** the Admin Moving Belt finishing its deceleration on `/ar/raffle`,
- **When** the belt stops dead-center on the winning ticket under the pointer (`▼`),
- **Then** celebratory confetti sprinkles burst across the screen, a large Celebratory Winner Card zooms and 3D-flips (`rotateY`) into the center of the screen displaying the Ticket Emblem, Winning Serial (`#KNZ-...`), Cash Prize (`$6,000` / `$30,000` / `$100,000 USD`), and Winner Masked Name + Flag, and the winner immediately appears at `#1` in the `Last 10 Cash Draw Winners` table below.

### User Story 3 — Clean Two-Section Public `/ar/raffle` Experience for Learners (Priority: P0)
- **Given** a non-admin learner or unauthenticated visitor loading `/ar/raffle` or `/en/raffle`,
- **When** the page renders,
- **Then** the Admin Moving-Belt Studio is completely absent (`null`), and the user sees only the 3 sleek photo-free Cash Prize Cards (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily) with live countdowns and course entry buttons followed by the Last 10 Cash Draw Winners table.

---

## 5. Explicitly Out of Scope

- **No Exposure of Moving Belt to Regular Users**: Regular learners and guests must never see or trigger the Moving Belt Studio.
- **No Stock Photos, Seed Hash Boxes, or Terms Accordions on Raffle Cards**: All visual clutter on `/[locale]/raffle` is permanently removed.
- **No Changes to Course Pricing or Referral Math**: `$2.00` part (`1` ticket), `$10.00` bundle (`12` tickets), and `40%` partner commissions remain untouched.

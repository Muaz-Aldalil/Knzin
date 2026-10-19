# 03 — Application Flow & 5-State UI Matrix (`028-admin-moving-belt-and-clean-raffle`)

## 1. Route Map

| Route Pattern | Access Level | Primary Components / Controllers Touched |
| :--- | :--- | :--- |
| `/[locale]/raffle` (`/ar/raffle`, `/en/raffle`) | Public & Admin | `frontend/src/app/[locale]/raffle/page.tsx`, `DrawsArena.tsx`, `DrawCard.tsx`, `AdminMovingBeltStudio.tsx` |
| `/[locale]/draws` (`/ar/draws`, `/en/draws`) | Public & Admin | Shares `<DrawsArena />` with `/[locale]/raffle` |
| `/[locale]/admin/draws/[id]` | Admin (`manage_platform_settings`) | `WinnerMetadataForm.tsx` (where Admin pre-selects Targeted `#KNZ-...` or Auto-Random before going to `/ar/raffle`) |
| `GET /api/v1/draws/active` | Public GET API | `DrawController::active()`, `DrawResource.php` |
| `GET /api/v1/draws/concluded` | Public GET API | `DrawController::concluded()`, `DrawWinnerResource.php` (Last 10 Cash Draw Winners ordered by latest `drawn_at`) |
| `GET /api/v1/admin/draws/{drawId}/belt-pool` | Admin GET API | `AdminDrawWinnerController::beltPool()`, `DrawLifecycleService::buildBeltPool()` |
| `POST /api/v1/admin/draws/{drawId}/execute-live` | Admin POST API | `AdminDrawWinnerController::executeLive()`, `DrawLifecycleService::executeLiveDraw()` |

---

## 2. Mermaid Flowchart — Admin Live Broadcast Moving Belt & Public Raffle Arena

```mermaid
flowchart TD
    Visit["Visitor Opens /[locale]/raffle (/ar/raffle or /en/raffle)"] --> RoleCheck{"Is Authenticated Admin?<br/>(useAdminSession)"}
    
    RoleCheck -- "No (Regular User / Guest)" --> PublicOnly["Hide Moving-Belt Studio (Render null)"]
    RoleCheck -- "Yes (Admin)" --> AdminStudio["Render Admin-Only Single Moving-Belt Studio"]
    
    AdminStudio --> SelectTier["Admin Selects Tier Tab:<br/>Daily ($6K) | Weekly ($30K) | Monthly ($100K)<br/>+ Sets Spin Timeout (8s / 12s / 15s / 20s / Custom)"]
    SelectTier --> IdleMasked["Idle State: Belt Stationary (0 speed)<br/>All Card Slots Show Masked '#KNZ-••••'"]
    IdleMasked --> ClickStart["Admin Clicks 'بدء السحب المباشر (Start Live Draw)'"]
    
    ClickStart --> FetchPool["Fetch Unique Real DB Tickets + Pre-Configured Winner<br/>(Winner Placed Off-Screen at LANDING_INDEX = 64)"]
    FetchPool --> Step1Typewriter["Step 1: Typewriter Effect<br/>Each Card Types Out Unique Real '#KNZ-...' Character-by-Character"]
    Step1Typewriter --> Step2BeltRoll["Step 2: Moving Belt Conveyor Roll (Left-to-Right →)<br/>Slow Start → Fast Cruise → Smooth Brake over Admin Timeout (N sec)"]
    Step2BeltRoll --> CenterLock["Winning Ticket Card Stops Dead-Center Under Pointer (▼ / ▲)"]
    CenterLock --> Step3FlipPopup["Step 3: 3D Flipping Winner Card Overlay + Celebratory Sprinkles<br/>Shows Ticket Emblem + #KNZ Serial + $ Prize + Winner Name & Flag"]
    Step3FlipPopup --> AutoPublish["Auto-Publish Winner to #1 in 'Last 10 Cash Draw Winners' Table<br/>(Admin Can Close Popup or Click 'Spin Again' to Re-Record)"]
    
    PublicOnly --> ActiveCards["Section 1: 3 Sleek Cash Prize Cards<br/>Monthly ($100K Gold) | Weekly ($30K Green) | Daily ($6K Blue)<br/>(Big USD Number + Live Countdown + Enter CTA)"]
    AdminStudio --> ActiveCards
    ActiveCards --> Last10Table["Section 2: Last 10 Cash Draw Winners Table (#1–#10)"]
```

---

## 3. The 5-State UI Matrix (`Idle`, `Loading`, `Success`, `Error`, `Empty`)

| Component / View | `Idle` State | `Loading` State | `Success` State | `Error` State | `Empty` State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Admin Moving-Belt Studio (`AdminMovingBeltStudio.tsx`)** | Belt is stationary (`0` velocity) with fixed center needle (`▼`/`▲`). All visible cards show `#KNZ-••••` over varied radial glows (`blue`, `purple`, `emerald`, `crimson`, `gold`). Tier tabs (`$6K`, `$30K`, `$100K`) and timeout controls (`8s`–`120s`) are interactive. | When `Start Live Draw` is clicked: Step 1 runs the character-by-character Typewriter reveal (`~1.6s`) across card serials, followed immediately by Step 2 horizontal belt roll (`slow → fast → slow brake`) for the configured timeout while disabling duplicate clicks. | Belt locks dead-center on the winning ticket (`LANDING_INDEX = 64`); celebratory sprinkles burst across the screen; the 3D Winner Card flips (`rotateY`) into the center overlay; winner is published to `#1` in the Last 10 Winners table. | If `/belt-pool` or `/execute-live` network request fails, falls back gracefully to deterministic unique pool serials + the draw's `pointer_target_serial` and displays a non-blocking toast notification without interrupting the live stream recording. | For non-admin visitors (`!isAdmin`), renders `null`. If no active draw exists for a tier, displays a default tier preview belt so the Admin can still test/record any tier. |
| **2. 3D Flipping Winner Card Overlay (`AdminMovingBeltStudio.tsx`)** | Hidden (`isOpen = false`) while the belt is idle, typing, or rolling. | Enters with a `700ms` 3D Y-axis flip (`rotateY(0deg -> 720deg) scale(0.5 -> 1)`) synchronized with confetti sprinkles and celebratory audio fanfare. | Displays the high-glow Gold/Tier Winner Card with Ticket Emblem, `#KNZ-...` Serial, Cash Prize (`$6,000` / `$30,000` / `$100,000 USD`), Winner Masked Name + Country Flag, and buttons for `Spin Again` or `Close`. | If winner masked name is unset, displays default localized winner label (`فائز كَنزين المعتمد` / `Verified KNZiN Winner`) with flag icon. | Dismissing the overlay returns the studio to ready state with `إعادة السحب (Spin Again)` available. |
| **3. 3 Sleek Cash Prize Cards (`DrawCard.tsx`)** | Renders 3 high-contrast dark cards (`Monthly $100,000` Gold, `Weekly $30,000` Emerald, `Daily $6,000` Blue) with big USD cash typography, live `CountdownClock`, and solid `Enter via Courses` CTA. | Displays 3 matching dark skeleton cards (`h-64 rounded-2xl bg-surface-secondary/50 border border-border-subtle`) while `/api/v1/draws/active` loads. | Live countdown ticks every `1000ms` (`tabular-nums`); clicking the CTA navigates to `/#catalog`. | Falls back to canonical `MOCK_ACTIVE_DRAWS` (`$100,000`, `$30,000`, `$6,000`) if the backend API is unreachable. | If a draw window expires (`status === 'locked'`), replaces the countdown digits with `PulsatingLockBadge` (`جاري إجراء السحب المباشر`). |
| **4. Last 10 Cash Draw Winners Table (`DrawsArena.tsx`)** | Displays the responsive 6-column table (`#`, `Winner`, `Winning Ticket`, `Draw Tier`, `Prize Value`, `Date & Status`) for `#1`–`#10`. | Shows skeleton table rows while `/api/v1/draws/concluded` loads. | Updates immediately via SWR/state mutation when an Admin live draw completes on the belt, placing the new winner at row `#1`. | Falls back to `MOCK_CONCLUDED_DRAWS` if API fails so the Hall of Fame table never breaks. | Renders a clean empty-state card (`لا توجد سحوبات مكتملة بعد` / `No concluded draws yet`) if zero winners exist. |

---

## 4. Session & Auth Sequence

1. **Public Visitor / Regular Learner**:
   - Visits `/ar/raffle` or `/en/raffle`.
   - `useAdminSession()` resolves `isAdmin = false`.
   - `<AdminMovingBeltStudio />` is not rendered (`null`).
   - Visitor sees only Section 1 (3 Sleek Cash Prize Cards) and Section 2 (Last 10 Cash Draw Winners Table).
2. **Authenticated Administrator (`manage_platform_settings`)**:
   - Optionally pre-configures the draw winner in `/ar/admin/draws/[id]` (`Targeted` `#KNZ-ADM-...` / custom serial or `Auto-Random`).
   - Visits `/ar/raffle`, starts screen recording for YouTube/Facebook Live, selects the Tier tab and Spin Timeout (`e.g. 12s`), and clicks `بدء السحب المباشر`.

---

## 5. Edge & Resilience Protocols

- **Re-Take / Re-Recording Support for Admin**:
  - In real broadcast production, an Admin may need to record a second take of the same draw spin.
  - Both `DrawController::active()` and `AdminDrawWinnerController::executeLive()` support re-spinning a draw even after it was just completed on the belt (keeping the most recent active/concluded draw per tier selectable in the Admin Moving-Belt Studio and updating the existing `DrawWinner` record idempotently without creating duplicate rows).
- **Zero Duplicate Serial Verification**:
  - If the database has fewer than `84` active tickets in a local test environment, the backend supplements the remaining non-winning slots with deterministic unique `#KNZ-...` serials verified through a strict hash-set check so `84/84` cards are always 100% unique.

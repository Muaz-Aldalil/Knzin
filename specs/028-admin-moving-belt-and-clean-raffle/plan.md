# Implementation Plan: Admin-Only Moving-Belt Live Broadcast Studio, Typewriter DB Serial Reveal, 3D Flipping Winner Popup & Clean Raffle Arena (`028-admin-moving-belt-and-clean-raffle`)

**Branch**: `028-admin-moving-belt-and-clean-raffle` | **Date**: 2026-10-19 | **Spec**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/028-admin-moving-belt-and-clean-raffle/spec.md)  
**Pre-Code Blueprint**: [docs/precode/028-admin-moving-belt-and-clean-raffle/](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/028-admin-moving-belt-and-clean-raffle/) (`100%` `8/8` Audit Pass)  
**Visual Reference**: [moving belt.mp4](file:///d:/Work%20Projects/Knzin%20Project/moving%20belt.mp4) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md) | [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md)

---

## 1. Executive Technical & Design Summary

This plan implements the redesigned `/[locale]/raffle` experience and the Admin-Only Single Moving-Belt Live Broadcast Studio across Backend (`backend/`) and Frontend (`frontend/`):

1. **Backend Real Unique Ticket Pool & Live Execution Layer (`[Backend]`)**:
   - **`DrawLifecycleService.php`**:
     - Adds `buildBeltPool(Draw $draw, int $totalSlots = 84, int $landingIndex = 64): array`:
       - Reads the draw's pre-configured `DrawWinner` (if set by the Admin in `/admin/draws/[id]` via Targeted `#KNZ-ADM-...` / custom serial or Auto-Random). If no winner is set yet on that draw, resolves a candidate winner from active learner tickets (or admin reserve fallback) without mutating draw completion until spin lock.
       - Queries real active ticket serials from the `tickets` table (`Ticket::where('status', 'active')->where('serial_number', '!=', $winningSerial)->inRandomOrder()->limit($totalSlots)->pluck('serial_number')`).
       - Enforces a strict `Set` uniqueness invariant across all `84` slots and places the winning ticket serial **exclusively at `LANDING_INDEX = 64`** (deep off-screen: never at start `0..15`, never in the initial center view, and never at the tail `75..83`).
     - Adds `executeLiveDraw(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): array`:
       - Wrapped in `DB::transaction()` with `lockForUpdate()`.
       - Ensures the canonical `DrawWinner` record exists and stamps `drawn_at = now()`.
       - **Active Tier Preservation**: If `$draw` is an active rolling draw (`status === 'active'` and `ends_at > now()`), keeps `$draw` in `status = 'active'` (so the Daily `$6,000`, Weekly `$30,000`, and Monthly `$100,000` Cash Prize Cards remain active on `/api/v1/draws/active`, `/ar/raffle`, and `HeroGrandPrizeCountdown` without breaking `PublicDrawVisibilityTest`) while atomically upserting a completed historical `Draw` + `Prize` + `DrawWinner` broadcast snapshot (`status = 'completed'`, `is_published = true`, `ends_at = now()`, `drawn_at = now()`) for that tier cycle so `/api/v1/draws/concluded` immediately surfaces this winner at **`#1` in the `Last 10 Cash Draw Winners` table**. Re-spinning (`Spin Again` for a video re-take) updates that same concluded snapshot idempotently without creating duplicate rows.
   - **`AdminDrawWinnerController.php` & `routes/api.php`**:
     - Exposes `GET /api/v1/admin/draws/{drawId}/belt-pool` and `POST /api/v1/admin/draws/{drawId}/execute-live` under `auth:sanctum` + `admin.principal` + `admin.capability:manage_platform_settings`.
   - **`DrawController.php`, `DrawResource.php` & `DrawWinnerResource.php`**:
     - `DrawController::concluded()` orders concluded draws by latest `draw_winners.drawn_at DESC` (`limit(10)`) so any draw executed on the Moving Belt immediately takes the `#1` spot in the Last 10 Winners table.
     - `DrawResource.php` omits `pointer_target_serial` from public unauthenticated responses so non-admin users cannot inspect the pre-configured winner in browser network devtools.
     - `DrawWinnerResource.php` exposes both `governorate` and `country_code` (2-letter ISO code) so `countryCodeToFlagEmoji` renders the country flag emoji in both the 3D Winner Card popup and the Last 10 Winners table.

2. **Frontend Admin-Only Moving-Belt Studio & 3D Winner Flip Popup (`[Frontend-UI]`)**:
   - **`AdminMovingBeltStudio.tsx` (`[CREATE]`)**:
     - Checks `useAdminSession()`: if `!isAdmin`, returns `null`.
     - **Studio Header**:
       - **3-Tab Tier Switcher**: Switch the single belt between `Daily ($6,000 USD)`, `Weekly ($30,000 USD)`, and `Monthly ($100,000 USD)`.
       - **Timeout (Seconds) Control**: Quick presets (`8s`, `12s`, `15s`, `20s`) + custom numeric seconds input (`3s`–`120s`).
       - **Audio Mute/Unmute Toggle**: Controls the Web Audio API synthesizer (typewriter clicks, mechanical card-crossing needle ticks, and winner celebration fanfare).
       - **Primary Trigger**: `بدء السحب المباشر (Start Live Draw)` / `إعادة السحب (Spin Again)`.
     - **Moving Belt Viewport (`1:1 with moving belt.mp4`)**:
       - Fixed Center Pointer Needle (`▼` top / `▲` bottom + vertical center laser line) inside an `overflow-hidden` dark track bar (`dir="ltr"`).
       - `84` uniform cards (`w-[136px] h-[128px]`, `gap-2.5` = `146px` stride) arranged via `flex-row-reverse` so initial cards `0..9` sit inside the viewport at `translate3d(0px, 0, 0)` while `LANDING_INDEX = 64` starts deep off-screen to the **left** (`-9,344px`). Each card has varied inner radial glows (`blue`, `purple`, `emerald`, `crimson`, `gold`) and displays **only** the Ticket Emblem in the center and `#KNZ-...` Serial at the bottom.
     - **3-Step Execution State Machine**:
       1. **`idle`**: Belt is stationary (`translate3d(0px, 0, 0)`) and all cards show `#KNZ-••••`.
       2. **`typing` (Step 1 — Typewriter Effect, `~1.6s`)**: Cards type out their unique real database `#KNZ-...` serials character-by-character with typewriter clicks.
       3. **`rolling` (Step 2 — Conveyor Belt Roll, `duration = timeoutSeconds`)**: Belt rolls **Left-to-Right (`→`)** using `requestAnimationFrame` (`translate3d(+Xpx, 0, 0)`): slow ramp-up (`0%–15%`) → fast cruise (`15%–40%`) → long smooth friction brake (`40%–100%`) with mechanical tick sounds as each card crosses the center pointer until `LANDING_INDEX = 64` stops dead-center.
       4. **`revealed` (Step 3 — 3D Flipping Winner Card Overlay + Confetti Sprinkles + Auto-Publish)**:
          - Calls `POST /api/v1/admin/draws/{drawId}/execute-live` and refreshes/prepends `#1` in the `Last 10 Cash Draw Winners` table.
          - Bursts celebratory confetti sprinkles across the screen and 3D-flips (`rotateY(0deg -> 720deg)`) a large Celebratory Winner Card into the center of the viewport showing Ticket Emblem, Winning Serial (`#KNZ-...`), Cash Prize (`$6,000` / `$30,000` / `$100,000 USD`), and Winner Masked Name + Country Flag.

3. **Frontend Clean Public `/[locale]/raffle` Redesign (`[Frontend-UI]`)**:
   - **`frontend/src/app/[locale]/raffle/page.tsx`**: Renders only `<DrawsArena />` (removes `RaffleArenaCmsContent`, `LegalShieldCmsSection`, `WinnerKycCard`, and `Separator`).
   - **`frontend/src/components/draws/DrawCard.tsx`**: Redesigned into 3 sleek, photo-free Cash Prize Cards (`Monthly $100,000` Gold, `Weekly $30,000` Emerald Green, `Daily $6,000` Royal Blue) showing only the Tier kicker, giant USD cash amount, live `CountdownClock`, and solid Course Entry CTA button (removes stock photos, `SeedCommitmentBadge`, and `DrawTermsAccordion`).
   - **`frontend/src/components/draws/DrawsArena.tsx`**: Mounts `<AdminMovingBeltStudio />` (Admin-only), the 3 sleek Cash Prize Cards, and the single `Last 10 Cash Draw Winners` table (removes the old static 3-track visualizer and removes the duplicate `<ConcludedDrawsList />` photo card grid).

---

## 2. Requirement-to-Implementation Mapping (`FR-001` – `FR-008`)

| Requirement ID | Technical Implementation Target |
| :--- | :--- |
| **FR-001** (Strict Admin Role Gate) | `frontend/src/components/draws/AdminMovingBeltStudio.tsx` (`useAdminSession()`), `backend/routes/api.php` (`admin.capability:manage_platform_settings`) |
| **FR-002** (Single Belt + Tier Switcher + Timeout + Audio) | `frontend/src/components/draws/AdminMovingBeltStudio.tsx` |
| **FR-003** (`1:1 moving belt.mp4` Card Design) | `frontend/src/components/draws/AdminMovingBeltStudio.tsx` (radial glows, center Ticket Emblem, bottom `#KNZ-...` serial) |
| **FR-004** (Stationary `#KNZ-••••` Idle State) | `frontend/src/components/draws/AdminMovingBeltStudio.tsx` (`phase === 'idle'`) |
| **FR-005** (Real Unique DB Tickets & Off-Screen Winner at `64`) | `backend/app/Services/Admin/DrawLifecycleService.php` (`buildBeltPool`), `AdminDrawWinnerController::beltPool()` |
| **FR-006** (Step 1 Typewriter + Step 2 Left-to-Right Belt Roll) | `frontend/src/components/draws/AdminMovingBeltStudio.tsx` (`phase === 'typing'` → `phase === 'rolling'`) |
| **FR-007** (Step 3: 3D Flipping Winner Popup + Sprinkles + `#1` Table Publish) | `AdminMovingBeltStudio.tsx`, `DrawLifecycleService::executeLiveDraw()`, `DrawController::concluded()`, `DrawWinnerResource.php` |
| **FR-008** (Clean Public `/[locale]/raffle` & 3 Sleek Cash Cards) | `frontend/src/app/[locale]/raffle/page.tsx`, `DrawsArena.tsx`, `DrawCard.tsx` |

---

## 3. Exact File Manifest (`CREATE` & `MODIFY`)

### 3.1 Backend Files (`backend/`)
1. `backend/app/Services/Admin/DrawLifecycleService.php` **[MODIFY]** — Add `buildBeltPool()` and `executeLiveDraw()`.
2. `backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php` **[MODIFY]** — Add `beltPool()` and `executeLive()` actions.
3. `backend/routes/api.php` **[MODIFY]** — Register `GET /draws/{drawId}/belt-pool` and `POST /draws/{drawId}/execute-live` inside the admin `manage_platform_settings` group.
4. `backend/app/Http/Controllers/DrawController.php` **[MODIFY]** — Order `concluded()` by latest `drawn_at` descending so live-executed winners appear at `#1` immediately.
5. `backend/app/Http/Resources/DrawResource.php` **[MODIFY]** — Remove public leakage of `pointer_target_serial` on unauthenticated active draws.
6. `backend/app/Http/Resources/DrawWinnerResource.php` **[MODIFY]** — Expose `country_code` alongside `governorate` for flag emoji rendering.
7. `backend/tests/Feature/AdminMovingBeltDrawTest.php` **[CREATE]** — Feature tests for `belt-pool` uniqueness, off-screen `LANDING_INDEX = 64` placement, admin authorization, and `execute-live` immediate `#1` publication in `/api/v1/draws/concluded` while preserving active tier draws.

### 3.2 Frontend Files (`frontend/`)
8. `frontend/src/components/draws/AdminMovingBeltStudio.tsx` **[CREATE]** — Admin-only single moving belt studio with Tier Switcher, Timeout controller, Typewriter serial reveal, `moving belt.mp4` horizontal Left-to-Right (`→`) conveyor kinematics, Web Audio ticks, confetti sprinkles, and 3D-flipping Winner Card popup.
9. `frontend/src/components/draws/DrawCard.tsx` **[MODIFY]** — Redesign into sleek, photo-free Cash Prize Cards (`$100,000` Gold, `$30,000` Green, `$6,000` Blue) with big USD cash figure, live countdown, and course entry CTA.
10. `frontend/src/components/draws/DrawsArena.tsx` **[MODIFY]** — Render `<AdminMovingBeltStudio />` (Admin-only), 3 sleek `DrawCard` items, and the `Last 10 Cash Draw Winners` table (removing old static tracks and duplicate `ConcludedDrawsList` photo cards).
11. `frontend/src/app/[locale]/raffle/page.tsx` **[MODIFY]** — Render only `<DrawsArena />` (remove `Separator`, `RaffleArenaCmsContent`, `LegalShieldCmsSection`, `WinnerKycCard`).
12. `frontend/src/hooks/useDraws.ts` **[MODIFY]** — Expose `refreshDraws` / `prependConcludedWinner` callback so `DrawsArena` immediately updates the Last 10 Winners table when the belt stops.
13. `frontend/src/messages/ar.json` & `frontend/src/messages/en.json` **[MODIFY]** — Add bilingual strings for the Moving Belt Studio, Typewriter phase, Timeout controls, and 3D Winner Card overlay.
14. `frontend/src/tests/AdminMovingBeltAndCleanRaffle.test.ts` **[CREATE]** — Invariant & unit tests verifying Admin role gate, `84` unique belt serials, off-screen winner index `64`, Typewriter → Roll → 3D Flip sequence, and clean `/[locale]/raffle` layout.
15. `frontend/src/tests/PublicDrawSeedCommitment.test.ts`, `frontend/src/tests/DrawTracksAndMarketingUiInvariants.test.ts`, `frontend/src/tests/NativeMobileShadcnUxInvariants.test.ts`, `frontend/src/tests/PolymarketInteractiveDrawsInvariants.test.ts` **[MODIFY]** — Align existing source-assertion invariant tests with the redesigned `/[locale]/raffle` page and `DrawController::concluded()` ordering.

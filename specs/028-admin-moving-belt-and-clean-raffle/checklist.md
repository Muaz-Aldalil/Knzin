# Quality & Acceptance Checklist: Admin-Only Moving-Belt Live Broadcast Studio & Clean Raffle Arena (`028-admin-moving-belt-and-clean-raffle`)

**Purpose**: Independent verification checklist covering all functional requirements, visual design locks (`moving belt.mp4` + `DESIGN.md`), and security invariants before closure.

---

## 1. Role Isolation & Security Gate (`FR-001`)
- [x] **CHK-01 (Zero Public Exposure)**: Visiting `/ar/raffle` or `/en/raffle` as an unauthenticated guest or regular learner renders `0` DOM nodes from `AdminMovingBeltStudio`.
- [x] **CHK-02 (Admin Endpoint Protection)**: `GET /api/v1/admin/draws/{drawId}/belt-pool` and `POST /api/v1/admin/draws/{drawId}/execute-live` reject unauthenticated (`401`) and non-admin (`403`) requests.
- [x] **CHK-03 (No Public Winner Leak)**: Public `GET /api/v1/draws/active` does not expose pre-configured `pointer_target_serial` before a draw is concluded.

## 2. Moving Belt Visuals, Typewriter Reveal & Motion Physics (`FR-002` – `FR-006`)
- [x] **CHK-04 (Single Belt + Tier Switcher + Timeout Control)**: Admin Studio renders a single horizontal Moving Belt with 3 Tier tabs (`Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`), spin timeout presets (`8s`, `12s`, `15s`, `20s`) + custom seconds input (`3s`–`120s`), and an audio mute/unmute toggle.
- [x] **CHK-05 (`1:1 moving belt.mp4` Card Anatomy)**: Belt cards (`w-[136px] h-[128px]`) feature dark matte surfaces with varied inner radial glows (`blue`, `purple`, `emerald`, `crimson`, `gold`), displaying only the Ticket Emblem in the center and `#KNZ-...` serial at the bottom.
- [x] **CHK-06 (Stationary `#KNZ-••••` Idle State)**: Before clicking `Start Live Draw`, the belt is stationary (`0` speed) and all visible card slots show `#KNZ-••••`.
- [x] **CHK-07 (100% Unique Real DB Serials & Hidden Off-Screen Winner)**: All `84` cards on the belt have strictly unique `#KNZ-...` serials pulled from the database (`new Set(serials).size === 84`), and the winning ticket is placed exclusively at off-screen `LANDING_INDEX = 64` (never at the start, center, or end of the belt).
- [x] **CHK-08 (Step 1 Typewriter → Step 2 Left-to-Right Conveyor Roll)**: Clicking `Start Live Draw` runs the character-by-character Typewriter reveal across the cards first, followed by a smooth Left-to-Right (`→`) conveyor roll (slow start → fast roll → gradual deceleration over the Admin's timeout) with mechanical tick sounds until `LANDING_INDEX = 64` locks dead-center under the pointer (`▼`).

## 3. 3D Flipping Winner Card Popup & Auto-Publish (`FR-007`)
- [x] **CHK-09 (3D Flipping Winner Card Overlay & Confetti Sprinkles)**: Stopping on the winning ticket bursts celebratory sprinkles across the viewport and 3D-flips (`rotateY`) a large Celebratory Winner Card into the center of the screen with an intense Gold/Tier glow, showing the Ticket Emblem, Winning Serial (`#KNZ-...`), Cash Prize (`$6,000` / `$30,000` / `$100,000 USD`), and Winner Masked Name + Country Flag.
- [x] **CHK-10 (Immediate `#1` Publication in Last 10 Winners Table)**: Completing the belt spin automatically publishes the winner so it appears at row `#1` in the `Last 10 Cash Draw Winners` table right below (while still allowing the Admin to click `Spin Again` to re-record).

## 4. Clean Public `/[locale]/raffle` Redesign (`FR-008`)
- [x] **CHK-11 (3 Sleek Photo-Free Cash Prize Cards)**: `DrawCard.tsx` displays only the Tier label, big USD cash number (`$100,000`, `$30,000`, `$6,000`), live `CountdownClock`, and solid course entry button—with zero stock photos, zero seed hash boxes, and zero terms accordions.
- [x] **CHK-12 (All Bottom Bloat Removed)**: `RaffleArenaCmsContent`, `LegalShieldCmsSection`, `WinnerKycCard`, and the duplicate `ConcludedDrawsList` photo card grid are removed from `/[locale]/raffle`.

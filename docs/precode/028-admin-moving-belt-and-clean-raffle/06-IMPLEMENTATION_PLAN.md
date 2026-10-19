# 06 — Implementation Plan (`028-admin-moving-belt-and-clean-raffle`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Backend Belt-Pool & Live-Execute API<br/>(DrawLifecycleService, AdminDrawWinnerController, DrawController)"] --> P2["Phase 2: Frontend Admin Moving-Belt Studio<br/>(Typewriter + Moving Belt Physics + Web Audio + 3D Winner Flip Popup)"]
    P2 --> P3["Phase 3: Clean Public Raffle Arena & Sleek Cash Cards<br/>(page.tsx, DrawsArena.tsx, DrawCard.tsx)"]
    P3 --> P4["Phase 4: Bilingual i18n & RTL/LTR Logical Guard<br/>(ar.json, en.json)"]
    P4 --> P5["Phase 5: Automated Feature, Unit & TypeScript Verification<br/>(PHPUnit + Vitest + tsc --noEmit)"]
```

---

## 2. Phase 1: Foundations, Backend Belt-Pool & Live-Execution Endpoints

- [x] **Task 1.1**: Extend `backend/app/Services/Admin/DrawLifecycleService.php` with `buildBeltPool(Draw $draw, int $totalSlots = 84, int $landingIndex = 64): array` and `executeLiveDraw(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): array` to return 100% unique real database ticket serials (`tickets` table) with the winning ticket hidden at `LANDING_INDEX = 64` and to idempotently complete/publish the draw winner to `#1` in the Last 10 Winners list.
- [x] **Task 1.2**: Add `beltPool(Request $request, string $drawId)` and `executeLive(Request $request, string $drawId)` to `backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php` and register `GET /api/v1/admin/draws/{drawId}/belt-pool` and `POST /api/v1/admin/draws/{drawId}/execute-live` under `admin.capability:manage_platform_settings` in `backend/routes/api.php`.
- [x] **Task 1.3**: Update `backend/app/Http/Controllers/DrawController.php` (`concluded()`), `backend/app/Http/Resources/DrawResource.php`, and `backend/app/Http/Resources/DrawWinnerResource.php` so `concluded()` orders by latest `drawn_at` descending (placing a newly spun live winner immediately at `#1` in the Last 10 Winners table), `DrawWinnerResource` includes `country_code` alongside `governorate`, and public `DrawResource` does not leak `pointer_target_serial` before completion.

---

## 3. Phase 2: Admin-Only Single Moving-Belt Studio & 3D Flipping Winner Popup

- [x] **Task 2.1**: Create `frontend/src/components/draws/AdminMovingBeltStudio.tsx` gated strictly by `useAdminSession()` (`!isUnauthenticated && !isForbidden && can('manage_platform_settings')`; returns `null` for all regular users/guests).
- [x] **Task 2.2**: Implement the Single Moving-Belt Header inside `AdminMovingBeltStudio.tsx` with the 3-Tab Tier Switcher (`Daily $6,000 USD` | `Weekly $30,000 USD` | `Monthly $100,000 USD`), Spin Timeout Presets (`8s`, `12s`, `15s`, `20s`) + Custom Seconds Input (`3s`–`120s`), Web Audio Mute/Unmute Toggle, and `بدء السحب المباشر (Start Live Draw)` trigger.
- [x] **Task 2.3**: Implement the 3-Step Spin Sequence inside `AdminMovingBeltStudio.tsx` matching `moving belt.mp4`:
  1. **Idle State**: Stationary belt (`0` speed) with `#KNZ-••••` masked serial placeholders on varied radial-glow cards (`blue`, `purple`, `emerald`, `crimson`, `gold`) with Ticket Emblem in the center and serial at the bottom.
  2. **Step 1 (Typewriter Effect)**: Character-by-character reveal of `84` strictly unique real database `#KNZ-...` serials (with the winning ticket placed off-screen to the left at `LANDING_INDEX = 64`).
  3. **Step 2 (Moving Belt Roll)**: Smooth `requestAnimationFrame` Left-to-Right (`→`) conveyor kinematics (`flex-row-reverse` + positive `translate3d(+Xpx, 0, 0)`: slow ramp-up → high-speed roll → smooth deceleration over the Admin's timeout in seconds) with mechanical tick audio until `LANDING_INDEX = 64` stops dead-center under the pointer (`▼` / `▲`).
  4. **Step 3 (3D Flipping Celebratory Winner Card Overlay + Confetti Sprinkles + Auto-Publish)**: Zoom and 3D-flip (`rotateY`) the winning card to the center of the screen with celebratory sprinkles across the page, showing Ticket Emblem + `#KNZ-...` Serial + Cash Prize (`$6,000` / `$30,000` / `$100,000 USD`) + Winner Masked Name & Country Flag, while calling `/execute-live` and refreshing `#1` in the Last 10 Cash Draw Winners table.

---

## 4. Phase 3: Clean Public `/[locale]/raffle` Page & 3 Sleek Cash Prize Cards

- [x] **Task 3.1**: Redesign `frontend/src/components/draws/DrawCard.tsx` into a sleek, photo-free Cash Prize Card (`Monthly $100,000` Gold, `Weekly $30,000` Emerald Green, `Daily $6,000` Royal Blue) focused strictly on the Tier Kicker, Giant USD Cash Prize Number, Live `CountdownClock`, and solid Course Entry CTA button (removing stock photos, `SeedCommitmentBadge`, and `DrawTermsAccordion`).
- [x] **Task 3.2**: Update `frontend/src/components/draws/DrawsArena.tsx` to replace the old static 3-track visualizer with `<AdminMovingBeltStudio />` (visible only to Admins), render the 3 sleek `DrawCard` components (`Monthly`, `Weekly`, `Daily`), and render only the clean `Last 10 Cash Draw Winners` table inside `#hall-of-fame` (removing the duplicate `<ConcludedDrawsList />` photo card grid).
- [x] **Task 3.3**: Simplify `frontend/src/app/[locale]/raffle/page.tsx` to render only `<DrawsArena />` (removing `<Separator />`, `<RaffleArenaCmsContent />`, `<LegalShieldCmsSection />`, and `<WinnerKycCard />`).

---

## 5. Phase 4: Bilingual Localization & RTL/LTR Logical Verification

- [x] **Task 4.1**: Update `frontend/src/messages/ar.json` and `frontend/src/messages/en.json` with clean bilingual keys for the Admin Moving-Belt Studio, Typewriter status, Timeout controls, 3D Winner Card overlay, and sleek Cash Prize Cards.

---

## 6. Phase 5: Quality Verification, Negative Testing & Pre-Flight Clearance

- [x] **Task 5.1**: Add backend feature tests in `backend/tests/Feature/AdminMovingBeltDrawTest.php` verifying:
  - Non-admin / guest requests to `/belt-pool` and `/execute-live` return `401`/`403`.
  - `/belt-pool` returns `84` strictly unique `#KNZ-...` serials from the database with the winning serial exclusively at index `64` (never at start, center, or end).
  - `/execute-live` publishes the winner so `/api/v1/draws/concluded` immediately lists that winner at `#1` in the Last 10 Winners response while keeping all 3 active tier draws live in `/api/v1/draws/active`.
- [x] **Task 5.2**: Add `frontend/src/tests/AdminMovingBeltAndCleanRaffle.test.ts` and align existing source-assertion tests (`PublicDrawSeedCommitment.test.ts`, `DrawTracksAndMarketingUiInvariants.test.ts`, `NativeMobileShadcnUxInvariants.test.ts`, `PolymarketInteractiveDrawsInvariants.test.ts`) to verify the new clean `/[locale]/raffle` architecture with `0` regressions.

# Tasks: Admin-Only Moving-Belt Live Broadcast Studio, Typewriter DB Serial Reveal, 3D Flipping Winner Popup & Clean Raffle Arena (`028-admin-moving-belt-and-clean-raffle`)

**Input**: Design documents from `/specs/028-admin-moving-belt-and-clean-raffle/` (`spec.md`, `plan.md`, `checklist.md`) and `/docs/precode/028-admin-moving-belt-and-clean-raffle/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`)

---

## Phase 1: Foundational — Backend Unique DB Ticket Belt Pool & Live Draw Execution (`US1` & `US2`)

- [x] T001 [US1] Implement `buildBeltPool(Draw $draw, int $totalSlots = 84, int $landingIndex = 64): array` and `executeLiveDraw(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): array` in `backend/app/Services/Admin/DrawLifecycleService.php` to query real unique `#KNZ-...` ticket serials from `tickets`, place the pre-configured (or auto-selected) winning ticket exclusively at off-screen `LANDING_INDEX = 64`, and idempotently publish the concluded draw winner while keeping active tier draws (`status = 'active'`) live
- [x] T002 [US1] Add `beltPool(Request $request, string $drawId)` and `executeLive(Request $request, string $drawId)` controller actions in `backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php` and register `GET /api/v1/admin/draws/{drawId}/belt-pool` and `POST /api/v1/admin/draws/{drawId}/execute-live` inside the `admin.capability:manage_platform_settings` group in `backend/routes/api.php`
- [x] T003 [P] [US2] Update `concluded()` in `backend/app/Http/Controllers/DrawController.php` (ordering by latest `drawn_at DESC`), expose `country_code` alongside `governorate` in `backend/app/Http/Resources/DrawWinnerResource.php`, and sanitize `pointer_target_serial` in `backend/app/Http/Resources/DrawResource.php` so live-executed winners appear immediately at `#1` in the `Last 10 Cash Draw Winners` feed with their country flag

---

## Phase 2: User Story 1 & 2 — Admin-Only Single Moving-Belt Studio, Typewriter Reveal & 3D Winner Flip Overlay (`US1` & `US2`)

- [x] T004 [P] [US1] Expose `refreshConcluded` / `prependConcludedWinner` state updater in `frontend/src/hooks/useDraws.ts` so the `Last 10 Cash Draw Winners` table updates instantaneously when the Moving Belt finishes spinning
- [x] T005 [US1] Create `frontend/src/components/draws/AdminMovingBeltStudio.tsx` with strict `useAdminSession()` role gating (`returns null` for non-admins/guests), Single Belt 3-Tab Tier Switcher (`Daily $6,000` / `Weekly $30,000` / `Monthly $100,000`), Admin Spin Timeout controls (`8s`, `12s`, `15s`, `20s`, and custom seconds `3s`–`120s`), and Web Audio API sound synthesizer (typewriter clicks, mechanical card-crossing ticks, and winner fanfare + mute toggle)
- [x] T006 [US2] Implement the 3-Step Moving-Belt Animation & 3D Winner Card Overlay inside `frontend/src/components/draws/AdminMovingBeltStudio.tsx`:
  - **Idle**: Stationary belt (`0` speed) with `#KNZ-••••` masked serials on `1:1 moving belt.mp4` dark matte cards (`w-[136px] h-[128px]`, `flex-row-reverse`, varied inner radial glows in blue, purple, emerald, crimson, gold, Ticket Emblem in center, `#KNZ` serial at bottom)
  - **Step 1 (Typewriter Effect)**: Character-by-character reveal of `84` strictly unique real DB `#KNZ-...` serials with the winning ticket hidden deep off-screen to the left at `LANDING_INDEX = 64`
  - **Step 2 (Moving Belt Roll)**: `requestAnimationFrame` Left-to-Right (`→`) conveyor kinematics (`translate3d(+Xpx, 0, 0)`: slow start → fast roll → smooth deceleration over the Admin's chosen timeout) locking `LANDING_INDEX = 64` dead-center under the pointer (`▼` / `▲`)
  - **Step 3 (3D Flipping Celebratory Winner Card Overlay + Confetti Sprinkles + Auto-Publish)**: Burst celebratory sprinkles across the viewport, zoom and 3D-flip (`rotateY`) the winning card to the center of the screen showing Ticket Emblem + `#KNZ-...` Serial + Cash Prize (`$6,000` / `$30,000` / `$100,000 USD`) + Winner Masked Name & Country Flag, and publish the winner to `#1` in the `Last 10 Cash Draw Winners` table

---

## Phase 3: User Story 3 — Clean Public `/[locale]/raffle` Page & 3 Sleek Cash Prize Cards (`US3`)

- [x] T007 [P] [US3] Redesign `frontend/src/components/draws/DrawCard.tsx` into a sleek, photo-free Cash Prize Card (`Monthly $100,000` Gold, `Weekly $30,000` Emerald Green, `Daily $6,000` Royal Blue) focused strictly on the Tier Kicker, Giant USD Cash Prize Valuation, Live `CountdownClock`, and solid Course Entry CTA button (removing stock photos, `SeedCommitmentBadge`, and `DrawTermsAccordion`)
- [x] T008 [US3] Update `frontend/src/components/draws/DrawsArena.tsx` to mount `<AdminMovingBeltStudio />` (Admin-only), render the 3 sleek `DrawCard` items, and render only the `Last 10 Cash Draw Winners` table inside `#hall-of-fame` (removing the old static 3-track visualizer and removing the duplicate `<ConcludedDrawsList />` photo card grid)
- [x] T009 [P] [US3] Clean up `frontend/src/app/[locale]/raffle/page.tsx` to render only `<DrawsArena />` (removing `<Separator />`, `<RaffleArenaCmsContent />`, `<LegalShieldCmsSection />`, and `<WinnerKycCard />`)
- [x] T010 [P] [US3] Add bilingual translation keys for the Moving-Belt Studio, Typewriter phase, Timeout controls, and 3D Winner Card overlay in `frontend/src/messages/ar.json` and `frontend/src/messages/en.json`

---

## Phase 4: Verification & Full-Stack Invariant Tests

- [x] T011 [P] Create backend feature test suite `backend/tests/Feature/AdminMovingBeltDrawTest.php` verifying admin-only access (`401`/`403` for non-admins), `84` strictly unique database serials in `/belt-pool`, winning serial placement exclusively at `LANDING_INDEX = 64` (never at start, center, or end), and immediate `#1` winner publication in `/api/v1/draws/concluded` via `/execute-live` while preserving active tier draws in `/api/v1/draws/active`
- [x] T012 [P] Create frontend invariant & unit test suite `frontend/src/tests/AdminMovingBeltAndCleanRaffle.test.ts`, align existing source-assertion invariant tests (`PublicDrawSeedCommitment.test.ts`, `DrawTracksAndMarketingUiInvariants.test.ts`, `NativeMobileShadcnUxInvariants.test.ts`, `PolymarketInteractiveDrawsInvariants.test.ts`), and run full verification (`npx tsc --noEmit`, `npx tsx --test`, and `php artisan test`)

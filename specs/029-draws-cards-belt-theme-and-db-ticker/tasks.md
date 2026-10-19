# Tasks: Database-Driven News Belt, Restored 4-Tier Rich Draw Cards, Dual-Theme Moving Belt Studio, Streamlined Dark Winner Popup & Admin Draw Controls (`029-draws-cards-belt-theme-and-db-ticker`)

**Input**: Design documents from `/specs/029-draws-cards-belt-theme-and-db-ticker/` (`spec.md`, `plan.md`, `checklist.md`) and `/docs/precode/029-draws-cards-belt-theme-and-db-ticker/` (`01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`)

**Active Stage Skills & Security Guards**:
- **Database Stage (`Phase 1`)**: [`/database`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/database/SKILL.md) + [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md)
- **Backend & Security Stage (`Phase 2`)**: [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md) + [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md) + [`/backend-identity`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-identity/SKILL.md) + [`/pest-security-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md)
- **Frontend UI & RTL Stage (`Phase 3`–`Phase 6`)**: [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md) + [`/muaz-skill`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/muaz-skill/SKILL.md) + [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)
- **Verification & Test Stage (`Phase 7`)**: [`/test-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/test-guard/SKILL.md) + [`/pest-security-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md) + [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md)

---

## Phase 1: Database Migration, Model & Seeder (`US2` & `US5` — Skills: `/database`, `/backend-data`)

- [x] T001 [US5] [`/database`, `/backend-data`] Create reversible migration `backend/database/migrations/2026_10_19_000001_add_belt_spin_seconds_to_draw_winners_table.php` adding `belt_spin_seconds` (`unsignedSmallInteger`, default `12`) to `draw_winners` with `Schema::hasColumn` guards
- [x] T002 [P] [US5] [`/database`, `/laravel-mastery`] Update `backend/app/Models/DrawWinner.php` to add `'belt_spin_seconds'` to `$fillable` and `'belt_spin_seconds' => 'integer'` to `$casts`
- [x] T003 [P] [US2] [`/backend-data`] Update `backend/database/seeders/PromotionalDrawSeeder.php` to seed an active `hourly` draw (`$100 USD`, `valuation_usd_cents = 10000`, `image_url = '/images/prizes/iphone16.svg'`) alongside `monthly`, `weekly`, and `daily`

---

## Phase 2: Backend Draw Lifecycle, Belt Pool, Locale Resource & Activity Feed API (`US1`, `US2` & `US5` — Skills: `/laravel-mastery`, `/backend-api`, `/backend-identity`, `/pest-security-guard`)

- [x] T004 [P] [US5] [`/laravel-mastery`, `/backend-api`] Update `backend/app/Http/Requests/Admin/UpdateWinnerMetadataRequest.php` to validate `'belt_spin_seconds' => ['sometimes', 'nullable', 'integer', 'min:3', 'max:120']`
- [x] T005 [P] [US5] [`/laravel-mastery`, `/backend-api`] Update `backend/app/Http/Requests/Admin/UpdateDrawRequest.php` to include `'weekly'` in `Rule::in(['hourly', 'daily', 'weekly', 'monthly'])`
- [x] T006 [US5] [`/laravel-mastery`, `/backend-identity`, `/pest-security-guard`] Update `backend/app/Services/Admin/DrawLifecycleService.php` to make `buildBeltPool()` side-effect-free on `GET` while returning `winner.belt_spin_seconds` (relying on `Draw::findOrFailByIdOrAlias()` for `draw-hourly-active`), persist `belt_spin_seconds` in `updateWinnerMetadata()` and `executeLiveDraw()`, allow `starts_at`/`ends_at` updates on `active` and `locked` draws in `update()` (preserving `Invariant D4` `409` on non-active draws), and call `Cache::forget('knzin_activity_feed')`
- [x] T007 [P] [US5] [`/backend-api`] Update `backend/app/Http/Resources/Admin/AdminDrawResource.php` to expose `'belt_spin_seconds' => (int) ($this->winner->belt_spin_seconds ?? 12)` inside `'winner'`
- [x] T008 [P] [US2] [`/backend-api`, `/backend-identity`] Update `backend/app/Http/Resources/DrawResource.php` to read `$request->header('X-Locale')` first, format `prize.display_iqd_label` as USD-only (`$100,000 USD`, `$30,000 USD`, `$6,000 USD`, `$100 USD`), redact `pointer_target_serial` on active public draws, and provide a valid fallback `prize.image_url`
- [x] T009 [US1] [`/laravel-mastery`, `/pest-security-guard`] Update `backend/app/Http/Resources/ActivityEventResource.php` to dispatch `DrawWinner` and `Course` in `toArray()` and add `transformWinner(DrawWinner $winner): array` (`evt_drw_` ID via `hash('sha256', ...)`) and `transformCourse(Course $course): array` (`evt_blt_` ID via `hash('sha256', ...)` using `bundle_promotional_tickets`) alongside strictly non-PII `transformOrder(Order $order): array` (`evt_ord_` ID)
- [x] T010 [US1] [`/laravel-mastery`, `/backend-data`, `/pest-security-guard`] Update `backend/app/Http/Controllers/ActivityController.php` to query real completed `orders` (eager-loading `items.course` to prevent N+1), concluded `draw_winners` on published draws (`whereHas('draw', fn ($q) => $q->where('is_published', true))`), active/upcoming published `draws` (`Draw::published()`), and active `courses` (`where('is_active', true)`), ignoring default `ticker-1..3` CMS announcements
- [x] T011 [P] [US1] [`/laravel-mastery`, `/backend-data`] Update `backend/app/Services/OrderService.php` to call `Cache::forget('knzin_activity_feed')` inside `fulfillOrder()` when an order transitions to `completed`

---

## Phase 3: Frontend Locale Header & Database-Driven News Belt (`US1` & `US2` — Skills: `/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)

- [x] T012 [P] [US2] [`/muaz-skill`, `/rtl-logical-guard`] Update `frontend/src/lib/api-client.ts` to send `'X-Locale': locale` alongside `'Accept-Language': locale` on every API request
- [x] T013 [P] [US1] [`/muaz-skill`] Update `frontend/src/hooks/useActivityFeed.ts` to set `initialDataUpdatedAt: 0` and `staleTime: 15_000` so React Query fetches `/api/v1/activity/recent` immediately on mount
- [x] T014 [US1] [`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`] Update `frontend/src/components/layout/ActivityTicker.tsx` to render `data?.events` directly from `/api/v1/activity/recent` without overriding them with default `ticker-1..3` CMS items

---

## Phase 4: Frontend Restored 4-Tier Rich Draw Cards on `/[locale]/draws` (`US2` — Skills: `/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)

- [x] T015 [US2] [`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`] Restore `frontend/src/components/draws/DrawCard.tsx` (`commit 2544da8` design with `16:10` `next/image` hero header, dark gradient overlay, top borderless tier/trust badges, bottom floating USD-only valuation badge, localized title, 2-line prize description, `CountdownClock` / `PulsatingLockBadge`, `SeedCommitmentBadge`, solid `min-h-11` `Browse Courses to Get Draw Tickets` button, and `DrawTermsAccordion`)
- [x] T016 [P] [US2] [`/rtl-logical-guard`] Update `frontend/src/data/mock-draws.ts` to provide all 4 active tiers (`monthly` `$100,000`, `weekly` `$30,000`, `daily` `$6,000`, `hourly` `$100`) with USD-only labels and valid prize images for `/ar` and `/en`
- [x] T017 [US2] [`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`] Update `frontend/src/components/draws/DrawsArena.tsx` to set `TIER_ORDER = ['monthly', 'weekly', 'daily', 'hourly']` inside the `flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6` container while keeping only the Last 10 Winners table below

---

## Phase 5: Frontend Dual-Theme Admin Moving-Belt Studio & Streamlined Dark Winner Popup (`US3` & `US4` — Skills: `/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)

- [x] T018 [US3] [`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`] Update `frontend/src/components/draws/AdminMovingBeltStudio.tsx` to apply Light & Dark Mode theme classes (`bg-surface dark:bg-[#0b0e18]`, `bg-surface-secondary dark:bg-[#131829]`, `bg-slate-100 dark:bg-[#0e101c]`, `bg-white dark:bg-[#151828]`) and remove `glow.radialBg` and `glow.bottomBorder` from every ticket card on the conveyor belt
- [x] T019 [US3] [`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`] Update `frontend/src/components/draws/AdminMovingBeltStudio.tsx` header and controls to remove the `"ADMIN-ONLY LIVE BROADCAST STUDIO"` badge and pulsing red dot, shorten the title to `"Live Programmatic Cash Draw $X,XXX USD"` / `"السحب النقدي البرمجي المباشر $X,XXX USD"`, add `Hourly $100` (`الساعي $100`) as the 4th tier tab, remove `Belt Spin Timeout` and `Configure Winner` from `/draws` (reading `spinDurationSec` from `poolData.winner.belt_spin_seconds ?? 12`), keep only `Tick Audio On` and `Start Live Draw / Spin Again`, and remove the status/needle row above the belt
- [x] T020 [US4] [`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`] Update the 3D Winner Ticket Popup (`winner-3d-flip-card` in `frontend/src/components/draws/AdminMovingBeltStudio.tsx`) to remain dark (`bg-[#131726] text-white`) in both Light and Dark Mode, remove outer/cup glowing shadows and inner radial gradient background, remove `"LIVE DRAW WINNER LOCKED!"`, winner name/flag row, green auto-publish text, and `"Spin Again"` button, and keep only Trophy Cup, Winning Ticket Serial (`#KNZ-...`), Cash Prize Amount (`$X,XXX USD`), and `Close & View Table` button

---

## Phase 6: Frontend Admin Dashboard (`/admin/draws/[id]`) Spin Timer & Schedule Date Controls (`US5` — Skills: `/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)

- [x] T021 [P] [US5] [`/muaz-skill`] Update `frontend/src/types/admin.ts` and `frontend/src/hooks/admin/useAdminDraws.ts` to add `'weekly'` to `tier` unions and add `belt_spin_seconds?: number | null` to `DrawRecord['winner']` and `UpdateWinnerMetadataPayload`
- [x] T022 [US5] [`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`] Update `frontend/src/components/admin/WinnerMetadataForm.tsx` to add the `Belt Spin Timeout (sec)` control (`8s`, `12s`, `15s`, `20s` presets + custom `3–120s` numeric input) and invalidate `['admin', 'draws', draw.id, 'belt-pool']` on save
- [x] T023 [US5] [`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`] Update `frontend/src/components/admin/DrawForm.tsx` to unlock `starts_at` and `ends_at` date editing on active and locked draws (`const isScheduleLocked = isCompleted;`), add `weekly` (`Weekly / أسبوعي`) to the Tier `<select>`, and invalidate public `['draws']` queries on save

---

## Phase 7: Automated Security, Behavioral & Invariant Tests (`US1`–`US5` — Skills: `/test-guard`, `/pest-security-guard`, `/rtl-logical-guard`)

- [x] T024 [P] [`/test-guard`, `/pest-security-guard`] Update `backend/tests/Feature/AdminMovingBeltDrawTest.php` to verify `401`/`403` admin gates, `belt_spin_seconds` persistence on `PATCH /api/v1/admin/draws/{id}/winner`, side-effect-free readback on `GET /api/v1/admin/draws/{id}/belt-pool`, `draw-hourly-active` alias resolution, and active draw schedule editing (`starts_at`/`ends_at`)
- [x] T025 [P] [`/test-guard`, `/rtl-logical-guard`] Update `frontend/src/tests/AdminMovingBeltAndCleanRaffle.test.ts` (Test 5), `frontend/src/tests/DrawsCountdownInvariants.test.ts` (`MOCK_ACTIVE_DRAWS.length === 4`), and `frontend/src/tests/PublicDrawSeedCommitment.test.ts` (`SeedCommitmentBadge` & `DrawTermsAccordion` restored on `DrawCard.tsx`)
- [x] T026 [`/test-guard`, `/pest-security-guard`] Run backend test suite (`php artisan test`) and verify 100% pass across `ActivityApiTest` (including non-PII assertions), `PublicDrawVisibilityTest`, `AdminMovingBeltDrawTest`, `AdminDrawEditingBoundariesTest`, `DrawApiTest`, and `DrawTracksAndFinancialAnalyticsTest`
- [x] T027 [`/test-guard`, `/rtl-logical-guard`] Run frontend typecheck and unit test suite (`npx tsc --noEmit` and `npx vitest run`) and verify zero errors across `AdminMovingBeltAndCleanRaffle.test.ts`, `DrawsCountdownInvariants.test.ts`, `PublicDrawSeedCommitment.test.ts`, and `NativeMobileShadcnUxInvariants.test.ts`

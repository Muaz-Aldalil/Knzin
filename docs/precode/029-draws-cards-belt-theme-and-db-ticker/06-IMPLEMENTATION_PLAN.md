# 06 — Implementation Plan (`029-draws-cards-belt-theme-and-db-ticker`)

## 1. Stage-by-Stage Skill Governance & Security Matrix

| Stage / Phase | Assigned Skills | Core Engineering & Security Responsibilities |
| :--- | :--- | :--- |
| **Phase 1: Database Schema, Migration & Seeding** | [`/database`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/database/SKILL.md) + [`/backend-data`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-data/SKILL.md) | Reversible, idempotent Phase-1 Expand migration (`belt_spin_seconds SMALLINT UNSIGNED DEFAULT 12`), foreign-key indexed lookups, eager-loaded relations (`with(['items.course'])`, `with(['draw.prize', 'prize'])`), and 4-tier seeding (`monthly`, `weekly`, `daily`, `hourly`). |
| **Phase 2: Backend API, Services, Auth & Security** | [`/laravel-mastery`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/laravel-mastery/SKILL.md) + [`/backend-api`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-api/SKILL.md) + [`/backend-identity`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/backend-identity/SKILL.md) + [`/pest-security-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md) | FormRequest boundary validation (`UpdateWinnerMetadataRequest`, `UpdateDrawRequest`), server-side RBAC capability gate (`auth:sanctum` + `admin.capability:manage_platform_settings`), zero-PII activity serialization with `hash('sha256', ...)`, side-effect-free `GET /belt-pool`, transactional `DB::transaction()` + `lockForUpdate()`, and `pointer_target_serial` redaction on public active draws. |
| **Phase 3 & 4: Frontend News Belt, Locale Header & Restored 4-Tier Draw Cards** | [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md) + [`/muaz-skill`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/muaz-skill/SKILL.md) + [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md) | Immediate mount fetch (`initialDataUpdatedAt: 0`), `X-Locale` header propagation, restored `commit 2544da8` `DrawCard.tsx` (`16:10` hero image, USD-only badge, timer, `SeedCommitmentBadge`, `DrawTermsAccordion`), 4-tier `lg:grid-cols-3` grid preserving mobile `snap-x snap-mandatory`, `min-h-11` tap targets, and 100% CSS Logical Properties. |
| **Phase 5 & 6: Frontend Dual-Theme Moving-Belt Studio, Dark Winner Popup & Admin Forms** | [`/impeccable`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/impeccable/SKILL.md) (`craft-floor.md`) + [`/muaz-skill`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/muaz-skill/SKILL.md) (`L3 SENSITIVE`) + [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md) | Light & Dark Mode studio adaptation (`bg-surface dark:bg-[#0b0e18]`), flat glow-free ticket cards on the belt, 4 tier tabs, shortened title, streamlined dark (`#131726`) Winner Popup without zero-offset halo shadows or radial gradients, client-side Admin gate (`useAdminSession()`), and `/admin/draws/[id]` spin timer + unlocked schedule date inputs. |
| **Phase 7: Security, Architectural & Behavioral Test Verification** | [`/test-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/test-guard/SKILL.md) + [`/pest-security-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/pest-security-guard/SKILL.md) + [`/rtl-logical-guard`](file:///d:/Work%20Projects/Knzin%20Project/.agents/skills/rtl-logical-guard/SKILL.md) | Real database behavioral tests (`RefreshDatabase`, zero mocked Eloquent models), `401`/`403` admin access tests, non-PII assertions, `Invariant D4` boundary verification, `npx tsc --noEmit`, and `npx vitest run`. |

---

## 2. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Database & Seeder<br/>(/database + /backend-data)"] --> P2["Phase 2: Backend API & Security<br/>(/laravel-mastery + /backend-api + /backend-identity + /pest-security-guard)"]
    P2 --> P3["Phase 3 & 4: News Belt & 4-Tier Draw Cards<br/>(/impeccable + /muaz-skill + /rtl-logical-guard)"]
    P3 --> P4["Phase 5 & 6: Dual-Theme Studio, Winner Popup & Admin Forms<br/>(/impeccable + /muaz-skill + /rtl-logical-guard)"]
    P4 --> P5["Phase 7: Full-Stack Verification<br/>(/test-guard + /pest-security-guard)"]
```

---

## 3. Phase 1: Foundations, Database Schema & Initial Migrations (`/database` + `/backend-data`)

- [x] **Task 1.1 (`/database`, `/backend-data`)**: Create reversible migration `backend/database/migrations/2026_10_19_000001_add_belt_spin_seconds_to_draw_winners_table.php` adding `belt_spin_seconds` (`unsignedSmallInteger`, default `12`) to `draw_winners` with `Schema::hasColumn` guards in `up()` and `down()`.
- [x] **Task 1.2 (`/database`, `/laravel-mastery`)**: Update `backend/app/Models/DrawWinner.php` to include `'belt_spin_seconds'` in `$fillable` and `'belt_spin_seconds' => 'integer'` in `$casts`.
- [x] **Task 1.3 (`/backend-data`)**: Update `backend/database/seeders/PromotionalDrawSeeder.php` to seed an active `hourly` draw (`$100 USD`, `valuation_usd_cents = 10000`, `image_url = '/images/prizes/iphone16.svg'`) alongside `monthly`, `weekly`, and `daily`.

---

## 4. Phase 2: Core Domain Services, Auth Boundary & Input Validation (`/laravel-mastery` + `/backend-api` + `/backend-identity` + `/pest-security-guard`)

- [x] **Task 2.1 (`/laravel-mastery`, `/backend-api`)**: Update `backend/app/Http/Requests/Admin/UpdateWinnerMetadataRequest.php` (`belt_spin_seconds` validation `integer|min:3|max:120`) and `backend/app/Http/Requests/Admin/UpdateDrawRequest.php` (add `'weekly'` to allowed `tier` values).
- [x] **Task 2.2 (`/laravel-mastery`, `/backend-identity`, `/pest-security-guard`)**: Update `backend/app/Services/Admin/DrawLifecycleService.php` to make `buildBeltPool()` side-effect-free on `GET` (using an in-memory `DrawWinner` fallback when `$draw->winner` is null) while returning `winner.belt_spin_seconds`, persist `belt_spin_seconds` in `updateWinnerMetadata()` and `executeLiveDraw()`, allow `starts_at`/`ends_at` edits on `active`/`locked` draws in `update()` (preserving `Invariant D4` `409` on non-active draws), and call `Cache::forget('knzin_activity_feed')`.
- [x] **Task 2.3 (`/backend-api`, `/backend-identity`)**: Update `backend/app/Http/Resources/Admin/AdminDrawResource.php` (expose `winner.belt_spin_seconds`) and `backend/app/Http/Resources/DrawResource.php` (read `X-Locale` header first, format `display_iqd_label` as USD-only, redact `pointer_target_serial` on active public draws, and provide fallback prize `image_url`).
- [x] **Task 2.4 (`/laravel-mastery`, `/backend-data`, `/pest-security-guard`)**: Update `backend/app/Http/Controllers/ActivityController.php`, `backend/app/Http/Resources/ActivityEventResource.php`, and `backend/app/Services/OrderService.php` to query real completed `orders` (anonymous, zero PII, eager-loaded `items.course`), published concluded `draw_winners` (`transformWinner` with `evt_drw_` SHA-256 ID), published active/upcoming `draws`, and active `courses` (`Course::where('is_active', true)` via `transformCourse` with `evt_blt_` SHA-256 ID), busting `knzin_activity_feed` on order completion.

---

## 5. Phase 3: UI Shell, Layouts & Restored 4-Tier Draw Cards (`/impeccable` + `/muaz-skill` + `/rtl-logical-guard`)

- [x] **Task 3.1 (`/muaz-skill`, `/rtl-logical-guard`)**: Update `frontend/src/lib/api-client.ts` to send `X-Locale`, update `frontend/src/hooks/useActivityFeed.ts` (`initialDataUpdatedAt: 0`, `staleTime: 15_000`), and update `frontend/src/components/layout/ActivityTicker.tsx` to render live API events from `/api/v1/activity/recent` without being overwritten by default `ticker-1..3` CMS items.
- [x] **Task 3.2 (`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)**: Restore `frontend/src/components/draws/DrawCard.tsx` (`commit 2544da8` layout with `16:10` hero image, USD-only badge, title, 2-line description, `CountdownClock`, `SeedCommitmentBadge`, `min-h-11` CTA button, and `DrawTermsAccordion`).
- [x] **Task 3.3 (`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)**: Update `frontend/src/data/mock-draws.ts` and `frontend/src/components/draws/DrawsArena.tsx` to include all 4 tiers ordered `['monthly', 'weekly', 'daily', 'hourly']` inside the `lg:grid-cols-3` desktop grid (while preserving `snap-x snap-mandatory` on mobile).

---

## 6. Phase 4: Feature Integration, Moving-Belt Studio & Admin Forms (`/impeccable` + `/muaz-skill` + `/rtl-logical-guard`)

- [x] **Task 4.1 (`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)**: Update `frontend/src/components/draws/AdminMovingBeltStudio.tsx` for Light & Dark Mode support, flat glow-free ticket cards on the belt, shortened header title (`Live Programmatic Cash Draw $X,XXX USD`), 4 tier tabs (`Daily`, `Weekly`, `Monthly`, `Hourly`), removal of the top broadcast badge, removal of the status/needle row, removal of spin timeout & configure winner controls from `/draws`, and streamlined dark (`#131726`) Winner Popup containing only Trophy Cup, `#KNZ-...` serial, `$X,XXX USD` prize amount, and `Close & View Table`.
- [x] **Task 4.2 (`/impeccable`, `/muaz-skill`, `/rtl-logical-guard`)**: Update `frontend/src/types/admin.ts`, `frontend/src/hooks/admin/useAdminDraws.ts`, `frontend/src/components/admin/WinnerMetadataForm.tsx`, and `frontend/src/components/admin/DrawForm.tsx` to support `belt_spin_seconds` (`8s`, `12s`, `15s`, `20s` + custom `3–120s` input), `weekly` tier selection, unlocked `starts_at`/`ends_at` date inputs on active/locked draws, and public `['draws']` cache invalidation.

---

## 7. Phase 5: Quality Verification, Negative Testing & Pre-Flight Clearance (`/test-guard` + `/pest-security-guard`)

- [x] **Task 5.1 (`/test-guard`, `/pest-security-guard`)**: Update `backend/tests/Feature/AdminMovingBeltDrawTest.php` and run `php artisan test` across `ActivityApiTest`, `AdminMovingBeltDrawTest`, `AdminDrawEditingBoundariesTest`, `DrawApiTest`, `PublicDrawVisibilityTest`, and `DrawTracksAndFinancialAnalyticsTest`.
- [x] **Task 5.2 (`/test-guard`, `/rtl-logical-guard`)**: Update `frontend/src/tests/AdminMovingBeltAndCleanRaffle.test.ts`, `frontend/src/tests/DrawsCountdownInvariants.test.ts`, and `frontend/src/tests/PublicDrawSeedCommitment.test.ts`, then run `npx tsc --noEmit` and `npx vitest run`.

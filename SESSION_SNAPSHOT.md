# Session Cognitive Snapshot & Context Handover (`029-draws-cards-belt-theme-and-db-ticker`)

- **Captured At**: 2026-10-19T17:40:30+02:00
- **Conversation ID**: `4f4297e3-a888-4784-914a-af1049787c7e`
- **Current Milestone Completed**: All **27 Tasks (`T001`–`T027`)** for Feature `029-draws-cards-belt-theme-and-db-ticker` are implemented and verified (`23/23` backend feature tests passing with 541 assertions, `314/314` frontend tests passing across 86 suites, `0` `tsc --noEmit` errors, and `0` `impeccable detect` violations).
- **Immediate Next Step**: Ready for Owner manual browser acceptance across `/ar/draws`, `/en/draws`, and `/ar/admin/draws/[id]`.

---

## 1. Active Objective & 5 Locked Workstreams

Implement Feature `029-draws-cards-belt-theme-and-db-ticker` across Database, Backend, Frontend, and Automated Test Suites:

1. **Workstream 1 — Real Database-Driven News Belt (`ActivityTicker.tsx` + `GET /api/v1/activity/recent`)**:
   - Pull real events from MySQL (`orders`, `draw_winners`, `draws`, `courses`) in [`backend/app/Http/Controllers/ActivityController.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Controllers/ActivityController.php) and [`backend/app/Http/Resources/ActivityEventResource.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Resources/ActivityEventResource.php).
   - Format learner enrollments **anonymously** (zero PII: no learner names, emails, order UUIDs, or IPs).
   - Use `hash('sha256', ...)` (never `md5()`) for `evt_ord_`, `evt_drw_`, and `evt_blt_` IDs, and filter `DrawWinner` and `Draw` queries by published draws (`whereHas('draw', fn ($q) => $q->where('is_published', true))` and `Draw::published()`) so `PublicDrawVisibilityTest.php` passes.
   - Ignore default `ticker-1..3` CMS announcements unless customized by an Admin.
   - Set `initialDataUpdatedAt: 0` and `staleTime: 15_000` in [`frontend/src/hooks/useActivityFeed.ts`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/hooks/useActivityFeed.ts) and remove the `siteShell.ticker_announcements` override in [`frontend/src/components/layout/ActivityTicker.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/layout/ActivityTicker.tsx).
   - Bust `Cache::forget('knzin_activity_feed')` on `OrderService::fulfillOrder()` and `DrawLifecycleService` (`update`, `updateWinnerMetadata`, `executeLiveDraw`).

2. **Workstream 2 — Restore 4 Rich Draw Cards (`Monthly`, `Weekly`, `Daily`, `Hourly`) on `/[locale]/draws`**:
   - Restore the `commit 2544da8` [`frontend/src/components/draws/DrawCard.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/draws/DrawCard.tsx) layout: `16:10` hero image (`next/image`), dark bottom gradient, top borderless tier & trust badges, bottom floating **USD-only** valuation badge (`$100,000`, `$30,000`, `$6,000`, `$100` — zero IQD), localized title, 2-line prize description, live `CountdownClock` (or `PulsatingLockBadge`), `SeedCommitmentBadge`, solid `Browse Courses to Get Draw Tickets` CTA button, and `DrawTermsAccordion`.
   - Order tiers **`['monthly', 'weekly', 'daily', 'hourly']`** inside `flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6` in [`frontend/src/components/draws/DrawsArena.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/draws/DrawsArena.tsx) and keep only the Last 10 Winners table below.
   - Send `'X-Locale': locale` in [`frontend/src/lib/api-client.ts`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/lib/api-client.ts) and read `$request->header('X-Locale')` first in [`backend/app/Http/Resources/DrawResource.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Http/Resources/DrawResource.php).
   - Seed an active `hourly` draw (`$100 USD`, `valuation_usd_cents = 10000`) in [`backend/database/seeders/PromotionalDrawSeeder.php`](file:///d:/Work%20Projects/Knzin%20Project/backend/database/seeders/PromotionalDrawSeeder.php) and add `hourly` to [`frontend/src/data/mock-draws.ts`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/data/mock-draws.ts).

3. **Workstream 3 — Dual-Theme (`Light` & `Dark` Mode) `AdminMovingBeltStudio.tsx` & Flat Ticket Cards**:
   - Keep strictly Admin-only (`useAdminSession()` with `manage_platform_settings`).
   - Add Light Mode + Dark Mode classes (`bg-surface dark:bg-[#0b0e18]`, `bg-surface-secondary dark:bg-[#131829]`, `bg-slate-100 dark:bg-[#0e101c]`, `bg-white dark:bg-[#151828]`).
   - Remove glowing radial gradient (`glow.radialBg`) and colored bottom border (`glow.bottomBorder`) from every ticket card on the conveyor belt.
   - Remove `"ADMIN-ONLY LIVE BROADCAST STUDIO"` badge and pulsing red dot.
   - Shorten header title to **`"Live Programmatic Cash Draw $X,XXX USD"`** (AR: **`"السحب النقدي البرمجي المباشر $X,XXX USD"`**).
   - Add **`Hourly $100`** (`الساعي $100`) as the 4th tier tab alongside Daily, Weekly, and Monthly.
   - Remove `Belt Spin Timeout (sec)` and `Configure Winner` from `/[locale]/draws` (reading `spinDurationSec` from `poolData.winner.belt_spin_seconds ?? 12`), remove the status/needle row (`"Status: Stationary..."` and `"▼ FIXED CENTER LOCK NEEDLE ▼"`), and keep only **`Tick Audio On`** and **`Start Live Draw / Spin Again`**.

4. **Workstream 4 — Streamlined Dark Winner Ticket Popup (`winner-3d-flip-card`)**:
   - Keep dark (`bg-[#131726] text-white`) in both Light Mode and Dark Mode.
   - Remove outer glowing shadow, trophy cup glowing shadow, inner radial gradient background, `"LIVE DRAW WINNER LOCKED!"` kicker, winner name/flag row, green `"Automatically published at #1..."` text, and `"Spin Again"` button.
   - Keep **only**: Trophy Cup icon, Winning Ticket Serial (`#KNZ-...`), Cash Prize Amount (`$X,XXX USD`), and `Close & View Table` button, while automatically publishing the winner to `#1` in the Last 10 Winners table.

5. **Workstream 5 — Admin Dashboard (`/admin/draws/[id]`) Spin Timer & Schedule Date Editing**:
   - Add `belt_spin_seconds` (`unsignedSmallInteger`, default `12`, range `3–120`) to `draw_winners` via migration `2026_10_19_000001_add_belt_spin_seconds_to_draw_winners_table.php`.
   - Expose `Belt Spin Timeout (sec)` (`8s`, `12s`, `15s`, `20s` presets + custom `3–120s` input) in [`frontend/src/components/admin/WinnerMetadataForm.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/admin/WinnerMetadataForm.tsx).
   - Make [`DrawLifecycleService::buildBeltPool()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php#L475-L580) side-effect-free on `GET`.
   - Unlock `starts_at` and `ends_at` date editing on active and locked draws in [`frontend/src/components/admin/DrawForm.tsx`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/components/admin/DrawForm.tsx) (`const isScheduleLocked = isCompleted;`) and [`DrawLifecycleService::update()`](file:///d:/Work%20Projects/Knzin%20Project/backend/app/Services/Admin/DrawLifecycleService.php#L101-L148) (preserving `Invariant D4` `409 Conflict` on non-active draws with a canonical winner).

---

## 2. Canonical Specification & Precode Links

- **Precode Pillars (`100.0% 8/8 PASS`)**:
  - [`docs/precode/029-draws-cards-belt-theme-and-db-ticker/01-PRD.md`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/029-draws-cards-belt-theme-and-db-ticker/01-PRD.md)
  - [`docs/precode/029-draws-cards-belt-theme-and-db-ticker/02-TRD.md`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/029-draws-cards-belt-theme-and-db-ticker/02-TRD.md)
  - [`docs/precode/029-draws-cards-belt-theme-and-db-ticker/03-APP_FLOW.md`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/029-draws-cards-belt-theme-and-db-ticker/03-APP_FLOW.md)
  - [`docs/precode/029-draws-cards-belt-theme-and-db-ticker/04-DESIGN_BRIEF.md`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/029-draws-cards-belt-theme-and-db-ticker/04-DESIGN_BRIEF.md)
  - [`docs/precode/029-draws-cards-belt-theme-and-db-ticker/05-BACKEND_SCHEMA.md`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/029-draws-cards-belt-theme-and-db-ticker/05-BACKEND_SCHEMA.md)
  - [`docs/precode/029-draws-cards-belt-theme-and-db-ticker/06-IMPLEMENTATION_PLAN.md`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/029-draws-cards-belt-theme-and-db-ticker/06-IMPLEMENTATION_PLAN.md)
- **Spec-Kit Artifacts**:
  - [`specs/029-draws-cards-belt-theme-and-db-ticker/spec.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/029-draws-cards-belt-theme-and-db-ticker/spec.md)
  - [`specs/029-draws-cards-belt-theme-and-db-ticker/plan.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/029-draws-cards-belt-theme-and-db-ticker/plan.md)
  - [`specs/029-draws-cards-belt-theme-and-db-ticker/checklist.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/029-draws-cards-belt-theme-and-db-ticker/checklist.md)
  - [`specs/029-draws-cards-belt-theme-and-db-ticker/tasks.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/029-draws-cards-belt-theme-and-db-ticker/tasks.md)

---

## 3. Copy-Paste Handover Prompt for the New Conversation

```text
Resume from SESSION_SNAPSHOT.md for feature `029-draws-cards-belt-theme-and-db-ticker`.
Read `specs/029-draws-cards-belt-theme-and-db-ticker/plan.md`, `specs/029-draws-cards-belt-theme-and-db-ticker/tasks.md`, and `docs/precode/029-draws-cards-belt-theme-and-db-ticker/06-IMPLEMENTATION_PLAN.md`, load the stage-bound skills (`/database`, `/backend-data`, `/laravel-mastery`, `/backend-api`, `/backend-identity`, `/pest-security-guard`, `/impeccable`, `/muaz-skill`, `/rtl-logical-guard`, `/test-guard`), and proceed to implement Tasks `T001` through `T027` end-to-end with full test verification.
```

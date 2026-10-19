# Quality & Acceptance Checklist: Database-Driven News Belt, Restored 4-Tier Rich Draw Cards, Dual-Theme Moving Belt Studio, Streamlined Dark Winner Popup & Admin Draw Controls (`029-draws-cards-belt-theme-and-db-ticker`)

**Feature**: `029-draws-cards-belt-theme-and-db-ticker`  
**Spec Reference**: [`specs/029-draws-cards-belt-theme-and-db-ticker/spec.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/029-draws-cards-belt-theme-and-db-ticker/spec.md)

---

## 1. News Belt (`ActivityTicker` + `GET /api/v1/activity/recent`)
- [ ] `GET /api/v1/activity/recent` (`backend/app/Http/Controllers/ActivityController.php`) queries completed `orders` (with eager-loaded `items.course`), concluded `draw_winners` on published draws (`whereHas('draw', fn ($q) => $q->where('is_published', true))`), active/upcoming published `draws` (`Draw::published()`), and active `courses` (`where('is_active', true)` using `bundle_promotional_tickets`).
- [ ] Enrollment events remain 100% anonymous (zero learner names, emails, order UUIDs, or IP addresses) and event IDs strictly match `/^evt_(ord|drw|blt)_[a-f0-9]{12}$/` generated via `hash('sha256', ...)` (never `md5()`).
- [ ] Default CMS ticker placeholders (`ticker-1`, `ticker-2`, `ticker-3`) do not override real database events in `ActivityController.php` or `ActivityTicker.tsx`.
- [ ] `useActivityFeed.ts` uses `initialDataUpdatedAt: 0` and `staleTime: 15_000` so React Query fetches live database events immediately on mount.
- [ ] `Cache::forget('knzin_activity_feed')` fires on `OrderService::fulfillOrder()` and `DrawLifecycleService` (`update`, `updateWinnerMetadata`, `executeLiveDraw`).

## 2. Restored 4-Tier Rich Draw Cards (`DrawCard.tsx`, `DrawsArena.tsx`, `DrawResource.php`)
- [ ] `DrawCard.tsx` restores the `16:10` hero image (`next/image`), dark gradient overlay, top borderless tier & trust labels, floating bottom **USD-only** valuation badge (`$100,000`, `$30,000`, `$6,000`, `$100` — zero IQD), localized title, 2-line prize description, `CountdownClock` (or `PulsatingLockBadge`), `SeedCommitmentBadge`, solid course entry CTA, and `DrawTermsAccordion`.
- [ ] `DrawsArena.tsx` orders active tiers as `Monthly ($100,000) -> Weekly ($30,000) -> Daily ($6,000) -> Hourly ($100)` inside `flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6` and keeps only the Last 10 Winners table below.
- [ ] `api-client.ts` sends `X-Locale` on every request and `DrawResource.php` reads `X-Locale` first so `/en/draws` never leaks Arabic strings.
- [ ] `PromotionalDrawSeeder.php` and `mock-draws.ts` include all 4 active tiers (`monthly`, `weekly`, `daily`, `hourly`).

## 3. Dual-Theme Moving-Belt Studio & Flat Ticket Cards (`AdminMovingBeltStudio.tsx`)
- [ ] `AdminMovingBeltStudio.tsx` returns `null` for non-admin users and guests (`useAdminSession()`).
- [ ] Outer container, tier switcher, control bar, conveyor housing, and ticket cards support both **Light Mode** (`bg-surface`, `bg-white`, `text-content-primary`) and **Dark Mode** (`dark:bg-[#0b0e18]`, `dark:bg-[#151828]`, `dark:text-white`).
- [ ] Every ticket card on the conveyor belt has a flat matte surface and uniform border (`glow.radialBg` and `glow.bottomBorder` removed).
- [ ] Top `"ADMIN-ONLY LIVE BROADCAST STUDIO"` badge and pulsing red dot are removed.
- [ ] Header title reads **`"Live Programmatic Cash Draw $X,XXX USD"`** (EN) / **`"السحب النقدي البرمجي المباشر $X,XXX USD"`** (AR).
- [ ] Tier switcher includes all 4 tabs: `Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`, and `Hourly $100`.
- [ ] Control bar on `/[locale]/draws` keeps only **`Tick Audio On`** and **`Start Live Draw / Spin Again`** (`Belt Spin Timeout` and `Configure Winner` removed from `/draws`).
- [ ] Status bar row (`"Status: Stationary..."` and `"▼ FIXED CENTER LOCK NEEDLE ▼"`) is removed.

## 4. Streamlined Dark Winner Ticket Popup (`winner-3d-flip-card`)
- [ ] Popup card remains dark (`bg-[#131726] text-white`) in both Light Mode and Dark Mode.
- [ ] Outer glowing shadow, trophy cup glowing shadow, and inner radial gradient background are removed.
- [ ] `"LIVE DRAW WINNER LOCKED!"` kicker, winner name/flag row, green auto-publish notice, and `"Spin Again"` button are removed.
- [ ] Popup displays **only**: Trophy Cup icon, Winning Ticket Serial (`#KNZ-...`), Cash Prize Amount (`$X,XXX USD`), and `Close & View Table` button while automatically publishing the winner to `#1` in the Last 10 Winners table.

## 5. Admin Dashboard (`/admin/draws/[id]`) Spin Timer & Schedule Date Editing
- [ ] Migration `2026_10_19_000001_add_belt_spin_seconds_to_draw_winners_table.php` adds `belt_spin_seconds` (`unsignedSmallInteger`, default `12`) to `draw_winners`.
- [ ] `WinnerMetadataForm.tsx` renders `Belt Spin Timeout (sec)` presets (`8s`, `12s`, `15s`, `20s`) + custom `3–120s` input, persisted via `PATCH /api/v1/admin/draws/{id}/winner` and returned in `GET /api/v1/admin/draws/{id}/belt-pool`.
- [ ] `DrawLifecycleService::buildBeltPool()` performs zero DB writes on `GET`.
- [ ] `DrawForm.tsx` (`const isScheduleLocked = isCompleted;`) and `DrawLifecycleService::update()` allow editing `starts_at` and `ends_at` on `upcoming`, `active`, and `locked` draws while preserving `Invariant D4` (`409 Conflict`) on non-active draws with a canonical winner.

## 6. Automated Test Gates
- [ ] `php artisan test` passes (`ActivityApiTest`, `AdminMovingBeltDrawTest`, `AdminDrawEditingBoundariesTest`, `DrawApiTest`, `DrawTracksAndFinancialAnalyticsTest`).
- [ ] `npx tsc --noEmit` and `npx vitest run` pass with zero errors.

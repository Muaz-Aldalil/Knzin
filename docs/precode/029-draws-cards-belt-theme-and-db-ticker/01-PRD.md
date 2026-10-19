# 01 — Product Requirements Document (PRD): Database-Driven News Belt, Restored 4-Tier Rich Draw Cards, Dual-Theme Moving Belt Studio, Streamlined Dark Winner Popup & Admin Draw Controls (`029-draws-cards-belt-theme-and-db-ticker`)

## 1. Executive Summary & Core Value Proposition

KNZiN (`كَنزين`) is upgrading its Public & Admin Draws Arena (`/[locale]/draws` and `/[locale]/raffle`), Global Top News Belt (`ActivityTicker`), and Admin Draw Management Workspace (`/[locale]/admin/draws/[id]`) across five unified full-stack workstreams:

1. **Real Database-Driven News Belt (`ActivityTicker` + `GET /api/v1/activity/recent`)**:
   - The top marquee news belt (`ActivityTicker.tsx`) must pull real, live records directly from MySQL (`orders`, `draw_winners`, `draws`, `courses`) instead of getting stuck behind hardcoded CMS announcements (`ticker-1`, `ticker-2`, `ticker-3`) or a 2-minute client-side `FALLBACK_FEED_DATA` cache lock.
   - Completed learner enrollments are formatted **anonymously** (zero PII—no learner names, emails, or IP addresses exposed), concluded draw winners announce the winning `#KNZ-...` ticket serial and USD prize amount, active draws announce live countdown alerts, and backend cache invalidation (`Cache::forget('knzin_activity_feed')`) fires immediately when an order completes or a draw/winner is updated.
2. **Restored 4-Tier Rich Draw Cards (`Monthly`, `Weekly`, `Daily`, `Hourly`) on `/[locale]/draws`**:
   - Restore the historical rich `DrawCard.tsx` design (`commit 2544da8`) featuring a `16:10` prize hero image (`next/image`), dark gradient overlay, top borderless tier & verification kickers, floating bottom **USD-only** valuation badge (`$100,000`, `$30,000`, `$6,000`, `$100` — zero IQD), localized draw title, 2-line prize description, live `CountdownClock` (or `PulsatingLockBadge` within 5 minutes of lock), `SeedCommitmentBadge`, solid `Browse Courses to Get Draw Tickets` CTA button, and expandable `DrawTermsAccordion` legal terms.
   - Render all **4 active tiers** ordered **`Monthly ($100,000) -> Weekly ($30,000) -> Daily ($6,000) -> Hourly ($100)`** inside a **3-column desktop grid (`lg:grid-cols-3`)** where the 4th card wraps cleanly to row 2, followed only by the Last 10 Cash Draw Winners table.
   - Enforce strict locale header propagation (`X-Locale`) so `/en/draws` never leaks Arabic database strings.
3. **Dual-Theme (Light & Dark Mode) Admin Moving-Belt Studio & Flat Ticket Cards (`AdminMovingBeltStudio.tsx`)**:
   - Keep `AdminMovingBeltStudio` strictly **Admin-Only** (`useAdminSession()` with `manage_platform_settings`) on `/[locale]/draws`.
   - Adapt the studio container, tier switcher, control bar, conveyor housing, and belt ticket cards to support **Light Mode** as well as **Dark Mode** (fixing the dark-only hardcoded surface in Light Mode).
   - Remove the glowing radial gradient background (`glow.radialBg`) and colored bottom border (`glow.bottomBorder`) from every ticket card on the conveyor belt.
   - Remove the `"ADMIN-ONLY LIVE BROADCAST STUDIO"` top badge and pulsing red dot, shorten the title to **`"Live Programmatic Cash Draw $X,XXX USD"`** (AR: **`"السحب النقدي البرمجي المباشر $X,XXX USD"`**), add **`Hourly $100`** as a 4th tier tab alongside Daily, Weekly, and Monthly, remove the entire status/needle row (`"Status: Stationary..."` and `"▼ FIXED CENTER LOCK NEEDLE ▼"`), and keep only **`Tick Audio On`** and **`Start Live Draw / Spin Again`** in the studio control bar.
4. **Streamlined Dark Celebratory Winner Ticket Popup (`winner-3d-flip-card`)**:
   - Keep the 3D-flipping Winner Ticket Popup card intentionally dark (`bg-[#131726]`) in both Light Mode and Dark Mode.
   - Remove the outer glowing shadow, trophy cup glowing shadow, inner radial gradient background, `"LIVE DRAW WINNER LOCKED!"` kicker, winner name/flag row, green `"Automatically published at #1..."` text, and `"Spin Again"` button.
   - Keep **only** 4 elements inside the popup: **Trophy Cup icon**, **Winning Ticket Serial (`#KNZ-...`)**, **Cash Prize Amount (`$X,XXX USD`)**, and the **`Close & View Table`** button, while automatically publishing the winner to `#1` in the Last 10 Cash Draw Winners table.
5. **Admin Dashboard (`/admin/draws/[id]`) Spin Timer & Schedule Date Configuration**:
   - Move the **`Belt Spin Timeout (sec)`** control (`8s`, `12s`, `15s`, `20s` presets + custom `3–120s` input) to `WinnerMetadataForm.tsx` on `/[locale]/admin/draws/[id]`, persisted in MySQL `draw_winners.belt_spin_seconds`.
   - Make `GET /api/v1/admin/draws/{id}/belt-pool` side-effect-free (no DB writes on `GET`) and unlock `starts_at` and `ends_at` date editing on active and locked draws in `DrawForm.tsx` and `DrawLifecycleService::update()` so Admin date changes immediately update the public countdown timer on `/[locale]/draws`.

---

## 2. Target Personas & User Journeys

- **US-01 (Public Learner / Visitor Viewing the Live News Belt)**: As a learner or guest browsing `/ar` or `/en`, I want the top news belt (`ActivityTicker`) to display real completed course enrollments (anonymously), real concluded draw winners (`#KNZ-...`), active draw countdown alerts, and published courses from MySQL so the ticker reflects real platform activity.
- **US-02 (Public Learner / Visitor on `/[locale]/draws`)**: As a learner or guest visiting `/ar/draws` or `/en/draws`, I want to inspect all 4 active draw cards (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`, `Hourly $100`) with their hero image, USD-only prize badge, localized title and description, live countdown timer, seed commitment badge, course entry CTA, and legal terms accordion—followed by the Last 10 Winners table.
- **US-03 (Platform Administrator Operating the Moving-Belt Studio on `/[locale]/draws`)**: As an authenticated Admin viewing `/[locale]/draws` in either Light Mode or Dark Mode, I want a clean, theme-aware `Live Programmatic Cash Draw` studio with 4 tier tabs (`Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`, `Hourly $100`), flat glow-free ticket cards on the belt, `Tick Audio On`, and `Start Live Draw / Spin Again`—using the spin timeout configured in `/admin/draws/[id]`.
- **US-04 (Platform Administrator Viewing the Winner Ticket Popup)**: As an authenticated Admin completing a live spin on the belt, I want the dark 3D Winner Ticket Popup to display only the Trophy Cup, Winning Ticket Serial (`#KNZ-...`), Cash Prize Amount (`$X,XXX USD`), and `Close & View Table` button (with zero glowing shadows or inner radial gradients) while automatically publishing the winner to `#1` in the Last 10 Winners table.
- **US-05 (Platform Administrator Configuring Draw Dates & Spin Timer on `/[locale]/admin/draws/[id]`)**: As an authenticated Admin on `/[locale]/admin/draws/[id]`, I want to edit `starts_at` and `ends_at` on active/locked draws and save the `Belt Spin Timeout (sec)` (`8s`, `12s`, `15s`, `20s`, or `3–120s`) in `WinnerMetadataForm` so `/[locale]/draws` immediately reflects the updated countdown timer and belt spin duration.

---

## 3. Functional Requirements (`FR-001` – `FR-007`)

- **FR-001 (P0 — Real MySQL News Belt Pipeline & Immediate Cache Busting)**:
  - `GET /api/v1/activity/recent` (`backend/app/Http/Controllers/ActivityController.php` & `ActivityEventResource.php`) MUST query real completed `Order` records (with eager-loaded `items.course`, formatted anonymously with zero PII and ID `evt_ord_<12hex>` via `hash('sha256', ...)`), real `DrawWinner` records on published draws (`evt_drw_<12hex>`), active/upcoming published `Draw` records (`evt_drw_<12hex>`), and active `Course` records (`where('is_active', true)` using `bundle_promotional_tickets`, `evt_blt_<12hex>` when no live orders exist).
  - Default CMS ticker items (`ticker-1`, `ticker-2`, `ticker-3`) MUST be ignored unless customized by an Admin.
  - `OrderService::fulfillOrder()` and `DrawLifecycleService` (`update`, `updateWinnerMetadata`, `executeLiveDraw`) MUST call `Cache::forget('knzin_activity_feed')`.
  - `useActivityFeed.ts` MUST set `initialDataUpdatedAt: 0` and `staleTime: 15_000` so React Query fetches live API data immediately on mount.
- **FR-002 (P0 — Restored Rich `DrawCard.tsx` & 4-Tier `lg:grid-cols-3` Layout on `/[locale]/draws`)**:
  - `DrawCard.tsx` MUST restore the `commit 2544da8` structure: `16:10` hero image (`next/image`), dark gradient overlay, top borderless tier & trust badges, bottom floating **USD-only** valuation badge (`$100,000`, `$30,000`, `$6,000`, `$100`), localized title, 2-line prize description, `CountdownClock` (or `PulsatingLockBadge`), `SeedCommitmentBadge`, solid `Browse Courses to Get Draw Tickets` CTA button, and `DrawTermsAccordion`.
  - `DrawsArena.tsx` MUST order active tiers as **`['monthly', 'weekly', 'daily', 'hourly']`** inside a `sm:grid sm:grid-cols-2 lg:grid-cols-3` desktop grid (while preserving mobile `snap-x snap-mandatory`) and render only the Last 10 Winners table below.
- **FR-003 (P0 — Strict Locale Header Propagation & USD-Only Prize Serialization)**:
  - `frontend/src/lib/api-client.ts` MUST send `X-Locale` on every request, and `DrawResource.php` MUST prioritize `X-Locale` over `Accept-Language` so `/en/draws` never leaks Arabic strings and always formats `display_iqd_label` as USD-only (`$100,000 USD`, `$30,000 USD`, `$6,000 USD`, `$100 USD`).
  - `PromotionalDrawSeeder.php` and `mock-draws.ts` MUST include all 4 active tiers (`monthly`, `weekly`, `daily`, `hourly`).
- **FR-004 (P0 — Light & Dark Mode `AdminMovingBeltStudio` with Flat Ticket Cards & 4 Tier Tabs)**:
  - `AdminMovingBeltStudio.tsx` MUST remain strictly Admin-only (`if (!isAdmin) return null;`).
  - Outer container, tier switcher, control bar, conveyor housing, and belt ticket cards MUST use theme-aware Light/Dark Tailwind classes (`bg-surface dark:bg-[#0b0e18]`, `bg-white dark:bg-[#151828]`, etc.).
  - Belt ticket cards MUST remove `style={{ backgroundImage: glow.radialBg }}` and `${glow.bottomBorder}`.
  - Studio header MUST remove the `"ADMIN-ONLY LIVE BROADCAST STUDIO"` badge and pulsing red dot, render title **`"Live Programmatic Cash Draw $X,XXX USD"`** / **`"السحب النقدي البرمجي المباشر $X,XXX USD"`**, and provide 4 tier tabs (`Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`, `Hourly $100`).
  - Studio control bar on `/draws` MUST remove `Belt Spin Timeout (sec)` and `Configure Winner` and keep only **`Tick Audio On`** and **`Start Live Draw / Spin Again`**.
  - Studio MUST remove the entire status/needle bar row (`"Status: Stationary..."` and `"▼ FIXED CENTER LOCK NEEDLE ▼"`).
- **FR-005 (P0 — Streamlined Dark Winner Ticket Popup & Auto-Publish to `#1`)**:
  - The 3D Winner Ticket Popup (`winner-3d-flip-card`) MUST remain dark (`bg-[#131726] text-white`) in both Light Mode and Dark Mode.
  - It MUST remove the outer glowing shadow, trophy cup glowing shadow, inner radial gradient background, `"LIVE DRAW WINNER LOCKED!"` kicker, winner name/flag row, green `"Automatically published at #1..."` text, and `"Spin Again"` button.
  - It MUST display **only**: Trophy Cup icon, Winning Ticket Serial (`#KNZ-...`), Cash Prize Amount (`$X,XXX USD`), and the `Close & View Table` button, while automatically publishing the winner to `#1` in the Last 10 Winners table.
- **FR-006 (P0 — Persistent `belt_spin_seconds` in MySQL & `/admin/draws/[id]` Winner Form)**:
  - Add `belt_spin_seconds` (`unsignedSmallInteger`, default `12`, range `3–120`) to `draw_winners` via migration, validate in `UpdateWinnerMetadataRequest.php`, persist in `DrawLifecycleService::updateWinnerMetadata()`, expose in `AdminDrawResource.php` and `GET /api/v1/admin/draws/{id}/belt-pool`, and render preset buttons (`8s`, `12s`, `15s`, `20s`) + custom `3–120s` input in `WinnerMetadataForm.tsx`.
- **FR-007 (P0 — Side-Effect-Free `GET /belt-pool` & Active Draw Schedule Date Editing on `/admin/draws/[id]`)**:
  - `DrawLifecycleService::buildBeltPool()` MUST NOT write to `draw_winners` during a `GET` request.
  - `DrawForm.tsx` (`const isScheduleLocked = isCompleted;`) and `DrawLifecycleService::update()` MUST allow the Admin to edit `starts_at` and `ends_at` on `upcoming`, `active`, and `locked` draws while preserving `Invariant D4` (`409 Conflict`) when a canonical winner exists on a non-active draw (`status === 'completed'` or `'upcoming'`).

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### User Story 1 — Real MySQL News Belt Without PII or Mock Lock (Priority: P0)
- **Given** completed orders, concluded draw winners, active draws, and published courses in MySQL,
- **When** a visitor loads `/ar` or `/en` (or when an order completes / a winner is executed),
- **Then** `useActivityFeed` immediately fetches `GET /api/v1/activity/recent` on mount (`initialDataUpdatedAt: 0`) and `ActivityTicker` scrolls real database events with anonymous learner enrollment text (zero PII) and real `#KNZ-...` winner announcements.

### User Story 2 — 4 Restored Draw Cards (`Monthly`, `Weekly`, `Daily`, `Hourly`) in `lg:grid-cols-3` (Priority: P0)
- **Given** a visitor loading `/ar/draws` or `/en/draws`,
- **When** the Active Draws grid renders,
- **Then** 4 rich `DrawCard` components appear in order `Monthly ($100,000) -> Weekly ($30,000) -> Daily ($6,000) -> Hourly ($100)` across a 3-column desktop grid (`lg:grid-cols-3`), each displaying its 16:10 prize image, USD-only badge, localized title and 2-line description (zero Arabic leakage on `/en/draws`), live `CountdownClock`, `SeedCommitmentBadge`, course entry CTA button, and `DrawTermsAccordion`.

### User Story 3 — Dual-Theme Admin Moving-Belt Studio with Flat Ticket Cards & 4 Tiers (Priority: P0)
- **Given** an authenticated Admin (`manage_platform_settings`) viewing `/ar/draws` or `/en/draws` in Light Mode or Dark Mode,
- **When** the `AdminMovingBeltStudio` renders at the top of the page,
- **Then** the studio adapts cleanly to Light Mode (`bg-surface`, `bg-white` flat ticket cards) and Dark Mode (`dark:bg-[#0b0e18]`, `dark:bg-[#151828]` flat ticket cards) with zero glowing radial gradients or colored bottom borders on belt tickets, no `"ADMIN-ONLY LIVE BROADCAST STUDIO"` badge, no status/needle row, 4 tier tabs (`Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`, `Hourly $100`), and only `Tick Audio On` and `Start Live Draw / Spin Again` controls.

### User Story 4 — Streamlined Dark Winner Ticket Popup & Auto-Publish to `#1` (Priority: P0)
- **Given** an Admin running a live draw spin on `AdminMovingBeltStudio`,
- **When** the conveyor belt decelerates and stops on the winning ticket at `LANDING_INDEX = 64`,
- **Then** the dark (`#131726`) Winner Ticket Popup flips open without outer/cup glowing shadows or inner radial gradients, showing only the Trophy Cup, Winning Ticket Serial (`#KNZ-...`), Cash Prize Amount (`$X,XXX USD`), and `Close & View Table` button, while automatically publishing the winner to `#1` in the Last 10 Winners table below.

### User Story 5 — Admin Dashboard (`/admin/draws/[id]`) Spin Timer & Schedule Date Editing (Priority: P0)
- **Given** an authenticated Admin on `/[locale]/admin/draws/[id]` for an active draw,
- **When** the Admin updates `starts_at` / `ends_at` in `DrawForm` and sets `Belt Spin Timeout (sec)` (e.g., `15s`) in `WinnerMetadataForm`,
- **Then** `PATCH /api/v1/admin/draws/{id}` updates the draw schedule (`200 OK`) and `PATCH /api/v1/admin/draws/{id}/winner` saves `belt_spin_seconds = 15` in `draw_winners`, immediately updating the public countdown timer and moving belt spin duration on `/[locale]/draws`.

---

## 5. Explicitly Out of Scope

- Changing the Home page `HeroGrandPrizeCountdown.tsx` 3-major-draw rotation (`Monthly`, `Weekly`, `Daily`).
- Re-introducing `<ConcludedDrawsList />` photo cards below the Last 10 Winners table on `/[locale]/draws`.
- Exposing learner names, emails, or IP addresses in `GET /api/v1/activity/recent`.

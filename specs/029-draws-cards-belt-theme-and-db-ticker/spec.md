# Feature Specification: Database-Driven News Belt, Restored 4-Tier Rich Draw Cards, Dual-Theme Moving Belt Studio, Streamlined Dark Winner Popup & Admin Draw Controls (`029-draws-cards-belt-theme-and-db-ticker`)

**Feature Branch**: `029-draws-cards-belt-theme-and-db-ticker`  
**Created**: 2026-10-19  
**Status**: Approved & Clarified (0 Open Ambiguities)  
**Input**: Full-Stack Implementation Plan & Precode Pillars (`docs/precode/029-draws-cards-belt-theme-and-db-ticker/`)

---

## 1. Summary

This specification defines five interconnected product and full-stack upgrades across the KNZiN platform:
1. **Real Database-Driven News Belt (`ActivityTicker`)**: Pulls live events from MySQL (`orders`, `draw_winners`, `draws`, `courses`) immediately on mount, formats learner enrollments anonymously (zero PII), ignores default `ticker-1..3` CMS placeholders unless customized by an Admin, and busts the backend cache immediately when orders complete or draw/winner records change.
2. **Restored 4-Tier Rich Draw Cards (`Monthly`, `Weekly`, `Daily`, `Hourly`) on `/[locale]/draws`**: Restores the historical rich `DrawCard` design (`commit 2544da8`) with a `16:10` prize hero image, floating **USD-only** valuation badge (`$100,000`, `$30,000`, `$6,000`, `$100`), localized title, 2-line prize description, live `CountdownClock`, `SeedCommitmentBadge`, solid course entry CTA, and `DrawTermsAccordion` legal terms—ordered **`Monthly -> Weekly -> Daily -> Hourly`** in a **3-column desktop grid (`lg:grid-cols-3`)** with strict English/Arabic locale isolation.
3. **Dual-Theme (Light & Dark Mode) Admin Moving-Belt Studio with Flat Ticket Cards (`AdminMovingBeltStudio`)**: Keeps the studio strictly Admin-only on `/[locale]/draws`, adapts its outer container, tier switcher, control bar, conveyor housing, and ticket cards to support both **Light Mode** and **Dark Mode**, removes the radial gradient glow and colored bottom border from every belt ticket card, removes the `"ADMIN-ONLY LIVE BROADCAST STUDIO"` badge and pulsing red dot, shortens the title to **`"Live Programmatic Cash Draw $X,XXX USD"`** (AR: **`"السحب النقدي البرمجي المباشر $X,XXX USD"`**), adds **`Hourly $100`** as a 4th tier tab, removes the status/needle row (`"Status: Stationary..."` and `"▼ FIXED CENTER LOCK NEEDLE ▼"`), and keeps only **`Tick Audio On`** and **`Start Live Draw / Spin Again`** on `/[locale]/draws`.
4. **Streamlined Dark Celebratory Winner Ticket Popup (`winner-3d-flip-card`)**: Keeps the popup card dark (`#131726`) in both Light and Dark Mode, removes the outer glowing shadow, trophy cup glowing shadow, inner radial gradient background, `"LIVE DRAW WINNER LOCKED!"` kicker, winner name/flag row, green `"Automatically published at #1..."` text, and `"Spin Again"` button—keeping **only** the Trophy Cup, Winning Ticket Serial (`#KNZ-...`), Cash Prize Amount (`$X,XXX USD`), and `Close & View Table` button while automatically publishing the winner to `#1` in the Last 10 Winners table.
5. **Admin Dashboard (`/admin/draws/[id]`) Spin Timer & Schedule Date Configuration**: Moves the **`Belt Spin Timeout (sec)`** control (`8s`, `12s`, `15s`, `20s` presets + custom `3–120s` input) to `/[locale]/admin/draws/[id]` backed by `draw_winners.belt_spin_seconds` in MySQL, makes `GET /api/v1/admin/draws/{id}/belt-pool` side-effect-free, and unlocks `starts_at` and `ends_at` date editing on active and locked draws in `/[locale]/admin/draws/[id]`.

---

## 2. User Scenarios & Testing

### User Story 1 — Real MySQL News Belt Without PII or Mock Lock (Priority: P0)
- **Acceptance Scenarios**:
  1. **Given** completed orders, concluded draw winners, active draws, and published courses in MySQL, **When** a visitor mounts any page with `ActivityTicker`, **Then** `useActivityFeed` immediately fetches `GET /api/v1/activity/recent` (`initialDataUpdatedAt: 0`) and renders real database events without waiting 2 minutes for mock data to expire.
  2. **Given** a completed order in MySQL, **When** `GET /api/v1/activity/recent` serializes enrollment events, **Then** the text is strictly anonymous (zero learner name, email, order UUID, or IP address) and uses event ID `evt_ord_<12hex>`.
  3. **Given** default `siteShell.ticker_announcements` (`ticker-1`, `ticker-2`, `ticker-3`), **When** `ActivityTicker` renders, **Then** those default placeholders do not override real database events from `/api/v1/activity/recent`.

### User Story 2 — Restored 4-Tier Rich Draw Cards on `/[locale]/draws` (Priority: P0)
- **Acceptance Scenarios**:
  1. **Given** a visitor loading `/ar/draws` or `/en/draws`, **When** the Active Draws grid renders, **Then** 4 rich `DrawCard` items appear in order **`Monthly ($100,000) -> Weekly ($30,000) -> Daily ($6,000) -> Hourly ($100)`** inside a `lg:grid-cols-3` desktop grid.
  2. **Given** each rendered `DrawCard`, **When** inspected, **Then** it displays the `16:10` hero image (`next/image`), floating USD-only valuation badge (`$100,000`, `$30,000`, `$6,000`, `$100`), localized draw title, 2-line prize description, live `CountdownClock`, `SeedCommitmentBadge`, solid `Browse Courses to Get Draw Tickets` button, and expandable `DrawTermsAccordion`.
  3. **Given** a visitor on `/en/draws`, **When** `GET /api/v1/draws/active` is requested with `X-Locale: en`, **Then** all card titles, descriptions, and prize labels render in English with USD-only formatting (zero Arabic or IQD leakage).

### User Story 3 — Dual-Theme Admin Moving-Belt Studio & Flat Ticket Cards (Priority: P0)
- **Acceptance Scenarios**:
  1. **Given** an authenticated Admin viewing `/[locale]/draws` in Light Mode or Dark Mode, **When** `AdminMovingBeltStudio` renders, **Then** its outer card, tier switcher, control bar, conveyor housing, and ticket cards adapt cleanly to Light Mode and Dark Mode.
  2. **Given** the 84 ticket cards on the conveyor belt, **When** rendered, **Then** every ticket card has a flat matte background and uniform border with zero radial gradient background glow and zero colored bottom border.
  3. **Given** the studio header and controls on `/[locale]/draws`, **When** rendered, **Then** the `"ADMIN-ONLY LIVE BROADCAST STUDIO"` badge, pulsing red dot, `Belt Spin Timeout (sec)` controls, `Configure Winner` link, and `"Status: Stationary... / ▼ FIXED CENTER LOCK NEEDLE ▼"` row are removed, the title reads **`"Live Programmatic Cash Draw $X,XXX USD"`** (AR: **`"السحب النقدي البرمجي المباشر $X,XXX USD"`**), 4 tier tabs (`Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`, `Hourly $100`) are selectable, and only **`Tick Audio On`** and **`Start Live Draw / Spin Again`** remain in the control bar.

### User Story 4 — Streamlined Dark Winner Ticket Popup & Auto-Publish to `#1` (Priority: P0)
- **Acceptance Scenarios**:
  1. **Given** an Admin running a live draw spin on `AdminMovingBeltStudio`, **When** the belt stops on the winning ticket at `LANDING_INDEX = 64`, **Then** the 3D Winner Ticket Popup (`winner-3d-flip-card`) opens with a dark matte surface (`#131726`) in both Light and Dark Mode, with zero outer glowing shadow, zero trophy cup glowing shadow, and zero inner radial gradient background.
  2. **Given** the open Winner Ticket Popup, **When** inspected, **Then** it contains **only** the Trophy Cup icon, Winning Ticket Serial (`#KNZ-...`), Cash Prize Amount (`$X,XXX USD`), and `Close & View Table` button (with `"LIVE DRAW WINNER LOCKED!"`, winner name/flag row, green auto-publish notice, and `"Spin Again"` button removed), while automatically publishing the winner to `#1` in the Last 10 Winners table below.

### User Story 5 — Admin Dashboard (`/admin/draws/[id]`) Spin Timer & Schedule Date Editing (Priority: P0)
- **Acceptance Scenarios**:
  1. **Given** an Admin on `/[locale]/admin/draws/[id]`, **When** the Admin sets `Belt Spin Timeout (sec)` (`8s`, `12s`, `15s`, `20s`, or custom `3–120s`) in `WinnerMetadataForm` and saves, **Then** `PATCH /api/v1/admin/draws/{id}/winner` persists `belt_spin_seconds` in `draw_winners` and `GET /api/v1/admin/draws/{id}/belt-pool` returns `winner.belt_spin_seconds` for the studio belt on `/[locale]/draws`.
  2. **Given** an Admin on `/[locale]/admin/draws/[id]` for an `active` or `locked` draw, **When** the Admin edits `starts_at` or `ends_at` in `DrawForm` and saves, **Then** the date inputs are enabled in the UI, `PATCH /api/v1/admin/draws/{id}` succeeds (`200 OK`), and the updated countdown timer is immediately reflected on `/[locale]/draws`.

---

## 3. Functional Requirements (`FR-001` – `FR-007`)

- **FR-001**: `GET /api/v1/activity/recent`, `useActivityFeed.ts`, and `ActivityTicker.tsx` MUST serve real MySQL events (`orders`, `draw_winners`, `draws`, `courses`) immediately on mount (`initialDataUpdatedAt: 0`) with anonymous enrollment formatting (zero PII), ignoring default `ticker-1..3` announcements and busting `knzin_activity_feed` cache on order fulfillment and draw/winner updates.
- **FR-002**: `DrawCard.tsx` and `DrawsArena.tsx` MUST restore the rich `commit 2544da8` card layout (16:10 hero image, USD-only badge, title, 2-line description, `CountdownClock`, `SeedCommitmentBadge`, CTA button, `DrawTermsAccordion`) across all 4 tiers ordered `Monthly -> Weekly -> Daily -> Hourly` in a `lg:grid-cols-3` desktop grid.
- **FR-003**: `api-client.ts`, `DrawResource.php`, `PromotionalDrawSeeder.php`, and `mock-draws.ts` MUST enforce `X-Locale` header resolution, USD-only prize labels, and 4-tier active draw availability (`monthly`, `weekly`, `daily`, `hourly`).
- **FR-004**: `AdminMovingBeltStudio.tsx` MUST remain Admin-only, support Light Mode and Dark Mode surfaces, render flat belt ticket cards without radial glow or bottom border, display 4 tier tabs (`Daily`, `Weekly`, `Monthly`, `Hourly`), shorten the header title to `Live Programmatic Cash Draw $X,XXX USD`, remove the top broadcast badge, remove the status/needle row, and keep only `Tick Audio On` and `Start Live Draw / Spin Again` controls on `/[locale]/draws`.
- **FR-005**: The Winner Ticket Popup (`winner-3d-flip-card` in `AdminMovingBeltStudio.tsx`) MUST remain dark (`#131726`) in both Light and Dark Mode, remove outer/cup glow shadows and inner radial gradients, and display only the Trophy Cup, Winning Ticket Serial (`#KNZ-...`), Cash Prize Amount (`$X,XXX USD`), and `Close & View Table` button while auto-publishing the winner to `#1` in the Last 10 Winners table.
- **FR-006**: MySQL `draw_winners` MUST store `belt_spin_seconds` (`unsignedSmallInteger`, default `12`, validated `3..120`), editable via `WinnerMetadataForm.tsx` on `/[locale]/admin/draws/[id]` and returned in `AdminDrawResource` and `GET /api/v1/admin/draws/{id}/belt-pool`.
- **FR-007**: `DrawLifecycleService::buildBeltPool()` MUST be side-effect-free on `GET`, and `DrawForm.tsx` + `DrawLifecycleService::update()` MUST allow `starts_at` and `ends_at` updates on `upcoming`, `active`, and `locked` draws while preserving `Invariant D4` (`409 Conflict`) on non-active draws with a canonical winner.

---

## 4. Key Entities

- **`Draw` (`draws`)**: Represents an hourly, daily, weekly, or monthly promotional draw with `starts_at`, `ends_at`, `status`, and `tier`.
- **`Prize` (`prizes`)**: Represents the draw prize with `valuation_usd_cents`, `display_iqd_label` (serialized as USD-only), and `image_url`.
- **`DrawWinner` (`draw_winners`)**: Stores the pre-configured or concluded winner for a draw, including `winning_ticket_serial`, `selection_mode`, and `belt_spin_seconds` (`3–120`).
- **`ActivityEvent` (`ActivityEventResource`)**: Non-PII bilingual ticker item (`evt_ord_`, `evt_drw_`, `evt_blt_`) synthesized from `Order`, `DrawWinner`, `Draw`, or `Course`.

---

## 5. Success Criteria (`SC-001` – `SC-006`)

- **SC-001**: `GET /api/v1/activity/recent` returns real database events (`orders`, `draw_winners`, `draws`, `courses`) with zero PII and event IDs matching `/^evt_(ord|drw|blt)_[a-f0-9]{12}$/`, passing `ActivityApiTest.php`.
- **SC-002**: `/ar/draws` and `/en/draws` render all 4 active draw cards (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`, `Hourly $100`) in `lg:grid-cols-3` with restored hero images, USD-only badges, timers, descriptions, and legal terms accordions, with zero cross-locale leakage.
- **SC-003**: `AdminMovingBeltStudio` renders in Light Mode and Dark Mode for admins (`null` for non-admins), with flat glow-free belt tickets, 4 tier tabs, shortened title, and streamlined controls.
- **SC-004**: The Winner Ticket Popup renders dark (`#131726`) without glow shadows or radial gradients, showing only Trophy Cup, `#KNZ-...` serial, `$X,XXX USD` prize, and `Close & View Table`, and publishes the winner to `#1` in the Last 10 Winners table.
- **SC-005**: Saving `Belt Spin Timeout (sec)` or `starts_at`/`ends_at` on `/[locale]/admin/draws/[id]` persists in MySQL (`200 OK`) and updates `/[locale]/draws`, while `AdminDrawEditingBoundariesTest.php` and `AdminMovingBeltDrawTest.php` pass 100%.
- **SC-006**: All automated verification gates (`php artisan test`, `npx tsc --noEmit`, `npx vitest run`) pass with zero errors.

# Product Requirements Document (PRD): 038-fullstack-performance-optimization

## 1. Executive Summary & Vision
- **Project Name**: `038-fullstack-performance-optimization`
- **Status**: `APPROVED_FOR_REVIEW`
- **Target Audience**: Public Visitors, Enrolled Learners, 40% Affiliate Partners, and Platform Administrators across Local and Deployed Staging/Production (`Render + External Aiven MySQL over SSL`).
- **Core Value Proposition**: Eliminate end-to-end latency, request stampedes, background polling saturation, uncached PHP-FPM media re-downloads, uncached Laravel route compilation, and unindexed remote SSL database round-trips across the entire KNZiN platform—delivering sub-second storefront transitions, instant course/draw imagery, smooth Moving Belt synchronization, and fast Admin Analytics/Course management with **zero visual, navigation, route, security, or business-rule regressions**.

---

## 2. Target Personas & User Journeys

### Persona 1: Public Storefront & Draw Arena Visitor (`/[locale]`, `/[locale]/courses/[slug]`, `/[locale]/draws`, `/[locale]/raffle`)
- **Goal**: Browse practical vocational courses (`$2.00` part / `$10.00` 6-part bundle), inspect promotional cash draw countdowns (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily), and watch live Moving Belt spins on mobile and desktop networks in Iraq and MENA.
- **Current Pain Points**:
  - Opening `/[locale]` triggers 11–14 simultaneous client HTTP requests against a 5-worker PHP-FPM pool (`pm.max_children = 5`), causing head-of-line queuing and sluggish initial interactivity.
  - Every open tab polls `/api/v1/draws/live-belt` every 4 seconds across all pages (15 req/min/tab) even when no draw is imminent.
  - Public course cover images and prize photos under `/storage/*` emit `Cache-Control: private, no-store, max-age=0` via PHP-FPM, forcing full binary re-downloads on every page navigation.
- **Optimized Journey**:
  1. Server renders `/[locale]` with pre-hydrated catalog courses, site-wide CMS content, and active draw state so initial paint completes immediately without a client API waterfall.
  2. Public images (`/storage/courses/*`, `/storage/draws/*`, `/storage/prizes/*`, `/storage/general/*`, `/storage/avatars/*`) load directly from Nginx disk cache / browser cache (`max-age=86400`).
  3. Smart Adaptive Live-Draw Sync checks every `30s` on non-draw pages during quiet windows and switches automatically to `4s` real-time sync on `/draws` & `/raffle` or whenever any active draw enters its final `5 minutes` (`<= 300s`).

### Persona 2: Authenticated Learner & 40% Affiliate Partner (`/[locale]/courses/[slug]/learn`, `/[locale]/profile`, `/[locale]/affiliate`)
- **Goal**: Resume in-platform embedded lessons (audio, PDF, video), check `#KNZ` tickets and notifications, and share 40% referral links without lag or false authorization calls.
- **Current Pain Points**:
  - `HeaderHUD` calls `/api/v1/admin/me` for non-admin learners (triggering `HTTP 403` and audit-log database writes), fetches full paginated `/api/v1/notifications` lists while the drawer is closed, and invokes `/api/v1/user/tickets` (executing 13+ sequential database queries including synchronous ledger sweeps) on every page mount.
  - `useLearnerDashboard` forces `staleTime: 0` and `refetchOnMount: 'always'`, re-querying all entitlements and lesson progress on every navigation back to Home.
- **Optimized Journey**:
  1. `HeaderHUD` checks admin capabilities only when the authenticated user profile indicates admin/capability eligibility, fetches only lightweight unread counts until the Notification Drawer opens, and reads a fast ticket count summary until the Ticket Ledger Drawer or `/tickets` page opens.
  2. Protected lesson PDFs, audio, and videos remain 100% locked inside the platform (`Cache-Control: private, no-store, max-age=0`, `Content-Disposition: inline`, signed URLs, zero download buttons) while streaming smoothly with batched media-chunk persistence.

### Persona 3: Platform Administrator (`/[locale]/admin`, `/[locale]/admin/analytics`, `/[locale]/admin/courses`, `/[locale]/admin/draws`)
- **Goal**: Filter financial/commission analytics (`7d`, `15d`, `30d`, `month`, `all`), upload 64MB lesson media, manage courses, and trigger live Moving Belt draws rapidly.
- **Current Pain Points**:
  - `AdminAnalyticsController` executes 25+ separate `COUNT`/`SUM` queries and per-request `Schema::hasTable()` metadata lookups over remote Aiven MySQL SSL connections.
  - `UploadedMediaAsset::persistFromFile()` executes up to 256 sequential single-row `INSERT` round-trips over SSL when uploading a 64MB lesson video.
  - `php artisan route:cache` silently fails at container boot due to 9 Closure routes in `routes/api.php` and `routes/web.php`.
- **Optimized Journey**:
  1. Admin financial and telemetry analytics consolidate sequential queries into indexed single-pass conditional SQL aggregations with short-TTL period caching invalidated on order/payout/winner mutations.
  2. Admin media uploads batch multi-row chunk inserts (`8–16` chunks per batch) cutting remote SSL DB round-trips by >90%, and cached Laravel routes eliminate per-request route compilation overhead.

---

## 3. Functional Requirements (P0 / P1 / P2)

### P0 (Must Have for Release `038`)
- [x] **FR-001 (Zero Visual, Route, Navigation & Business-Rule Regression)**: Preserve 100% of existing KNZiN UI visuals (`#000000` Obsidian theme, `Tajawal` font, `60-30-10` palette, borderless badges), routes, navigation items, 3-track draws, Moving Belt behavior, 40% affiliate attribution, USD-only integer pricing, and checkout flows.
- [x] **FR-002 (Laravel Route Cache Unlock)**: Replace all 9 HTTP Closure routes in `backend/routes/api.php` and `backend/routes/web.php` with controller actions while preserving identical URIs, route names (`api.media.stream`, `api.media.audio`, `api.media.pdf`, `api.media.download`, `storage.fallback`), middleware, and signatures so `php artisan route:cache` succeeds with exit code `0`.
- [x] **FR-003 (Remote SSL Database Connection & Index Hardening)**: Enable persistent/reused MySQL SSL configuration compatibility with `config:cache`, restore the skipped `orders(status, created_at)` composite index on fresh deployments, add hot-path composite indexes across `draws`, `tickets`, `draw_winners`, `courses`, `affiliate_ledger_entries`, `analytics_sessions`, `analytics_pageviews`, and add an indexed `category` lookup path on `notifications`.
- [x] **FR-004 (Eliminate Per-Request `Schema::hasTable` Network Metadata Queries)**: Remove runtime `Schema::hasTable()` checks from hot HTTP paths (`AnalyticsEventController`, `AdminAnalyticsController`, `UploadedMediaAsset`), replacing them with cached in-memory schema readiness flags.
- [x] **FR-005 (Smart Adaptive Live-Draw Moving Belt Sync)**: Configure `LiveDrawImminentNotifier` to use fast `4s` polling when the user is on `/draws` or `/raffle` OR when any active draw countdown is within `5 minutes` (`<= 300s`), and lightweight `30s` polling on non-draw pages otherwise, backed by short-TTL server caching invalidated immediately when an Admin broadcasts or executes a live spin.
- [x] **FR-006 (Public Image Fast-Cache vs. Protected Lesson Media Isolation)**: Serve public visual assets (`/storage/courses/*`, `/storage/draws/*`, `/storage/prizes/*`, `/storage/general/*`, `/storage/avatars/*`) directly via Nginx static file delivery (with Laravel DB-rehydration fallback on cache miss) using `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`, while enforcing `Cache-Control: private, no-store, max-age=0` and `Content-Disposition: inline` on all lesson PDFs, audio, videos, and KYC/payout documents (`MASTER.md` Law 6).
- [x] **FR-007 (Frontend Initial-Mount Stampede & Redundant Auth/Notification Elimination)**: Hydrate homepage SSR data (`courses`, `site-wide CMS`, `active draws`) into React Query with valid `initialDataUpdatedAt`, defer full notification list fetching until `NotificationDrawer` opens, skip `/api/v1/admin/me` requests for non-admin learners, and eliminate `staleTime: 0` thrashing on `useLearnerDashboard`.
- [x] **FR-008 (Lightweight Header Ticket Count vs. Full Wallet/Ticket Ledger)**: Allow `HeaderHUD` to read lightweight ticket counts (or `/api/v1/user/tickets?summary=1`) without triggering synchronous ledger sweeps and unpaginated ticket/payout queries on every page load, while running full wallet + ticket reconciliation when the Ticket Ledger Drawer or `/tickets` page is opened.

### P1 (Should Have for Release `038`)
- [x] **FR-101 (Admin Analytics Single-Pass Query Consolidation)**: Consolidate 25+ sequential `Order`, `OrderItem`, `Ticket`, `AffiliateLedgerEntry`, and `AnalyticsSession` aggregate queries in `AdminAnalyticsController` into grouped/conditional single-pass SQL queries with a 15-second period cache.
- [x] **FR-102 (Batched Multi-Row Media Chunk Persistence)**: Batch `uploaded_media_chunks` inserts in `UploadedMediaAsset::persistFromFile()` so multi-megabyte PDF, audio, and video uploads execute in bounded multi-row batches rather than ratusan single-row SSL round-trips.
- [x] **FR-103 (Dynamic Code-Splitting of Heavy Drawers & Modals)**: Lazy-load closed overlays (`SearchCommandDialog`, `NotificationDrawer`, `TicketLedgerDrawer`, `MobileNavSheet`, `MobileMoreDrawer`, `MobileSettingsDrawer`, `CheckoutBottomSheet`, `InstallPwaModal`) via `next/dynamic` so initial hydration parses minimal client JavaScript.
- [x] **FR-104 (PHP-FPM & Nginx Concurrency Tuning)**: Tune unified container PHP-FPM process management (`pm = dynamic`, higher `pm.max_children` within 512MB container budget) and Nginx gzip/static headers so concurrent page loads never stall behind 5 workers.

### P2 (Post-v1 / Future Extensions)
- [ ] **FR-201**: External S3 / Cloudflare R2 object storage offloading for raw >64MB video master files once dedicated CDN credentials are provisioned.

---

## 4. Formal User Stories & Acceptance Criteria

### User Story US-01: Instant Storefront First Load & Navigation Without Request Stampede
**As a** visitor or logged-in learner opening `/ar` or `/en`  
**I want** the homepage hero, draw countdowns, ticker, and course cards to render immediately without firing a dozen redundant background requests  
**So that** the platform feels instantaneous even on mobile connections and remote database hosting.

**Acceptance Criteria (Given / When / Then)**:
- **Given** an unauthenticated visitor or logged-in non-admin learner loads `/ar`, **When** initial page hydration completes, **Then** SSR-hydrated catalog courses, site-wide CMS sections, and active draws render without immediate duplicate client refetches, `/api/v1/admin/me` is NOT called for non-admin learners, and `/api/v1/notifications` full-list pagination is NOT called until the notification bell drawer is opened.
- **Given** public course cover images and draw prize images under `/storage/courses/*`, `/storage/draws/*`, and `/storage/prizes/*`, **When** the browser requests those URLs, **Then** the response includes `Cache-Control: public, max-age=86400` (with `stale-while-revalidate=604800`) and subsequent page navigations reuse browser cache with zero PHP-FPM overhead.

### User Story US-02: Smart Adaptive Live-Draw Moving Belt Synchronization
**As a** user browsing KNZiN while a draw approaches or an Admin triggers a live Moving Belt spin  
**I want** real-time spin notifications and smooth belt motion without constant 4-second polling draining bandwidth during quiet hours  
**So that** browsing stays fast and battery-friendly while live draw alerts remain reliable.

**Acceptance Criteria (Given / When / Then)**:
- **Given** a user is browsing `/ar` or `/ar/courses/[slug]` and no active draw ends within `5 minutes` (`> 300s`), **When** `LiveDrawImminentNotifier` monitors live belt state, **Then** it polls `/api/v1/draws/live-belt` every `30 seconds` (and pauses completely when `document.visibilityState === 'hidden'`).
- **Given** a user navigates to `/ar/draws` or `/ar/raffle` OR any active draw countdown enters `<= 300 seconds`, **When** the adaptive threshold is active, **Then** `LiveDrawImminentNotifier` automatically accelerates to `4-second` polling and triggers the imminent/live-spin toast and `#admin-moving-belt-studio` auto-scroll smoothly.

### User Story US-03: Strict Protection of In-Platform Educational Media (`MASTER.md` Law 6)
**As a** course creator and platform owner  
**I want** lesson PDFs, audio files, and videos to remain uncached in shared caches and strictly non-downloadable while public marketing images are fast-cached  
**So that** performance improvements never weaken course content protection or paid entitlement boundaries.

**Acceptance Criteria (Given / When / Then)**:
- **Given** a protected lesson PDF, audio stream, or video stream (`/api/v1/media/*` or `/storage/course-materials/*`, `/storage/course-audio/*`, `/storage/course-videos/*`), **When** requested by an authorized learner or unauthenticated client, **Then** all signed-URL, `Sec-Fetch-Dest`, and `EntitlementService::hasAccess()` checks remain enforced and responses emit `Cache-Control: private, no-store, max-age=0` and `Content-Disposition: inline`.
- **Given** an Admin uploads a multi-megabyte PDF, audio, or video asset via `AdminMediaController`, **When** `UploadedMediaAsset::persistFromFile()` persists recovery chunks to MySQL, **Then** chunks are inserted in multi-row batches and `ensureRestoredOnPublicDisk()` restores the exact SHA-256 byte-identical file on cache miss.

### User Story US-04: High-Speed Backend Routing, Indexed Queries & Admin Financial Analytics
**As a** Platform Administrator opening `/[locale]/admin` or `/[locale]/admin/analytics`  
**I want** period filters (`7d`, `15d`, `30d`, `this_month`, `all`) and dashboard tables to compute in minimal database round-trips with compiled Laravel routes  
**So that** switching financial periods or managing courses responds rapidly against remote Aiven MySQL.

**Acceptance Criteria (Given / When / Then)**:
- **Given** the Laravel backend application boots in local, testing, or Docker container environments, **When** `php artisan route:cache` is executed, **Then** it succeeds with exit code `0` and all named routes (`api.media.stream`, `api.media.audio`, `api.media.pdf`, `api.media.download`, `storage.fallback`, `api.v1.notifications.unsubscribe`) resolve identically.
- **Given** an Administrator queries `GET /api/v1/admin/analytics?period=30d`, **When** `AdminAnalyticsController` computes KPI totals and daily series, **Then** it produces identical integer-cent financial figures (`gross_revenue_cents`, `promoter_commission_40_cents`, `platform_net_profit_cents`, `bundle` vs `part` counts, and telemetry breakdowns) using consolidated conditional SQL aggregates and composite indexes without executing `Schema::hasTable()` per request.

---

## 5. Explicitly Out of Scope & Do-Not-Remove Lock List
The following items are strictly **LOCKED** and excluded from modification or deletion:
- **Zero UI / Theme / Layout Changes**: No changes to KNZiN's `#000000` Obsidian / Light theme colors, `'Tajawal'` typography, borderless badges (`Law 1`), anti-tint rules (`Law 2`), or 3-stage homepage layout.
- **Zero Navigation Removals**: `HeaderHUD` links, `شركاء الـ 40%`, Sign-In CTA, Preferences menu, Notification Bell, Ticket badge, Language/Theme toggles, 5-tab Mobile Bottom Capsule (`Home` / `الرئيسية`, `Draws`, `40% Partners`, `Notifications`, `Profile`), and 4-part `Footer` (`DigAge Solutions / ديجتال أيج`) remain 100% intact.
- **Zero Financial / Attribution / Draw Policy Changes**: `$2.00` part (`1` ticket), `$10.00` bundle (`12` tickets), bundle-to-part redistribution math, 400-day referral cookie, 40% partner commission, Stripe/Simulator checkout, and Admin reserve ticket rules remain untouched.

---

## 6. Non-Functional Requirements & Compliance
- **Performance**: LCP `<= 2.2s`, INP `<= 150ms`, CLS `<= 0.05`, `>= 60%` reduction in initial-load API requests, `>= 80%` reduction in idle background polling traffic, `0` failed `route:cache` builds.
- **Accessibility**: WCAG 2.1 Level AA preserved (`>= 44x44px` touch targets, Radix dialog focus traps, ARIA roles).
- **Localization**: Full Arabic (`RTL`) and English (`LTR`) parity using CSS Logical Properties and `<bdi dir="ltr">` numeric isolation.
- **Security**: Server-derived Sanctum identity, anti-IDOR ownership scoping, 3-layer binary upload validation, and Law 6 inline media protection.

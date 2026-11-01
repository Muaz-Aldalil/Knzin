# Implementation Plan: 038-fullstack-performance-optimization

## 1. Execution Dependency Graph

```
 Phase 1: Database Indexes, Notification Category Column, Persistent SSL PDO & Batched Media Chunks
         │
         ▼
 Phase 2: Laravel Route Cache Unlock (9 Closures -> Controllers), Schema::hasTable Elimination & Single-Pass SQL Consolidation
         │
         ▼
 Phase 3: Nginx + Storage Public Image Fast-Cache vs. Law 6 Protected Media Isolation & PHP-FPM Pool Tuning
         │
         ▼
 Phase 4: Next.js SSR Parallel Pre-Hydration, Header Stampede Elimination, Smart Adaptive Live-Belt Sync & Dynamic Modal Splitting
         │
         ▼
 Phase 5: Automated Backend/Frontend Regression Suites, Route/Type/Audit Verification & Benchmark Handoff
```

---

## 2. Phase 1 — Foundations, Database Indexes & Media Chunk Persistence
- [ ] **Task 1.1**: Create additive idempotent migration `backend/database/migrations/2026_11_01_000001_add_fullstack_performance_indexes.php` repairing `idx_orders_status_created` and adding composite hot-path indexes on `orders`, `order_items`, `draws`, `draw_winners`, `tickets`, `courses`, `course_parts`, `notifications` (plus indexed `category` column + chunked backfill), `affiliate_ledger_entries`, `analytics_sessions`, and `analytics_pageviews`.
- [ ] **Task 1.2**: Ensure new in-app notifications automatically populate `notifications.category` on write (via `DatabaseChannel` / `DatabaseNotification` saving hook) while keeping fallback compatibility in `NotificationController`.
- [ ] **Task 1.3**: Update `backend/config/database.php`, `deploy/single-hoster/entrypoint.sh`, and `render.yaml` so `MYSQL_ATTR_SSL_CA` is written into `backend/.env` before `php artisan config:cache` and optional persistent PDO connections (`DB_PERSISTENT`) reuse TLS sockets cleanly across PHP-FPM requests.
- [ ] **Task 1.4**: Refactor `backend/app/Models/UploadedMediaAsset.php` to cache table-existence readiness in process memory (eliminating per-request `Schema::hasTable()` queries) and batch `uploaded_media_chunks` inserts (`8` chunks per multi-row `INSERT`).

---

## 3. Phase 2 — Backend Route Caching, Hot-Path Caching & Single-Pass SQL Consolidation
- [ ] **Task 2.1**: Extract all 9 HTTP Closure routes from `backend/routes/api.php` and `backend/routes/web.php` into dedicated controllers (`HealthController`, `ProtectedMediaStreamController`, `PublicStorageFallbackController`), preserving exact URIs, route names (`api.media.stream`, `api.media.audio`, `api.media.pdf`, `api.media.download`, `storage.fallback`), middleware, and signed-URL security checks so `php artisan route:cache` succeeds with exit code `0`.
- [ ] **Task 2.2**: Optimize `CatalogController::index()` using single-query `withMax('parts', 'part_price_cents')` and optimize `NotificationController::unreadCount()` into a single conditional SQL aggregate using the indexed `category` column.
- [ ] **Task 2.3**: Add short-TTL cache shields + instant admin-mutation invalidation to `DrawController::active()` (`5s`), `DrawController::concluded()` (`30s`), and `DrawController::liveBeltState()` (`3s` imminent lookup cache, bypassed/invalidated immediately on `broadcastLiveBelt` and `executeLive`).
- [ ] **Task 2.4**: Add lightweight `?summary=1` support to `TicketController::index()` (`<= 2` queries for navbar badge count) and consolidate the 5 separate wallet balance `SUM()` calls in `TicketController` / `AffiliatePayoutService` into a single conditional SQL query.
- [ ] **Task 2.5**: Eliminate runtime `Schema::hasTable()` calls in `AnalyticsEventController` and `AdminAnalyticsController`, consolidate `AdminAnalyticsController::buildAnalyticsPayload()` from `28+` sequential queries down to `<= 9` grouped/conditional queries, and wrap period payloads in a `15s` cache invalidated on order/payout/winner mutations.

---

## 4. Phase 3 — Nginx Static Image Fast-Cache, Law 6 Media Protection & PHP-FPM Tuning
- [ ] **Task 3.1**: Update `PublicStorageFallbackController` (`storage.fallback`) to emit `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` strictly for public visual folders (`courses/`, `draws/`, `prizes/`, `general/`, `avatars/`) while keeping `Cache-Control: private, no-store, max-age=0` and `Content-Disposition: inline` on `course-materials/`, `course-audio/`, `course-videos/`, and sensitive folders (`MASTER.md` Law 6).
- [ ] **Task 3.2**: Update `deploy/single-hoster/nginx-unified.conf` and `Dockerfile` to serve existing public visual files under `/storage/(courses|draws|prizes|general|avatars)/` directly via Nginx with `public, max-age=86400` (falling back to `/index.php` only on post-redeploy disk miss), enable Nginx gzip compression for JSON/JS/CSS/SVG, and tune PHP-FPM (`pm = dynamic`, `pm.max_children = 12`, `pm.start_servers = 3`, `pm.min_spare_servers = 2`, `pm.max_spare_servers = 6`) within the container memory budget.

---

## 5. Phase 4 — Frontend SSR Pre-Hydration, Stampede Elimination & Dynamic Code-Splitting
- [ ] **Task 4.1**: Upgrade `frontend/src/lib/server-catalog.ts` and `frontend/src/app/[locale]/page.tsx` to fetch `courses`, `site-wide CMS`, and `active draws` in parallel on the server (`Promise.all` with `next: { revalidate: 30..60 }`) and pass pre-hydrated initial payloads with explicit `initialDataUpdatedAt` so the client issues `0` duplicate refetches on homepage mount.
- [ ] **Task 4.2**: Optimize `HeaderHUD.tsx`, `useNotifications.ts`, `useLearnerTickets.ts`, `useAdminAccess.ts`, and `useLearnerDashboard.ts`:
  - Pass `listEnabled: isNotificationDrawerOpen` in `HeaderHUD` so paginated `/notifications` only fetches when the user opens the bell drawer.
  - Use `/user/tickets?summary=1` in `HeaderHUD` for `totalTickets`, fetching full wallet/tickets only when `TicketLedgerDrawer` or `/tickets` opens.
  - Gate `useAdminAccess` (`/api/v1/admin/me`) on admin-eligible user flags so regular learners never trigger `403` responses or admin failure audit DB writes.
  - Set `staleTime: 30_000` on `useLearnerDashboard` (invalidated explicitly on checkout/progress mutations) instead of `staleTime: 0` + `refetchOnMount: 'always'`, and remove `JSON.stringify` deep comparisons on 20 CMS sections in `useSiteWideCms`.
- [ ] **Task 4.3**: Implement Owner-approved **Smart Adaptive Live-Draw Sync** in `LiveDrawImminentNotifier.tsx` (`4s` fast polling on `/draws`, `/raffle`, or whenever any active draw countdown is `<= 300s`; `30s` quiet polling on other pages; `0` polling while tab is hidden) and calibrate `useActivityFeed` polling to `60s` with visibility pause.
- [ ] **Task 4.4**: Code-split heavy closed overlays (`SearchCommandDialog`, `NotificationDrawer`, `TicketLedgerDrawer`, `MobileNavSheet`, `MobileMoreDrawer`, `MobileSettingsDrawer`, `CheckoutBottomSheet`, `InstallPwaModal`) using `next/dynamic` (`ssr: false`) and ensure `loading="lazy"` + `decoding="async"` on below-the-fold public cards while keeping hero visuals eager.

---

## 6. Phase 5 — Quality Gates, Regression Suites & Pre-Flight Clearance
- [ ] **Task 5.1**: Add targeted backend performance & contract tests (`backend/tests/Feature/PerformanceOptimizationInvariantsTest.php`) verifying `route:cache` serialization compatibility, public vs. protected media `Cache-Control` headers, `?summary=1` ticket endpoint parity, notification `category` index filtering, and exact financial parity on `AdminAnalyticsController`.
- [ ] **Task 5.2**: Add targeted frontend invariant tests (`frontend/src/tests/FullstackPerformanceInvariants.test.ts`) verifying adaptive `4s` vs `30s` live-belt polling logic, closed-drawer query deferral, role-gated admin capability checks, and 100% preservation of `MASTER.md` UI/navigation locks.
- [ ] **Task 5.3**: Execute full backend PHPUnit/Pest test suites, `php artisan route:list`, `npx tsc --noEmit`, and all frontend invariant test suites; reconcile exact pass counts and stop for Owner review.

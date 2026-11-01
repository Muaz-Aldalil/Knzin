# Tasks: End-to-End Full-Stack Performance Optimization (`038`)

**Input**: Design artifacts from [`specs/038-fullstack-performance-optimization/`](file:///d:/Work%20Projects/Knzin%20Project/specs/038-fullstack-performance-optimization/spec.md) and [`docs/precode/038-fullstack-performance-optimization/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/038-fullstack-performance-optimization/01-PRD.md)

---

## Phase 1: Database Indexes, SSL Connection Reuse & Batched Media Chunks (Foundational)

- [x] T001 Create additive idempotent index and notification-category migration in `backend/database/migrations/2026_11_01_000001_add_fullstack_performance_indexes.php`
- [x] T002 [P] Register automatic `DatabaseNotification` `category` population in `backend/app/Channels/DatabaseChannel.php` and `backend/app/Providers/AppServiceProvider.php`
- [x] T003 [P] Configure `MYSQL_ATTR_SSL_CA` pre-cache `.env` persistence and persistent SSL PDO support in `backend/config/database.php`, `deploy/single-hoster/entrypoint.sh`, and `render.yaml`
- [x] T004 [P] [US3] Replace per-request `Schema::hasTable` lookups with in-memory readiness caching and batch multi-row chunk inserts (`8` chunks/query) in `backend/app/Models/UploadedMediaAsset.php`

---

## Phase 2: Backend Route Cache Unlock, Short-TTL Caching & Single-Pass SQL Consolidation

- [x] T005 [P] [US4] Create controller `backend/app/Http/Controllers/HealthController.php` for `/api/health`, `/api/v1/health`, `/api/user`, and root `/` redirect
- [x] T006 [P] [US3] Create controller `backend/app/Http/Controllers/ProtectedMediaStreamController.php` preserving signed-URL, `Sec-Fetch-Dest`, and `EntitlementService` authorization for `api.media.stream`, `api.media.audio`, `api.media.pdf`, and `api.media.download`
- [x] T007 [P] [US1] [US3] Create controller `backend/app/Http/Controllers/PublicStorageFallbackController.php` serving `/storage/{path}` (`storage.fallback`) with `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` on public image folders (`courses`, `draws`, `prizes`, `general`, `avatars`) and `Cache-Control: private, no-store, max-age=0` + `Content-Disposition: inline` on protected media folders
- [x] T008 [US3] [US4] Replace all 9 HTTP Closure routes with controller actions in `backend/routes/api.php` and `backend/routes/web.php` so `php artisan route:cache` succeeds with exit code `0`
- [x] T009 [P] [US1] Optimize `CatalogController::index` single-query `withMax('parts as part_price_cents', 'part_price_cents')` aggregation in `backend/app/Http/Controllers/CatalogController.php` and single-query indexed `category` unread counts in `backend/app/Http/Controllers/NotificationController.php`
- [x] T010 [P] [US2] Add short-TTL cache shields and automatic Eloquent/lifecycle mutation invalidation across `backend/app/Http/Controllers/DrawController.php`, `backend/app/Providers/AppServiceProvider.php`, `backend/app/Http/Controllers/Admin/AdminDrawWinnerController.php`, and `backend/app/Services/Admin/DrawLifecycleService.php`
- [x] T011 [P] [US1] [US4] Add `?summary=1` fast navbar ticket summary (`<= 2` queries) and consolidated single-pass SQL wallet/analytics aggregations across `backend/app/Http/Controllers/TicketController.php`, `backend/app/Services/AffiliatePayoutService.php`, `backend/app/Http/Controllers/AnalyticsEventController.php`, and `backend/app/Http/Controllers/Admin/AdminAnalyticsController.php`

---

## Phase 3: Unified Nginx Static Image Delivery & PHP-FPM Concurrency Tuning

- [x] T012 [P] [US1] [US3] Enable Nginx `gzip`, direct static disk delivery (`public, max-age=86400`) for `/storage/(courses|draws|prizes|general|avatars)/` with `/index.php` cold-miss fallback, and `no-store` isolation for protected media in `deploy/single-hoster/nginx-unified.conf`
- [x] T013 [P] [US4] Upgrade PHP-FPM pool from `pm = ondemand` (`max_children = 5`) to 512MB-safe `pm = dynamic` (`max_children = 6`, `start_servers = 2`, `min_spare_servers = 2`, `max_spare_servers = 4`, overridable via `PHP_FPM_MAX_CHILDREN`) in `Dockerfile` and `deploy/single-hoster/entrypoint.sh`

---

## Phase 4: Frontend SSR Pre-Hydration, Stampede Elimination, Adaptive Live-Draw Sync & Dynamic Splitting

- [x] T014 [US1] Add parallel SSR pre-fetching (`courses`, `site-wide CMS`, `active draws`, `concluded draws`) and `<HydrationBoundary>` React Query cache hydration in `frontend/src/lib/server-catalog.ts`, `frontend/src/app/[locale]/page.tsx`, `frontend/src/hooks/useDraws.ts`, and `frontend/src/hooks/admin/useAdminCms.ts`
- [x] T015 [US1] Defer closed-drawer `/notifications` list fetches in `HeaderHUD` & `AdminShell`, isolate `?summary=1` navbar ticket cache key vs. `TicketLedgerDrawer`, gate `/admin/me` inside `useAdminAccess` across all callers, and calibrate `useLearnerDashboard` `staleTime` in `frontend/src/components/layout/HeaderHUD.tsx`, `frontend/src/components/admin/AdminShell.tsx`, `frontend/src/components/layout/TicketLedgerDrawer.tsx`, `frontend/src/hooks/useLearnerTickets.ts`, `frontend/src/hooks/admin/useAdminAccess.ts`, and `frontend/src/hooks/useLearnerDashboard.ts`
- [x] T016 [P] [US2] Implement Smart Adaptive Live-Draw Sync (`4s` on `/draws` & `/raffle` or when any active draw is `<= 300s`; `30s` on other visible pages; paused when hidden/offline) in `frontend/src/components/draws/LiveDrawImminentNotifier.tsx` and visibility-aware `60s` cadence in `frontend/src/hooks/useActivityFeed.ts`
- [x] T017 [P] [US1] Dynamically code-split closed client modals, sheets, and drawers via `next/dynamic` (`ssr: false`) in `frontend/src/components/layout/HeaderHUD.tsx` and `frontend/src/components/catalog/CatalogClientView.tsx` plus closed-state short-circuit in `frontend/src/components/pwa/InstallPwaModal.tsx`

---

## Phase 5: Automated Invariant Tests, Regression Verification & Benchmark Handoff

- [x] T018 [P] [US1] [US3] [US4] Create backend performance & security invariant test suite in `backend/tests/Feature/PerformanceOptimizationInvariantsTest.php` verifying `route:cache` compatibility, public vs. protected `/storage/*` cache headers, `?summary=1` ticket query count, indexed notification category counts, batched media chunk restoration, and exact `AdminAnalyticsController` integer-cent parity
- [x] T019 [P] [US1] [US2] Create frontend performance & UI-lock invariant test suite in `frontend/src/tests/FullstackPerformanceInvariants.test.ts` verifying adaptive `4s`/`30s` live-belt interval selection, closed-drawer query deferral, role-gated admin capability checks, and 100% `Do-Not-Remove` UI preservation
- [x] T020 [US1] [US2] [US3] [US4] Run full backend PHPUnit/Pest test suites, `php artisan route:cache` + `route:clear`, `npx tsc --noEmit`, and all frontend invariant test suites to confirm zero regressions

# Specification Quality & Acceptance Checklist (`038`)

**Feature**: End-to-End Full-Stack Performance Optimization (`038`)  
**Spec**: [`spec.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/038-fullstack-performance-optimization/spec.md) | **Plan**: [`plan.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/038-fullstack-performance-optimization/plan.md)

---

## 1. Product & Do-Not-Remove Lock Preservation (`FR-001`)
- [x] 100% of existing visual aesthetics (`#000000` Obsidian Dark / Light theme, `'Tajawal'` typography, `60-30-10` palette, borderless badges per `MASTER.md` Law 1, zero tint-soup per Law 2) remain visually unchanged.
- [x] 100% of navigation links in `HeaderHUD`, Mobile 5-Tab Bottom Capsule (`Home` / `الرئيسية`, `Draws`, `40% Partners`, `Notifications`, `Profile`), Preferences menu, and 4-Part `Footer` (`DigAge Solutions / ديجتال أيج`) remain intact.
- [x] 100% of pricing (`$2.00` part / `$10.00` bundle + bundle-to-part redistribution), 400-day referral cookie, 40% partner commission, 3-track draws, Moving Belt interactions, and Stripe/Simulator checkout flows remain intact.

## 2. Frontend Performance & Adaptive Polling (`FR-002`..`FR-006`)
- [x] `/[locale]` SSR pre-fetches `courses`, `site-wide CMS`, and `active draws` in parallel and hydrates React Query with valid `initialDataUpdatedAt` (zero duplicate mount refetches).
- [x] `HeaderHUD` does NOT fetch paginated `/api/v1/notifications` until `NotificationDrawer` opens.
- [x] `HeaderHUD` requests lightweight `/api/v1/user/tickets?summary=1` for the navbar badge and fetches full wallet/ticket ledger data only when `TicketLedgerDrawer` or `/[locale]/tickets` opens.
- [x] `HeaderHUD` skips `/api/v1/admin/me` requests for standard non-admin learner accounts (`0` spurious `403` responses or admin failure audit logs).
- [x] `LiveDrawImminentNotifier` polls `/api/v1/draws/live-belt` every `4s` on `/draws` & `/raffle` or when any active draw ends in `<= 300s` (`5 minutes`), every `30s` on other visible pages, and `0` times when hidden/offline.
- [x] Closed overlays (`SearchCommandDialog`, `NotificationDrawer`, `TicketLedgerDrawer`, `CheckoutBottomSheet`, mobile sheets/drawers, `InstallPwaModal`) are dynamically code-split via `next/dynamic`.

## 3. Public Image Fast-Cache vs. Law 6 Protected Media Isolation (`FR-007`)
- [x] Public visual paths `/storage/(courses|draws|prizes|general|avatars)/*` return `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` and serve directly via Nginx when present on disk (with automatic DB chunk rehydration on post-redeploy cache miss).
- [x] Protected course media paths (`/api/v1/media/*`, `/storage/course-materials/*`, `/storage/course-audio/*`, `/storage/course-videos/*`) and payout/KYC documents return `Cache-Control: private, no-store, max-age=0` and `Content-Disposition: inline`.
- [x] Direct browser navigation / unentitled access to paid lesson media continues returning `403 Forbidden`, and zero `<a download>` buttons exist anywhere in the lesson player.

## 4. Backend Route Compilation, Runtime & Database Efficiency (`FR-008`..`FR-012`)
- [x] All 9 HTTP Closure routes in `routes/api.php` and `routes/web.php` are extracted to controllers, and `php artisan route:cache` succeeds with exit code `0`.
- [x] All existing named routes (`api.media.stream`, `api.media.audio`, `api.media.pdf`, `api.media.download`, `storage.fallback`, `api.v1.notifications.unsubscribe`) resolve with identical parameters and signed-URL verification.
- [x] Migration `2026_11_01_000001_add_fullstack_performance_indexes.php` runs cleanly on fresh and existing databases, repairs `idx_orders_status_created`, backfills `notifications.category`, and creates all hot-path composite indexes.
- [x] `AdminAnalyticsController` produces 100% identical integer-cent financial totals and daily series in `<= 9` queries on cache miss without calling `Schema::hasTable()` per request.
- [x] `UploadedMediaAsset::persistFromFile()` batches chunk inserts (`>= 85%` fewer DB round-trips) and restores byte-identical files verified by SHA-256 hash.

## 5. Automated Verification & Regression Gates (`SC-001`..`SC-007`)
- [x] Backend PHPUnit/Pest feature & security suites pass (`0` failures), including new `PerformanceOptimizationInvariantsTest`.
- [x] Frontend `npx tsc --noEmit` (`0` errors) and all frontend invariant test suites pass (`0` failures), including new `FullstackPerformanceInvariants.test.ts`.
- [x] Bidirectional Arabic (`RTL`) and English (`LTR`) logical CSS properties verified (`0` physical directional regressions).

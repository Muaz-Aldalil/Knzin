# Tasks: Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

**Feature ID**: `030-financial-and-platform-analytics`  
**Tasks Version**: 1.0.0  
**Status**: Completed & Verified

---

## Phase 1: Database Migrations & Eloquent Models
- [x] **T001**: Create Laravel migrations `backend/database/migrations/2026_05_01_000001_create_analytics_sessions_table.php` and `backend/database/migrations/2026_05_01_000002_create_analytics_pageviews_table.php` with UUID keys, cascading foreign keys, and lookup indexes.
- [x] **T002**: Implement Eloquent models `backend/app/Models/AnalyticsSession.php` and `backend/app/Models/AnalyticsPageview.php`.

## Phase 2: Backend Telemetry Ingestion, Admin Analytics Aggregation & CSV Export API
- [x] **T003**: Implement `backend/app/Http/Controllers/AnalyticsEventController.php` (`store()`) with `throttle:60,1` rate limiting, daily-salted SHA-256 IP anonymization (`visitor_hash`), User-Agent device/OS/browser parsing, and session bounce/duration tracking.
- [x] **T004**: Implement `backend/app/Http/Controllers/Admin/AdminAnalyticsController.php` (`index()` & `export()`) computing period-filtered financial KPIs, traffic KPIs (including 5-minute `live_visitors`), `daily_series`, `courses_ranking`, `draws_performance`, `learner_funnel`, `geography_countries`, `device_breakdown`, `winners_breakdown`, and UTF-8 BOM CSV export with formula sanitization (`=`, `+`, `-`, `@`).
- [x] **T005**: Register `POST /api/v1/analytics/event`, `GET /api/v1/admin/analytics`, and `GET /api/v1/admin/analytics/export` (protected by `auth:sanctum`, `admin.principal`, `admin.capability:manage_platform_settings`) in `backend/routes/api.php`.

## Phase 3: Client Telemetry Tracker, React Query Hook & Sidebar Navigation
- [x] **T006**: Create `frontend/src/components/analytics/AnalyticsTracker.tsx` and mount in `frontend/src/app/[locale]/layout.tsx` (automatically excluding `/admin/*` paths).
- [x] **T007**: Create `frontend/src/hooks/admin/useAdminAnalytics.ts` wrapping `GET /api/v1/admin/analytics` and `GET /api/v1/admin/analytics/export` with `period` (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month`, `all`) and `month` (`YYYY-MM`) parameters.
- [x] **T008**: Register `/admin/analytics` (`BarChart3` icon) in `frontend/src/lib/admin/nav.ts`, `frontend/src/components/admin/AdminNav.tsx`, `frontend/messages/ar.json`, and `frontend/messages/en.json`.
- [x] **T009**: Remove `<section data-testid="admin-financial-command-center">` from `frontend/src/app/[locale]/admin/page.tsx` so `/[locale]/admin` remains a clean operational dashboard, and add a quick navigation banner (`dashboard-analytics-shortcut`) to `/[locale]/admin/analytics`.

## Phase 4: Master Executive Analytics Dashboard UI (`/[locale]/admin/analytics`)
- [x] **T010**: Build `frontend/src/app/[locale]/admin/analytics/page.tsx` with unmistakable clickable period filter tabs (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month` `YYYY-MM`, `all`) and UTF-8 CSV Export button.
- [x] **T011**: Implement the 4 Financial Summary Cards (`Gross Sales & Tickets`, `40% Promoter Commissions`, `Net Platform Profit 60%/100%`, `Triggered vs. Auto Random Winners`) and 5 Real-Time Traffic Pulse Cards (`Live Visitors`, `Unique Visitors`, `Pageviews`, `Avg Duration`, `Bounce Rate`).
- [x] **T012**: Build the Course & Draw Track Performance Matrix, Learner-to-Buyer & Affiliate Conversion Funnel, Geographic Reach card, Device/Browser Split card, Collapsible Day-by-Day Financial Breakdown Table (`daily_series`), and Last 10 Winners Ticket Revenue Audit Table (`last_10_winners`).

## Phase 5: Verification, Testing & RTL Layout Hardening
- [x] **T013**: Write and pass backend feature tests in `backend/tests/Feature/AdminAnalyticsAndTelemetryTest.php` (3 tests, 24 assertions).
- [x] **T014**: Update `frontend/src/tests/DrawTracksAndMarketingUiInvariants.test.ts` and create `frontend/src/tests/PlatformSearchAndAnalyticsSeparationInvariants.test.ts` verifying dashboard separation, `/admin/analytics` invariants, and 3-tier platform search invariants.

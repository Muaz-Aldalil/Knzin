# 06 — Implementation Plan (`06-IMPLEMENTATION_PLAN.md`): Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Schema Migration & Telemetry Models"] --> P2["Phase 2: Backend Telemetry & AdminAnalyticsController API"]
    P2 --> P3["Phase 3: Frontend Sidebar Nav & /admin Separation"]
    P3 --> P4["Phase 4: /admin/analytics Master UI & SVG Area Chart"]
    P4 --> P5["Phase 5: Automated Tests, Guard Audits & Convergence"]
```

---

## 2. Phase 1: Foundations, Database Schema & Telemetry Models

- [ ] **Task 1.1**: Create migration `backend/database/migrations/2026_10_24_000001_create_analytics_tables.php` defining `analytics_sessions` and `analytics_pageviews` with all foreign keys and compound indexes.
- [ ] **Task 1.2**: Create Eloquent models `backend/app/Models/AnalyticsSession.php` and `backend/app/Models/AnalyticsPageview.php` with UUID primary keys (`HasUuids`), fillable attributes, and `pageviews()` / `session()` relations.
- [ ] **Task 1.3**: Create `backend/database/seeders/AnalyticsSeeder.php` to seed baseline realistic KNZiN traffic sessions and course/draw pageviews when invoked in local/demo environments.

---

## 3. Phase 2: Core Domain Services, Auth Boundary & API Endpoints

- [ ] **Task 2.1**: Implement `backend/app/Http/Controllers/TelemetryController.php` (`POST /api/v1/telemetry/collect`) with `throttle:120,1` rate limiting, User-Agent device/OS/browser detection, daily-salted SHA-256 IP hashing (`visitor_hash`), and session duration/bounce updating.
- [ ] **Task 2.2**: Implement `backend/app/Http/Controllers/Admin/AdminAnalyticsController.php` (`GET /api/v1/admin/analytics`) guarded by `auth:sanctum`, `admin.principal`, and `admin.capability:manage_platform_settings`, returning:
  - `period_meta` (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month`, `all`)
  - `financial_kpis` (Gross Course Sales & Tickets, 40% Promoter Commissions, Net Platform Profit 60%/100%, Winners Breakdown + period-over-period `%` deltas)
  - `traffic_kpis` (Live Visitors in last 5m, Unique Visitors, Pageviews, Avg Session Duration, Bounce Rate + period-over-period `%` deltas)
  - `daily_series` (Day-by-day `orders_count`, `gross_sales_cents`, `promoter_commission_40_cents`, `platform_net_profit_cents`, `visitors_count`, `pageviews_count`)
  - `course_engagement` (Ranked KNZiN courses with revenue cents, completed orders, tickets issued, pageviews, and share percentage)
  - `draw_track_engagement` (4 draw tracks `monthly`, `weekly`, `daily`, `hourly` with prize valuation, active tickets, winners count, and pageviews)
  - `conversion_funnel` (5 stages: Visitors $\rightarrow$ Registered Learners $\rightarrow$ Checkouts Initiated $\rightarrow$ Completed Buyers $\rightarrow$ Active 40% Affiliates)
  - `geography` (Country/region visitor & buyer distribution)
  - `devices` (Device type, OS, and Browser breakdown)
  - `winners_breakdown` (`last_10_winners` ticket revenue audit table)
- [ ] **Task 2.3**: Register `POST /api/v1/telemetry/collect` and `GET /api/v1/admin/analytics` in `backend/routes/api.php`.

---

## 4. Phase 3: UI Shell, Sidebar Navigation & Dashboard Separation

- [ ] **Task 3.1**: Update `frontend/src/lib/admin/nav.ts`, `frontend/src/components/admin/AdminNav.tsx`, `frontend/messages/ar.json`, and `frontend/messages/en.json` to register the top-level `analytics` (`/admin/analytics`) navigation tab with the `BarChart3` icon directly below `dashboard`, guarded by `manage_platform_settings`.
- [ ] **Task 3.2**: Remove the inline `<section data-testid="admin-financial-command-center">` from `frontend/src/app/[locale]/admin/page.tsx` so `/[locale]/admin` remains a clean operational dashboard, adding a quick navigation card/link to `/[locale]/admin/analytics`.
- [ ] **Task 3.3**: Create `frontend/src/lib/telemetry.ts` and `frontend/src/hooks/admin/useAdminAnalytics.ts` to handle non-blocking public pageview beacons and authenticated React Query fetching for `/api/v1/admin/analytics`.

---

## 5. Phase 4: `/[locale]/admin/analytics` Master UI, SVG Chart & 5-State Matrix

- [ ] **Task 4.1**: Build `frontend/src/app/[locale]/admin/analytics/page.tsx` with unmistakable clickable period filter tabs (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month` `YYYY-MM`, `all`).
- [ ] **Task 4.2**: Render the 4 Financial Summary Cards (with period-over-period `%` deltas) and 5 Real-Time Traffic KPI Cards (with emerald `animate-ping` live visitor beacon).
- [ ] **Task 4.3**: Build the zero-dependency Interactive Cubic Bézier SVG Area Chart (`Financial Revenue & Net Profit ($)` vs. `Visitors & Pageviews`) with linear gradient fills and hover crosshair tooltips.
- [ ] **Task 4.4**: Build the Course & 4-Tier Draw Track Engagement Matrix (with `#1` gold badge), 5-Stage Learner-to-Buyer & Affiliate Conversion Funnel, and Geographic & Device/OS/Browser Breakdown cards.
- [ ] **Task 4.5**: Render the collapsible Day-by-Day Financial Breakdown Table (`daily_series`) and Last 10 Winners Ticket Revenue Audit Table (`last_10_winners`), enforcing all 5 UI states (`Idle`, `Loading`, `Success`, `Error`, `Empty`) and 100% CSS Logical Properties.

---

## 6. Phase 5: Quality Verification, Negative Testing & Pre-Flight Clearance

- [ ] **Task 5.1**: Create backend feature test `backend/tests/Feature/AdminAnalyticsAndTelemetryTest.php` verifying Sanctum + capability authorization (`401`/`403` for unauthorized users), SHA-256 IP anonymization (zero raw IP stored), integer-cent financial accuracy, course/funnel metrics, and period filtering.
- [ ] **Task 5.2**: Update `frontend/src/tests/DrawTracksAndMarketingUiInvariants.test.ts` and create `frontend/src/tests/AdminAnalyticsSuiteInvariants.test.ts` verifying `/admin` separation, `/admin/analytics` route and nav tab registration, SVG chart, and 100% CSS Logical Properties.
- [ ] **Task 5.3**: Run full verification suites (`php artisan test`, `npx tsc --noEmit`, `node --test`) and confirm 100% pass rate.

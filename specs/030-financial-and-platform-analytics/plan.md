# Implementation Plan: Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

**Feature ID**: `030-financial-and-platform-analytics`  
**Plan Version**: 1.0.0  
**Status**: Approved  
**Pre-Coding Blueprint**: [`docs/precode/030-financial-and-platform-analytics/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/030-financial-and-platform-analytics/)

---

## 1. Architectural Blueprint & File Map

```
d:\Work Projects\Knzin Project\
├── backend/
│   ├── app/
│   │   ├── Http/
│   │   │   └── Controllers/
│   │   │       ├── TelemetryController.php             # [NEW] Public rate-limited beacon ingestion (SHA-256 IP anonymization)
│   │   │       └── Admin/
│   │   │           └── AdminAnalyticsController.php    # [NEW] Unified Financial, Commercial & Traffic Analytics API
│   │   └── Models/
│   │       ├── AnalyticsSession.php                    # [NEW] Anonymized visitor session model
│   │       └── AnalyticsPageview.php                   # [NEW] Anonymized pageview & course/draw engagement model
│   ├── database/
│   │   ├── migrations/
│   │   │   └── 2026_10_24_000001_create_analytics_tables.php # [NEW] Creates analytics_sessions & analytics_pageviews
│   │   └── seeders/
│   │       └── AnalyticsSeeder.php                     # [NEW] Realistic KNZiN regional & course traffic seeder
│   ├── routes/
│   │   └── api.php                                     # [MODIFIED] Registers POST /telemetry/collect & GET /admin/analytics
│   └── tests/
│       └── Feature/
│           └── AdminAnalyticsAndTelemetryTest.php      # [NEW] Feature tests for RBAC, IP hashing, and financial/funnel math
│
└── frontend/
    ├── messages/
    │   ├── ar.json                                     # [MODIFIED] Adds admin.nav.analytics & admin.analytics.* keys
    │   └── en.json                                     # [MODIFIED] Adds admin.nav.analytics & admin.analytics.* keys
    └── src/
        ├── app/
        │   └── [locale]/
        │       └── admin/
        │           ├── page.tsx                        # [MODIFIED] Removes inline financial section; keeps operational dashboard
        │           └── analytics/
        │               └── page.tsx                    # [NEW] Dedicated Financial, Commercial & Website Analytics Suite
        ├── components/
        │   └── admin/
        │       └── AdminNav.tsx                        # [MODIFIED] Registers BarChart3 icon for /admin/analytics
        ├── hooks/
        │   └── admin/
        │       └── useAdminAnalytics.ts                # [NEW] React Query hook for GET /api/v1/admin/analytics
        ├── lib/
        │   ├── telemetry.ts                            # [NEW] Privacy-preserving sendBeacon client helper (<1.5 kB)
        │   └── admin/
        │       └── nav.ts                              # [MODIFIED] Adds 'analytics' to ADMIN_NAV_ITEMS & ADMIN_NAV_GROUPS
        └── tests/
            ├── DrawTracksAndMarketingUiInvariants.test.ts # [MODIFIED] Points financial audit assertions to /admin/analytics
            └── AdminAnalyticsSuiteInvariants.test.ts   # [NEW] Verifies dashboard separation, SVG chart, and RTL logical CSS
```

---

## 2. Requirement to Technical Decision Mapping

| Requirement | Technical Solution | Exact Target File |
| :--- | :--- | :--- |
| **FR-101: Dashboard Separation & Side Panel Tab** | Remove `<section data-testid="admin-financial-command-center">` from `/admin/page.tsx` and add `{ id: 'analytics', path: '/admin/analytics', icon: 'BarChart3', requiredCapabilities: ['manage_platform_settings'] }` directly below `dashboard`. | `frontend/src/app/[locale]/admin/page.tsx`, `frontend/src/lib/admin/nav.ts`, `frontend/src/components/admin/AdminNav.tsx` |
| **FR-102: Executive Financial & Traffic KPI Cards** | Render 4 Financial KPI Cards (`Gross Sales & Tickets`, `40% Commissions`, `Net Profit 60%/100%`, `Winners Split`) + 5 Traffic KPI Cards (`Live Visitors` with `animate-ping`, `Unique Visitors`, `Pageviews`, `Avg Duration`, `Bounce Rate`) with period-over-period `%` delta badges. | `frontend/src/app/[locale]/admin/analytics/page.tsx` |
| **FR-103: Interactive SVG Area Chart** | Zero-dependency cubic Bézier SVG Area Chart (`h-[280px]`) with `<linearGradient>`, mode toggle (`Financial ($)` vs. `Traffic`), and hover crosshair tooltip. | `frontend/src/app/[locale]/admin/analytics/page.tsx` |
| **FR-104: Clickable Period Filter Tabs** | High-contrast segmented filter bar (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month` `YYYY-MM`, `all`) driving `useAdminAnalytics(period, month)`. | `frontend/src/app/[locale]/admin/analytics/page.tsx`, `frontend/src/hooks/admin/useAdminAnalytics.ts` |
| **FR-105: Course & Draw Track Engagement Matrix** | Ranked progress matrix for KNZiN Courses (`order_items` + `analytics_pageviews`) and 4 Draw Tracks (`monthly`, `weekly`, `daily`, `hourly`) with a gold `#1` badge. | `backend/app/Http/Controllers/Admin/AdminAnalyticsController.php`, `frontend/src/app/[locale]/admin/analytics/page.tsx` |
| **FR-106: Geographic Distribution** | Regional visitor & buyer breakdown across Iraq (`IQ`), Sudan (`SD`), Saudi Arabia (`SA`), UAE (`AE`), Egypt (`EG`), Jordan (`JO`), and International hubs. | `backend/app/Http/Controllers/Admin/AdminAnalyticsController.php`, `frontend/src/app/[locale]/admin/analytics/page.tsx` |
| **FR-107: Device, OS & Browser Split** | Visual percentage bar breakdown for `Mobile` / `Desktop` / `Tablet`, OS (`Android`, `iOS`, `Windows`, `macOS`), and Browsers (`Chrome`, `Safari`, `Firefox`, `Edge`). | `backend/app/Http/Controllers/Admin/AdminAnalyticsController.php`, `frontend/src/app/[locale]/admin/analytics/page.tsx` |
| **FR-108: 5-Stage Conversion Funnel** | Computes real counts & conversion rates across `Visitors` $\rightarrow$ `Registered Learners` $\rightarrow$ `Checkouts Initiated` $\rightarrow$ `Completed Buyers ($2/$10)` $\rightarrow$ `Active 40% Affiliates`. | `backend/app/Http/Controllers/Admin/AdminAnalyticsController.php`, `frontend/src/app/[locale]/admin/analytics/page.tsx` |
| **FR-109: Daily Financial & Winner Audit Tables** | Responsive `daily_series` breakdown table (with 7-day / all-days toggle) and `last_10_winners` ticket revenue audit table. | `frontend/src/app/[locale]/admin/analytics/page.tsx` |
| **FR-110: Privacy-Preserving Telemetry Ingestion** | `navigator.sendBeacon` helper (`telemetry.ts`) + rate-limited `POST /api/v1/telemetry/collect` hashing IP with daily salt (`hash('sha256', ...)`). | `frontend/src/lib/telemetry.ts`, `backend/app/Http/Controllers/TelemetryController.php` |
| **FR-111: Unified Admin Analytics API** | Sanctum + `manage_platform_settings` guarded `GET /api/v1/admin/analytics` returning integer-cent financial, commercial, funnel, and traffic metrics. | `backend/app/Http/Controllers/Admin/AdminAnalyticsController.php`, `backend/routes/api.php` |
| **FR-112: 5-State UI Matrix & Logical RTL/LTR** | Explicit `Idle`, `Loading` skeleton, `Success`, `Error` retry banner, and `Empty` state renders with 100% CSS Logical Properties and `<bdi dir="ltr">`. | `frontend/src/app/[locale]/admin/analytics/page.tsx` |

---

## 3. Database Schema & Migration Execution

- **`analytics_sessions`**: `id` (UUID PK), `session_hash` (unique), `visitor_hash` (indexed), `country_code` (indexed), `region_name`, `device_type`, `browser`, `os`, `page_count`, `duration_seconds`, `is_bounce`, `started_at` (indexed), `last_seen_at` (indexed), `timestamps`.
- **`analytics_pageviews`**: `id` (UUID PK), `session_id` (UUID FK $\rightarrow$ `analytics_sessions.id` `ON DELETE CASCADE`), `page_path`, `locale`, `target_type`, `target_slug`, `referrer_domain`, `duration_seconds`, `visited_at` (indexed), `timestamps`.

---

## 4. Verification & Testing Gates

1. **Pre-Coding Pillar Gate**: `python D:\Skills\.agents\scripts\agent_os.py precode audit docs/precode/030-financial-and-platform-analytics` passes 8/8 (`100%`).
2. **Backend Feature Tests**: `php artisan test --filter=AdminAnalyticsAndTelemetryTest` verifies capability authorization (`401`/`403`), SHA-256 IP anonymization, period filtering, integer-cent revenue/commission/profit math, course ranking, and conversion funnel accuracy.
3. **Frontend Invariant & Type Gates**: `npx tsc --noEmit` and `node --import tsx --test src/tests/AdminAnalyticsSuiteInvariants.test.ts src/tests/DrawTracksAndMarketingUiInvariants.test.ts` exit with code `0`.

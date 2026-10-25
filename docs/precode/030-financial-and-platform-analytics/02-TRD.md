# 02 — Technical Requirements Document (TRD): Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

## 1. System Topology & Rendering Strategy

- **Frontend Architecture**: Next.js 16 App Router (`frontend/src/app/[locale]/admin/analytics/page.tsx`) rendered as a Client Component (`'use client'`) wrapped in `<AdminGuard requiredCapability="manage_platform_settings">` inside the shared `<AdminShell>` layout (`frontend/src/app/[locale]/admin/layout.tsx`).
- **Dashboard Separation**:
  - `frontend/src/app/[locale]/admin/page.tsx`: Retains the operational overview (Welcome header, Live Platform Operational Metrics, Immediate Operations Hub, Admin Modules, and Recent Security Audit Trail) and removes the inline `admin-financial-command-center` section, replacing it with a compact bridge link to `/[locale]/admin/analytics`.
  - `frontend/src/app/[locale]/admin/analytics/page.tsx`: Houses the complete **Financial, Commercial & Website Analytics Suite** with interactive period filter tabs, 4 Financial KPI cards, 5 Traffic KPI cards, zero-dependency SVG Area Chart, Course & Draw Track Engagement Matrix, 5-stage Conversion Funnel, Geographic & Device Breakdown, Day-by-Day Profit Breakdown Table, and Last 10 Winners Ticket Revenue Audit Table.
- **Client Telemetry Beacon**:
  - `frontend/src/lib/telemetry.ts` + `frontend/src/components/providers/TelemetryProvider.tsx`: Dispatches lightweight, non-blocking pageview beacons on public route changes via `navigator.sendBeacon` (falling back to `fetch(..., { keepalive: true })`), automatically skipping `/admin/*` routes and respecting `navigator.connection.saveData`.
- **Backend API Architecture**:
  - **Admin Analytics Endpoint**: `GET /api/v1/admin/analytics` handled by `App\Http\Controllers\Admin\AdminAnalyticsController@index`, reusing and extending the financial aggregation service logic from `AdminSettingsController::buildFinancialAnalytics` while adding period-over-period deltas, course & draw track rankings, 5-stage conversion funnel metrics, and telemetry aggregations (`analytics_sessions`, `analytics_pageviews`).
  - **Backward Compatibility**: `GET /api/v1/admin/settings` (`AdminSettingsController@show`) continues returning `financial_analytics` so existing backend integration tests (`AdminSettingsTest`, `DrawTracksAndMarketingUiTest`) remain 100% green without regression.
  - **Public Telemetry Ingestion Endpoint**: `POST /api/v1/telemetry/collect` handled by `App\Http\Controllers\TelemetryController@collect` under `throttle:120,1` rate limiting.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in Feature `030-financial-and-platform-analytics` |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 16 (App Router) + React 19 + TypeScript | `/[locale]/admin/analytics/page.tsx`, `useAdminAnalytics.ts`, `telemetry.ts` |
| **Styling & Tokens** | Tailwind CSS v4 + `MASTER.md` Obsidian/Light Tokens | 60-30-10 surface hierarchy (`bg-app-bg`, `bg-surface`, `bg-surface-card`, `text-primary`), 100% CSS Logical Properties |
| **Charting Engine** | Native Zero-Dependency React SVG (`cubic-bezier` path) | Interactive SVG Area & Line Chart with linear gradients and hover crosshair tooltip (0 kB external chart library bloat) |
| **Internationalization** | `next-intl` (`/ar` RTL & `/en` LTR) | Bilingual labels in `ar.json` & `en.json`, `X-Locale` header propagation, `<bdi dir="ltr">` numerical isolation |
| **Backend Framework** | Laravel 12 (PHP 8.3/8.4) | `AdminAnalyticsController.php`, `TelemetryController.php`, `AnalyticsSession.php`, `AnalyticsPageview.php` |
| **Database** | MySQL 8 / SQLite (Test) via Eloquent ORM | Integer-cent financial aggregations (`orders`, `order_items`, `affiliate_ledger_entries`, `tickets`, `draw_winners`) + indexed `analytics_sessions` & `analytics_pageviews` |
| **Authentication & RBAC** | Laravel Sanctum + `AdminCapabilities` | `auth:sanctum`, `admin.principal`, and `admin.capability:manage_platform_settings` on `GET /api/v1/admin/analytics` |

---

## 3. Third-Party APIs & External Dependencies

- **Zero External Tracking / Zero Third-Party APIs**:
  - All financial, commercial, and web traffic analytics are 100% first-party and self-hosted within KNZiN's Laravel + MySQL backend.
  - No external JavaScript SDKs, Google Analytics scripts, or third-party chart packages are added.

---

## 4. Security Boundary Invariants

1. **Server-Side Capability Enforcement (Anti-IDOR & RBAC)**:
   - `GET /api/v1/admin/analytics` MUST be guarded by `['auth:sanctum', 'admin.principal', 'admin.capability:' . AdminCapabilities::MANAGE_PLATFORM_SETTINGS]`.
   - Unauthenticated users receive `401 Unauthorized`; authenticated non-admin learners or admins lacking `manage_platform_settings` receive `403 Forbidden`.
2. **Privacy-Preserving Salted SHA-256 IP Anonymization**:
   - `POST /api/v1/telemetry/collect` MUST NEVER store raw visitor IP addresses in the database.
   - Visitor identity is derived exclusively via a daily-rotating irreversible hash:
     ```php
     $dailySalt = config('app.key') . ':' . now()->toDateString();
     $visitorHash = hash('sha256', $request->ip() . '|' . $request->userAgent() . '|' . $dailySalt);
     ```
3. **Strict Input Validation & Rate Limiting on Telemetry Ingestion**:
   - `POST /api/v1/telemetry/collect` is rate-limited via `throttle:120,1`.
   - All string inputs (`path`, `referrer`, `country_code`, `region`, `device_type`, `browser`, `os`, `session_token`) are strictly validated, length-capped, and stripped of HTML tags (`strip_tags`).
4. **Zero-Float Integer-Cent Financial Math**:
   - All monetary aggregations (`gross_course_sales_cents`, `bundle_sales_cents`, `part_sales_cents`, `promoter_commission_40_cents`, `platform_net_profit_cents`, `order_revenue_cents`) MUST be computed and transmitted as integer cents (`int`), formatted to `$X,XXX.XX` USD only at presentation time.

---

## 5. Performance & Low-Bandwidth Budgets (`/data-saver`)

- **LCP (Largest Contentful Paint)**: $\le 2.0\text{s}$ on desktop and mobile; SVG chart container uses fixed aspect ratio dimensions to guarantee **Cumulative Layout Shift (`CLS`) = `0.00`**.
- **INP (Interaction to Next Paint)**: $\le 120\text{ms}$ when switching period filter tabs (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month`, `all`) or hovering across SVG chart points.
- **Client Telemetry Footprint**: `< 1.5 kB` gzipped; skips execution when `navigator.connection?.saveData === true` or on `/admin/*` paths.
- **Database Query Efficiency**: Indexed lookups on `analytics_sessions(started_at, last_seen_at)` and `analytics_pageviews(visited_at, target_type, target_slug)` plus grouped `DATE(created_at)` aggregations on `orders` and `affiliate_ledger_entries` (zero N+1 queries).

# 03 — App Flow & UX State Machine (`03-APP_FLOW.md`): Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

## 1. Route & Endpoint Map

| Surface / Layer | Route / Endpoint | Access Guard | Purpose |
| :--- | :--- | :--- | :--- |
| **Admin Overview Page** | `/[locale]/admin` | `AdminGuard` (Any Admin Capability) | Operational Command Center (Welcome header, Live Operational Metrics, Quick Operations Hub, Modules Grid, Audit Trail) — Financial Analytics removed and replaced with a quick bridge card to `/[locale]/admin/analytics`. |
| **Admin Analytics Page** | `/[locale]/admin/analytics` | `AdminGuard` (`manage_platform_settings`) | Dedicated Financial, Commercial & Website Analytics Suite (Period Filter Tabs, 4 Financial KPIs, 5 Traffic KPIs, Interactive SVG Area Chart, Course & Draw Track Engagement Matrix, 5-Stage Conversion Funnel, Geo/Device Split, Day-by-Day Profit Table, Last 10 Winners Audit Table). |
| **Admin Analytics API** | `GET /api/v1/admin/analytics` | `auth:sanctum`, `admin.principal`, `admin.capability:manage_platform_settings` | Returns unified period-filtered financial, commercial, funnel, and web traffic telemetry payload. |
| **Public Telemetry API** | `POST /api/v1/telemetry/collect` | Public (`throttle:120,1`) | Ingests anonymized pageview & session heartbeat events using daily-salted SHA-256 hashes. |

---

## 2. Mermaid UX & Data State Machine

```mermaid
flowchart TD
    A["Public Visitor Browses /[locale], /courses, /draws"] -->|"TelemetryProvider (sendBeacon)"| B["POST /api/v1/telemetry/collect"]
    B -->|"Salted SHA-256 IP Hash"| C[("MySQL: analytics_sessions & analytics_pageviews")]
    D["Learner Completes Checkout ($2 Part / $10 Bundle)"] -->|"OrderService ACID Transaction"| E[("MySQL: orders, order_items, tickets, affiliate_ledger_entries")]
    F["Admin Logs Into /[locale]/admin"] --> G["Admin Sidebar / Mobile Drawer"]
    G -->|"Clicks 'Financial & Platform Analytics' (BarChart3)"| H["/[locale]/admin/analytics"]
    H -->|"useAdminAnalytics(period, month)"| I["GET /api/v1/admin/analytics?period=30d"]
    C --> I
    E --> I
    I --> J{"Response Status"}
    J -->|"200 OK (Data Present)"| K["Render Success State: KPIs + SVG Chart + Matrices + Tables"]
    J -->|"200 OK (Zero Records in Period)"| L["Render Empty State: Zero-Activity Notice + Reset to 'All Time' CTA"]
    J -->|"401 / 403 / 500"| M["Render Error State: Alert Banner + Retry Button"]
    K -->|"Admin Clicks Filter Tab (24h, 7d, 15d, 30d, Month, All)"| I
```

---

## 3. The 5-State UI Matrix (`/[locale]/admin/analytics`)

Every section on `/[locale]/admin/analytics` explicitly implements all 5 UI states:

| UI State | Visual & Behavioral Specification |
| :--- | :--- |
| **1. Idle** | Default resting state initialized to `period = '30d'`, chart mode = `'financial'` (`Revenue & Net Profit ($)`), and `showAllDays = false` (displaying the latest 7 days of the daily series with a toggle to expand all days). Filter tabs clearly highlight the active `30d` tab with a solid amber/primary indicator and checkmark dot. |
| **2. Loading / Pending** | On initial mount or period tab switch, KPI cards display shimmer skeleton placeholders (`animate-pulse bg-surface-elevated rounded-xl`), the SVG chart container preserves its exact `h-[280px]` aspect ratio with a subtle loading spinner overlay (`CLS = 0.00`), and filter buttons remain responsive without page jump. |
| **3. Success** | Renders: (a) 4 Financial KPI Cards with period-over-period `%` deltas, (b) 5 Traffic & Live Visitor Pulse Cards (with emerald `animate-ping` dot), (c) Interactive Cubic Bézier SVG Area Chart with hover crosshair & floating tooltip, (d) Ranked Course & Draw Track Engagement Matrix with `#1` gold badge, (e) 5-Stage Learner-to-Buyer & Affiliate Conversion Funnel, (f) Regional Geo & Device/OS/Browser Breakdowns, (g) Day-by-Day Financial Breakdown Table, and (h) Last 10 Winners Ticket Revenue Audit Table. |
| **4. Error / Rejection** | If `GET /api/v1/admin/analytics` fails (network drop or `500`), renders a high-contrast inline error banner (`role="alert"`) with localized error explanation and a solid **`إعادة المحاولة` / `Retry`** button (`refetch()`). If `401` or `403`, `<AdminGuard>` redirects cleanly to login or renders the unauthorized boundary screen. |
| **5. Empty** | If the selected timeframe (e.g., a specific past month) has zero orders and zero recorded pageviews, renders a clean zero-state illustration inside the chart and tables with a primary **`عرض كل الأوقات (All Time)` / `Reset to All Time`** button that resets `selectedPeriod` to `'all'`. |

---

## 4. Session & Auth Sequence

1. **Admin Session Verification**: When navigating to `/[locale]/admin/analytics`, `<AdminGuard requiredCapability="manage_platform_settings">` verifies the active admin session via `useAdminSession()` and checks `hasCapability(capabilities, 'manage_platform_settings')`.
2. **API Request Authorization**: `useAdminAnalytics` dispatches `GET /api/v1/admin/analytics?period=${period}` via `apiClient`, automatically attaching `Authorization: Bearer <token>` and `X-Locale: <ar|en>`.
3. **Session Timeout Protection**: `<AdminShell>` monitors `remainingSeconds` and displays `<AdminSessionTimeoutModal>` 60 seconds before expiry, preserving work across the admin portal.

---

## 5. Edge & Resilience Protocols

- **Division-by-Zero & Empty Series Guards**:
  - When computing period-over-period percentage deltas (`((current - previous) / previous) * 100`), if `previous === 0`, the backend returns `100.0` when `current > 0` and `0.0` when `current === 0` (never `NaN` or `Infinity`).
  - When rendering the SVG Area Chart with 0 or 1 data point, the SVG coordinate generator safely duplicates the single point horizontally or renders a flat baseline at `y = height` so `path d="..."` never emits `NaN` coordinates.
- **Low-Bandwidth & Offline Resilience**:
  - `telemetry.ts` checks `navigator.onLine === false` and `navigator.connection?.saveData === true` and silently skips non-essential beacons on constrained mobile connections.
  - `useAdminAnalytics` caches responses in React Query (`staleTime: 30_000`) so toggling back to a recently viewed period tab renders instantaneously.

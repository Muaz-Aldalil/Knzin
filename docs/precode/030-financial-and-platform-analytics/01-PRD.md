# 01 — Product Requirements Document (PRD): Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

## 1. Executive Summary & Value Proposition

KNZiN (`كَنزين`) is a bilingual (Arabic/English) EdTech, Promotional Prize Draw, and 40% Instant Affiliate Commission platform where learners purchase educational courses (`$10` Full Bundle = `12` promotional draw tickets, `$2` Single Part = `1` promotional draw ticket), enter 4 programmatic cash draw tracks (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`, `Hourly $100`), and earn `40%` instant sales commissions plus `40%` co-prizes when their referred learners win.

Currently, the **Financial & Ticket Revenue Command Center** is embedded directly inside the main Admin Dashboard overview page (`/[locale]/admin/page.tsx`), crowding operational workflows (pending payouts, co-prize adjudication, KYC approvals, and live draw management) and lacking visual trend curves, course/track engagement rankings, conversion funnels, and first-party visitor telemetry.

This feature (**`030-financial-and-platform-analytics`**) separates all financial and platform analytics from `/[locale]/admin/page.tsx` into a dedicated, first-class **Admin Sidebar Tab (`/admin/analytics` — `التحليلات المالية والإحصائيات` / `Financial & Platform Analytics`)** with the `BarChart3` icon. Adapted from the proven Hadonco `website-analytics` specification and tailored to KNZiN's exact financial and educational domain, the suite provides platform leadership with complete operational visibility across:
1. **Clean Separation of `/admin` vs. `/admin/analytics`**: Keeps `/[locale]/admin` focused strictly on live operational queues and quick actions while moving all financial, ticket, winner revenue audit, and traffic intelligence into `/[locale]/admin/analytics`.
2. **Executive Financial & Real-Time Traffic KPI Cards**:
   - **Financial KPIs**: Gross Course Sales & Paid Tickets (`$10` Bundles vs. `$2` Parts), Distributed `40%` Promoter Commissions (Paid vs. Unpaid balance), Net Platform Profit (`60%` Referred / `100%` Direct), and Triggered (`#KNZ-ADM`) vs. Auto-Random Winners breakdown—each with period-over-period comparison deltas (`+% / -%`).
   - **Real-Time Traffic Pulse**: Active Live Visitors (within the last 5 minutes with an emerald pulsing beacon), Total Unique Visitors, Total Pageviews, Average Session Duration, and Bounce Rate.
3. **Interactive Zero-Dependency SVG Area Chart & Period Filter Bar**:
   - Supports clickable filter tabs for `24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month` (`YYYY-MM` picker), and `all`.
   - Plots smooth cubic Bézier SVG area curves for **Daily Gross Revenue ($)**, **Net Platform Profit ($)**, **40% Promoter Commissions ($)**, and **Visitor/Pageview Traffic** with interactive hover crosshairs and high-contrast floating tooltips.
4. **Course, Part & Draw Track Engagement Matrix**:
   - Replaces industrial sector bars with KNZiN's **Courses & 4 Draw Tracks (`Monthly`, `Weekly`, `Daily`, `Hourly`) Ranking Matrix**, sorted in descending order of revenue and learner engagement, with a gold `#1` badge on the top-performing course/track.
5. **Learner-to-Buyer & 40% Affiliate Conversion Funnel**:
   - Tracks the end-to-end KNZiN commercial pipeline: `Unique Visitors` $\rightarrow$ `Registered Learners` $\rightarrow$ `Course Checkout Initiated` $\rightarrow$ `Completed Course Buyers ($2 Part / $10 Bundle)` $\rightarrow$ `Active 40% Affiliate Partners`.
6. **Geographic Reach & Device/Platform Breakdown**:
   - Tracks regional learner and visitor distribution across key Arab and international markets (Iraq, Sudan, Saudi Arabia, UAE, Egypt, Jordan, and Global hubs) alongside Device Type (`Mobile`, `Desktop`, `Tablet`), OS, and Browser splits using privacy-preserving salted SHA-256 IP hashing (zero raw IP storage, zero third-party cookies).
7. **Day-by-Day Financial Breakdown & Last 10 Winners Ticket Revenue Audit Tables**:
   - Preserves KNZiN's exact integer-cent accounting tables (`daily_series` and `last_10_winners`) inside `/[locale]/admin/analytics`.

---

## 2. Target Personas & User Journeys

- **Primary Persona — Platform Administrator & Executive Owner (`manage_platform_settings`)**:
  - **Pain Point**: Financial tables are currently mixed into the main `/admin` operational overview, and there is no visual trend chart, course popularity ranking, conversion funnel, or live visitor/geographic breakdown.
  - **Core Journey**:
    1. Logs into `/[locale]/admin` and sees a clean, uncluttered operational command center.
    2. Clicks the dedicated **`التحليلات المالية والإحصائيات` (`Financial & Platform Analytics`)** tab (`BarChart3` icon) in the desktop sidebar or mobile drawer to open `/[locale]/admin/analytics`.
    3. Toggles between clickable period filter tabs (`24h`, `7d`, `15d`, `30d`, `This Month`, `Last Month`, `Select Month`, `All Time`).
    4. Inspects the 4 Financial Summary Cards, the 5 Real-Time Traffic Pulse Cards, the Interactive SVG Revenue/Traffic Area Curve, the Course & Draw Track Engagement Matrix, the Learner-to-Buyer Conversion Funnel, the Geographic & Device Breakdown, the Day-by-Day Profit Table, and the Last 10 Winners Ticket Revenue Audit Table.

---

## 3. Functional Requirements (`FR-101` – `FR-112`)

- **FR-101 (P0 — Dedicated Admin Sidebar Navigation & Dashboard Separation)**:
  - Remove the `<section data-testid="admin-financial-command-center">` block from `/[locale]/admin/page.tsx` while keeping the rest of `/[locale]/admin/page.tsx` intact (Welcome header, Live Platform Operational Metrics, Immediate Operations Hub, Admin Modules grid, and Recent Security Audit Logs).
  - Register a dedicated top-level navigation item `analytics` (`/admin/analytics`) with the `BarChart3` icon in `frontend/src/lib/admin/nav.ts` (`ADMIN_NAV_ITEMS`, `ADMIN_NAV_GROUPS`, `ADMIN_NAV_LABELS`), `frontend/src/components/admin/AdminNav.tsx`, `frontend/messages/ar.json`, and `frontend/messages/en.json`, guarded by `manage_platform_settings`.
- **FR-102 (P0 — Executive Financial KPI Cards & Real-Time Visitor Pulse)**:
  - Render the 4 KNZiN Financial Summary Cards (`Gross Course Sales & Tickets`, `40% Promoter Commissions`, `Net Platform Profit 60%/100%`, and `Triggered vs. Auto Random Winners`) with period-over-period percentage delta badges (`+% / -%`).
  - Render the 5 Real-Time & Traffic KPI Cards (`Active Live Visitors` with emerald `animate-ping` beacon within the last 5 minutes, `Unique Visitors`, `Total Pageviews`, `Avg Session Duration`, and `Bounce Rate`).
- **FR-103 (P0 — Interactive Zero-Dependency SVG Area Chart)**:
  - Render a responsive, zero-dependency cubic Bézier SVG Area Chart supporting metric mode switching (`Financial Revenue & Net Profit ($)` vs. `Visitors & Pageviews`) with linear gradient fills, gridlines, and hover/touch inspection crosshairs displaying exact date, Gross Sales (`$`), Net Profit (`$`), 40% Commissions (`$`), Visitors, and Pageviews.
- **FR-104 (P0 — Clickable Period & Month Filter Tabs)**:
  - Provide unmistakable clickable filter tabs (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month` with `YYYY-MM` selector, and `all`) that dynamically update all financial metrics, traffic counters, SVG chart curves, and breakdown tables.
- **FR-105 (P0 — Course, Part & Draw Track Engagement Matrix)**:
  - Rank all active KNZiN courses and the 4 promotional draw tracks (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`, `Hourly $100`) by revenue (`$`), orders/entries, and pageviews with animated progress bars and a gold `#1` badge on the top performer.
- **FR-106 (P0 — Geographic Distribution & Regional Hubs)**:
  - Display visitor and buyer geographic reach across key regional hubs (Iraq, Sudan, Saudi Arabia, UAE, Egypt, Jordan, and International) with visitor counts and percentage share bars.
- **FR-107 (P1 — Device, OS & Browser Breakdown)**:
  - Display visual percentage bar distributions for Device Types (`Mobile`, `Desktop`, `Tablet`), Operating Systems (`Android`, `iOS`, `Windows`, `macOS`), and Browsers (`Chrome`, `Safari`, `Firefox`, `Edge`).
- **FR-108 (P0 — KNZiN Learner-to-Buyer & Affiliate Conversion Funnel)**:
  - Track the 5-stage KNZiN commercial funnel:
    1. **Public Visitors / Sessions** (`analytics_sessions`)
    2. **Registered Active Learners** (`users`)
    3. **Checkout Initiated** (`orders` created)
    4. **Completed Course Buyers (`$2` Part / `$10` Bundle & Tickets Issued)** (`orders` completed/paid)
    5. **Active `40%` Affiliate Promoters** (`referral_attributions` / `affiliate_ledger_entries`)
- **FR-109 (P0 — Day-by-Day Financial Breakdown & Last 10 Winners Ticket Revenue Audit)**:
  - Render the responsive Day-by-Day Profit & `40%` Commission Breakdown table (`daily_series` with Show All / Collapse 7-day toggle) and the Last 10 Winners & Ticket Revenue Audit table (`last_10_winners` with `#KNZ-...` serial links, `Targeted` vs. `Auto Random` mode, `#KNZ-ADM` vs. `Paid Learner Ticket` source, and order revenue in USD).
- **FR-110 (P0 — Privacy-Preserving Client Telemetry Tracker & Ingestion API)**:
  - Implement a lightweight (< 1.5 kB) client telemetry helper (`frontend/src/lib/telemetry.ts`) using `navigator.sendBeacon` (or non-blocking `fetch` keepalive) that respects `navigator.connection.saveData` and sends pageviews to `POST /api/v1/telemetry/collect`.
  - `TelemetryController::collect` hashes visitor IP addresses using a daily rotating `SHA-256` salt (`hash('sha256', $ip . config('app.key') . now()->toDateString())`) so raw IP addresses and PII are never persisted in analytics tables.
- **FR-111 (P0 — Unified Sanctum-Guarded Admin Analytics API)**:
  - Expose `GET /api/v1/admin/analytics` (`AdminAnalyticsController::index`) protected by `auth:sanctum`, `admin.principal`, and `admin.capability:manage_platform_settings`, returning unified `financial_analytics`, `traffic_kpis`, `daily_series`, `course_engagement`, `draw_track_engagement`, `conversion_funnel`, `geography`, `devices`, and `winners_breakdown`.
- **FR-112 (P0 — 5-State UI Matrix & Bidirectional RTL/LTR Symmetry)**:
  - Enforce explicit rendering for `Idle`, `Loading` (shimmer skeletons), `Success`, `Error` (retry banner), and `Empty` states, with 100% CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) and `<bdi dir="ltr">` on all monetary amounts (`$ USD`), percentages, dates, and `#KNZ-...` ticket serials.

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### User Story 1: Dedicated Side Panel Access & Clean Operational Dashboard (US-1)
- **Given** I am logged into the KNZiN Admin Portal with `manage_platform_settings`,
- **When** I visit `/[locale]/admin`,
- **Then** the main dashboard displays the Welcome Header, Live Platform Operational Metrics, Immediate Operations Hub, Admin Modules, and Recent Security Audit Logs **without** the embedded Financial Command Center,
- **And** the desktop sidebar and mobile navigation drawer display the **`التحليلات المالية والإحصائيات` (`Financial & Platform Analytics`)** tab with the `BarChart3` icon linking directly to `/[locale]/admin/analytics`.

### User Story 2: Executive Financial & Real-Time Traffic KPIs with Period Deltas (US-2)
- **Given** I open `/[locale]/admin/analytics`,
- **When** the analytics suite loads,
- **Then** I see the 4 KNZiN Financial KPI cards (`Gross Course Sales & Tickets`, `40% Promoter Commissions`, `Net Platform Profit 60%/100%`, `Triggered vs. Auto Random Winners`) and the 5 Real-Time Traffic cards (`Live Visitors` with emerald `animate-ping` beacon, `Unique Visitors`, `Total Pageviews`, `Avg Session Duration`, `Bounce Rate`),
- **And** each metric card displays its period-over-period growth/change percentage badge.

### User Story 3: Interactive SVG Revenue & Traffic Curve with Clickable Period Filter Tabs (US-3)
- **Given** I am viewing `/[locale]/admin/analytics`,
- **When** I click any period filter tab (`24h`, `7d`, `15d`, `30d`, `This Month`, `Last Month`, `Select Month`, `All Time`) or hover over the SVG Area Chart,
- **Then** the selected filter tab shows a high-contrast active state, all metrics and curves update dynamically, and hovering over any point on the curve displays a high-contrast floating tooltip with exact date, Gross Sales (`$`), Net Profit (`$`), `40%` Commissions (`$`), Visitors, and Pageviews.

### User Story 4: Course & Draw Track Engagement Matrix & Commercial Conversion Funnel (US-4)
- **Given** I scroll to the Commercial Intelligence section on `/[locale]/admin/analytics`,
- **When** I inspect the Course & Draw Track Engagement Matrix and Conversion Funnel,
- **Then** all courses and the 4 draw tracks (`Monthly`, `Weekly`, `Daily`, `Hourly`) are ranked in descending order of performance with a gold `#1` badge on the leader, and the 5-stage conversion funnel (`Visitors -> Learners -> Checkouts -> Completed Buyers -> Active 40% Affiliates`) displays exact counts and conversion rates.

### User Story 5: Day-by-Day Financial Table, Winner Revenue Audit & Privacy-Preserving Telemetry (US-5)
- **Given** public visitors browse KNZiN pages and learners complete course orders,
- **When** telemetry is ingested via `POST /api/v1/telemetry/collect` and I inspect `/[locale]/admin/analytics`,
- **Then** visitor IPs are anonymized via daily-salted SHA-256 hashing (zero raw IP stored), regional and device distributions populate accurately, and the Day-by-Day Financial Breakdown (`daily_series`) and Last 10 Winners Ticket Revenue Audit (`last_10_winners`) tables render in integer-accurate USD (`$`).

---

## 5. Explicitly Out of Scope

- Third-party analytics trackers (Google Analytics, Meta Pixel, Hotjar) or external cookie banners.
- Storing raw, unhashed visitor IP addresses or personally identifiable browsing history in `analytics_sessions`.
- Displaying Iraqi Dinar (`IQD`) anywhere in financial analytics (all monetary figures are strictly in `$ USD` backed by integer cents).
- Modifying the core `40%` commission calculation or ACID ledger math in `OrderService` / `AffiliateService`.

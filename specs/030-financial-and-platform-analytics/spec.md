# Feature Specification: Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

**Feature ID**: `030-financial-and-platform-analytics`  
**Specification Version**: 1.0.0  
**Created**: 2026-10-24  
**Status**: Approved & Clarified (0 Open Ambiguities)  
**Pre-Coding Blueprint**: [`docs/precode/030-financial-and-platform-analytics/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/030-financial-and-platform-analytics/)  
**Reference Blueprint Adapted**: Hadonco `website-analytics` Specification (`D:\Work Projects\Hadonco\specs\website-analytics`)

---

## 1. Executive Summary

KNZiN (`كَنزين`) is a bilingual (Arabic/English) EdTech, Promotional Prize Draw, and 40% Instant Affiliate Commission platform where learners purchase educational courses (`$10` Full Bundle = `12` promotional draw tickets, `$2` Single Part = `1` promotional draw ticket), enter 4 programmatic cash draw tracks (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`, `Hourly $100`), and earn `40%` instant commissions plus `40%` co-prizes when their referred learners win.

This feature separates the **Financial & Ticket Revenue Command Center** out of the main Admin Overview dashboard (`/[locale]/admin/page.tsx`) into its own dedicated Admin Sidebar Tab (`/[locale]/admin/analytics` — `التحليلات المالية والإحصائيات` / `Financial & Platform Analytics` with the `BarChart3` icon), while expanding it into a complete **Financial, Commercial & Website Analytics Suite** adapted from the Hadonco `website-analytics` specification to suit KNZiN's domain:

1. **Clean Separation of `/admin` vs. `/admin/analytics`**:
   - `/[locale]/admin` remains a focused operational command center (Welcome header, Live Platform Operational Metrics, Immediate Operations Hub, Admin Modules, and Recent Security Audit Trail) without embedded financial tables.
   - `/[locale]/admin/analytics` becomes the dedicated executive destination for financial revenue, `40%` promoter commissions, `60%/100%` net platform profit, winner revenue audits, course & draw track engagement rankings, commercial conversion funnels, and privacy-preserving web traffic intelligence.
2. **Executive Financial KPI Cards & Real-Time Traffic Pulse**:
   - **4 Financial Summary Cards**: Gross Course Sales & Paid Tickets (`$10` Bundles vs. `$2` Parts), Distributed `40%` Promoter Commissions (Paid vs. Unpaid balance), Net Platform Profit (`60%` Referred / `100%` Direct), and Triggered (`#KNZ-ADM`) vs. Auto-Random Winners breakdown—each displaying period-over-period comparison deltas (`+% / -%`).
   - **5 Real-Time & Traffic KPI Cards**: Active Live Visitors (within the last 5 minutes with an emerald `animate-ping` beacon), Unique Visitors, Total Pageviews, Average Session Duration, and Bounce Rate.
3. **Interactive Zero-Dependency SVG Area Chart & Clickable Period Filter Tabs**:
   - Unmistakable clickable segmented filter tabs (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month` `YYYY-MM`, and `all`).
   - Smooth cubic Bézier SVG Area Chart plotting **Daily Gross Revenue ($)**, **Net Platform Profit ($)**, **40% Promoter Commissions ($)**, and **Visitor/Pageview Traffic** with interactive hover crosshairs and high-contrast floating tooltips.
4. **Course & 4-Tier Draw Track Engagement Matrix**:
   - Ranks KNZiN's active courses and 4 promotional draw tracks (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`, `Hourly $100`) in descending order of revenue (`$`), orders, tickets issued, and pageviews—with a gold `#1` badge on the top performer.
5. **5-Stage Learner-to-Buyer & 40% Affiliate Conversion Funnel**:
   - Tracks the commercial journey from `Unique Visitors` $\rightarrow$ `Registered Learners` $\rightarrow$ `Checkout Initiated` $\rightarrow$ `Completed Course Buyers ($2 Part / $10 Bundle)` $\rightarrow$ `Active 40% Affiliate Partners`.
6. **Geographic Distribution & Device/Platform Split**:
   - Tracks regional distribution across key Arab and global markets (Iraq, Sudan, Saudi Arabia, UAE, Egypt, Jordan, and International) and Device/OS/Browser splits using first-party, daily-salted SHA-256 IP hashing (zero raw IP storage, zero third-party cookies).
7. **Day-by-Day Financial Breakdown & Last 10 Winners Ticket Revenue Audit Tables**:
   - Preserves KNZiN's integer-cent `daily_series` and `last_10_winners` audit tables inside `/[locale]/admin/analytics`.

---

## 2. User Stories & Acceptance Criteria (`Given / When / Then`)

### User Story 1: Side Panel Access & Dashboard Separation (US-1 — Priority: P0)
As an authenticated platform administrator (`manage_platform_settings`),  
I want Financial & Platform Analytics separated from the main `/admin` dashboard into its own `/admin/analytics` sidebar tab,  
So that `/admin` stays focused on daily operations while `/admin/analytics` provides a dedicated executive intelligence workspace.

- **Scenario 1.1: Clean Operational Dashboard (`/admin`)**
  - **Given** I am logged into `/[locale]/admin`,
  - **When** the main dashboard renders,
  - **Then** the inline `admin-financial-command-center` section is no longer rendered inside `/[locale]/admin/page.tsx`,
  - **And** the Welcome Header, Live Platform Operational Metrics, Immediate Operations Hub, Admin Modules, and Recent Security Audit Logs remain intact with a quick bridge link to `/[locale]/admin/analytics`.
- **Scenario 1.2: Dedicated Sidebar & Mobile Drawer Navigation Tab (`/admin/analytics`)**
  - **Given** I am logged into the admin portal on desktop or mobile,
  - **When** I inspect the sidebar navigation or mobile drawer,
  - **Then** I see the **`التحليلات المالية والإحصائيات` (`Financial & Platform Analytics`)** link with the `BarChart3` icon positioned directly beneath `Dashboard`,
  - **And** clicking the link routes seamlessly to `/[locale]/admin/analytics`.

---

### User Story 2: Executive Financial KPIs & Real-Time Visitor Pulse (US-2 — Priority: P0)
As an executive reviewing KNZiN revenue and platform demand,  
I want to view both financial accounting cards and live visitor traffic cards with period-over-period growth deltas,  
So that I can audit net profit, `40%` promoter commissions, and live learner traffic at a glance.

- **Scenario 2.1: 4 Financial Summary Cards with Deltas**
  - **Given** I open `/[locale]/admin/analytics`,
  - **When** the dashboard renders,
  - **Then** I see the 4 Financial KPI cards:
    1. **Gross Course Sales & Paid Tickets** (`$10` Bundle revenue/count, `$2` Part revenue/count, total paid tickets issued)
    2. **Distributed `40%` Promoter Commissions** (Paid out vs. Unpaid balance, benefited promoters count)
    3. **Net Platform Profit (`60%` / `100%`)** (Direct sales `100%`, Referred sales gross, completed orders count)
    4. **Triggered vs. Auto Random Winners** (`#KNZ-ADM` reserve pool vs. real paid learner winners and USD prize valuations)
  - **And** each card displays a period-over-period comparison percentage delta badge.
- **Scenario 2.2: 5 Real-Time Traffic & Engagement Cards with Live Beacon**
  - **Given** visitors are browsing the platform,
  - **When** I inspect the Traffic Pulse row on `/[locale]/admin/analytics`,
  - **Then** I see 5 traffic cards: **Active Live Visitors** (with an emerald `animate-ping` beacon for activity within the last 5 minutes), **Total Unique Visitors**, **Total Pageviews**, **Average Session Duration**, and **Bounce Rate**.

---

### User Story 3: Interactive SVG Revenue & Traffic Curve with Clickable Period Filter Tabs (US-3 — Priority: P0)
As an administrator analyzing daily revenue and traffic trends,  
I want unmistakable clickable period filter tabs and an interactive SVG area curve chart,  
So that I can filter by timeframe and inspect exact daily revenue, profit, commissions, and visitor numbers on hover.

- **Scenario 3.1: Clickable Segmented Period Filter Tabs**
  - **Given** I am viewing `/[locale]/admin/analytics`,
  - **When** I click `"24h"`, `"Last 7 Days"`, `"Last 15 Days"`, `"Last 30 Days"`, `"This Month"`, `"Last Month"`, `"Select Month (YYYY-MM)"`, or `"All Time"`,
  - **Then** the clicked tab displays a high-contrast active state and all KPI cards, SVG curves, rankings, and tables update to reflect the selected period.
- **Scenario 3.2: Interactive SVG Area Curve & Hover Crosshair Tooltip**
  - **Given** the SVG Area Chart is rendered on `/[locale]/admin/analytics`,
  - **When** I hover or tap any point along the timeline (or toggle between `Financial Revenue ($)` and `Visitors & Pageviews` chart modes),
  - **Then** a vertical crosshair and high-contrast floating card display the exact date, Gross Sales (`$`), Net Platform Profit (`$`), `40%` Promoter Commissions (`$`), Unique Visitors, and Pageviews.

---

### User Story 4: Course & Draw Track Engagement Matrix & Commercial Conversion Funnel (US-4 — Priority: P0)
As a product owner optimizing course sales and promotional draws,  
I want to see which courses and draw tracks generate the highest revenue and engagement alongside the learner-to-buyer conversion funnel,  
So that I can identify top-performing courses and conversion bottlenecks.

- **Scenario 4.1: Ranked Courses & 4 Draw Tracks Engagement Matrix**
  - **Given** the Engagement Matrix section is displayed on `/[locale]/admin/analytics`,
  - **When** I inspect the Courses tab or Draw Tracks (`Monthly $100k`, `Weekly $30k`, `Daily $6k`, `Hourly $100`) tab,
  - **Then** items are ranked in descending order of revenue/engagement with animated progress bars,
  - **And** the `#1` ranked item is highlighted with a gold champion badge.
- **Scenario 4.2: 5-Stage KNZiN Commercial Conversion Funnel**
  - **Given** the Conversion Funnel card is displayed,
  - **When** I inspect the 5 funnel stages (`Public Visitors` $\rightarrow$ `Registered Learners` $\rightarrow$ `Checkouts Initiated` $\rightarrow$ `Completed Course Buyers ($2/$10)` $\rightarrow$ `Active 40% Affiliates`),
  - **Then** each stage displays its exact count and step-to-step conversion percentage bar.

---

### User Story 5: Geographic Reach, Device Breakdown & Financial Audit Tables (US-5 — Priority: P0)
As an operations director auditing regional reach and daily financial records,  
I want to view geographic/device distributions alongside the Day-by-Day Profit Breakdown and Last 10 Winners Ticket Revenue Audit tables,  
So that I have complete operational and financial transparency in one place.

- **Scenario 5.1: Geographic & Device/OS/Browser Breakdown**
  - **Given** the Geographic Reach and Device Split cards are rendered,
  - **When** I review the breakdowns,
  - **Then** I see visitor and buyer counts across key regional markets (`Iraq`, `Sudan`, `Saudi Arabia`, `UAE`, `Egypt`, `Jordan`, `International`) and percentage bars for `Mobile` vs. `Desktop` vs. `Tablet`, Operating Systems, and Browsers.
- **Scenario 5.2: Day-by-Day Financial Table & Last 10 Winners Revenue Audit Table**
  - **Given** I scroll to the bottom of `/[locale]/admin/analytics`,
  - **When** I inspect the Day-by-Day Financial Breakdown (`daily_series`) and Last 10 Winners Ticket Revenue Audit (`last_10_winners`) tables,
  - **Then** both tables render with responsive mobile card views (`md:hidden`) and desktop tables (`hidden md:block`), collapsible 7-day / all-days toggle, and clickable `#KNZ-...` winning ticket serial links.

---

### User Story 6: Privacy-Preserving Sovereign Telemetry (US-6 — Priority: P0)
As a security-conscious platform owner,  
I want visitor telemetry recorded without third-party cookies or raw IP storage,  
So that learner privacy and platform security are strictly preserved.

- **Scenario 6.1: Daily-Salted SHA-256 IP Anonymization**
  - **Given** any public visitor lands on a KNZiN page,
  - **When** `POST /api/v1/telemetry/collect` ingests the beacon,
  - **Then** the server hashes the IP with a daily rotating salt (`visitor_hash`) before persisting to `analytics_sessions`,
  - **And** no raw IP address or PII is stored in `analytics_sessions` or `analytics_pageviews`.

---

## 3. Functional Requirements (`FR-101` – `FR-112`)

- **FR-101**: Remove `admin-financial-command-center` from `frontend/src/app/[locale]/admin/page.tsx` and register a dedicated `/admin/analytics` navigation link (`BarChart3` icon) in `frontend/src/lib/admin/nav.ts`, `frontend/src/components/admin/AdminNav.tsx`, `ar.json`, and `en.json`.
- **FR-102**: Render 4 Executive Financial KPI cards (`Gross Course Sales & Tickets`, `40% Promoter Commissions`, `Net Platform Profit 60%/100%`, `Triggered vs. Auto Random Winners`) and 5 Traffic KPI cards (`Live Visitors` with emerald `animate-ping` beacon, `Unique Visitors`, `Pageviews`, `Avg Session Duration`, `Bounce Rate`) with period-over-period `%` deltas.
- **FR-103**: Render a custom zero-dependency SVG Area Chart with cubic Bézier curves, dynamic gradient fills, metric switcher (`Financial ($)` vs. `Traffic`), and hover inspection crosshair tooltip.
- **FR-104**: Render unmistakable clickable period filter tabs (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month` with `YYYY-MM` dropdown, `all`) updating all dashboard sections.
- **FR-105**: Render the KNZiN Course & 4-Tier Draw Track Engagement Matrix with animated progress bars and a `#1` gold badge.
- **FR-106**: Render the Regional Geographic Distribution table covering Iraq, Sudan, Saudi Arabia, UAE, Egypt, Jordan, and International hubs.
- **FR-107**: Render the Device, OS, and Browser distribution bars (`Mobile`, `Desktop`, `Tablet`, `Android`, `iOS`, `Windows`, `macOS`, `Chrome`, `Safari`, `Firefox`, `Edge`).
- **FR-108**: Render the 5-stage KNZiN Commercial Conversion Funnel (`Visitors` $\rightarrow$ `Learners` $\rightarrow$ `Checkouts` $\rightarrow$ `Completed Buyers ($2/$10)` $\rightarrow$ `Active 40% Affiliates`).
- **FR-109**: Render the Day-by-Day Financial Breakdown table (`daily_series`) and Last 10 Winners Ticket Revenue Audit table (`last_10_winners`) inside `/[locale]/admin/analytics`.
- **FR-110**: Implement lightweight client telemetry beacon (`frontend/src/lib/telemetry.ts`) and rate-limited backend ingestion endpoint `POST /api/v1/telemetry/collect` (`TelemetryController@collect`) with daily-salted SHA-256 IP hashing.
- **FR-111**: Implement Sanctum + `manage_platform_settings` capability-guarded aggregation endpoint `GET /api/v1/admin/analytics` (`AdminAnalyticsController@index`).
- **FR-112**: Enforce 5-State UI resilience (`Idle`, `Loading` skeleton, `Success`, `Error` retry, `Empty` state) and 100% RTL/LTR CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `<bdi dir="ltr">`).

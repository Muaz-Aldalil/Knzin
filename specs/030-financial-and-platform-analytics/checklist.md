# Quality Checklist: Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

**Feature ID**: `030-financial-and-platform-analytics`  
**Checklist Version**: 1.0.0  
**Status**: Completed & Verified

---

## 1. Functional & Architectural Verification
- [x] Financial Command Center is cleanly removed from `/[locale]/admin/page.tsx`, keeping the main `/admin` dashboard focused on live operational queues.
- [x] Admin side panel and mobile drawer display the **`التحليلات المالية والإحصائيات` (`Financial & Platform Analytics`)** tab with the `BarChart3` icon linking to `/[locale]/admin/analytics`.
- [x] 4 Financial KPI Cards (`Gross Course Sales & Tickets`, `40% Promoter Commissions`, `Net Platform Profit 60%/100%`, `Triggered vs. Auto Random Winners`) and 5 Traffic KPI Cards (`Live Visitors`, `Unique Visitors`, `Pageviews`, `Avg Duration`, `Bounce Rate`) compute accurately.
- [x] Clickable period filter tabs (`24h`, `7d`, `15d`, `30d`, `this_month`, `last_month`, `month` `YYYY-MM`, `all`) dynamically update all metrics and tables.
- [x] Course & Draw Track Engagement Matrix ranks items by performance with a gold `#1` badge.
- [x] KNZiN Commercial & Learner Conversion Funnel displays real database counts and step conversion percentages.
- [x] Day-by-Day Financial Breakdown (`daily_series`) and Last 10 Winners Ticket Revenue Audit (`last_10_winners`) tables render inside `/[locale]/admin/analytics` with UTF-8 BOM CSV export.

## 2. Security, Privacy & Financial Integrity Gates
- [x] Raw IP addresses are NEVER stored in plain text (`AnalyticsEventController` enforces daily-salted SHA-256 hashing into `visitor_hash`).
- [x] Ingestion endpoint `POST /api/v1/analytics/event` enforces rate limiting (`throttle:60,1`).
- [x] Reporting endpoints `GET /api/v1/admin/analytics` and `GET /api/v1/admin/analytics/export` are strictly protected by `auth:sanctum`, `admin.principal`, and `admin.capability:manage_platform_settings`.
- [x] All monetary figures are computed in integer cents (`int`) and displayed exclusively in `$ USD` (zero floating-point drift, zero IQD leakage).

## 3. UI/UX, 5-State Matrix & RTL/LTR Logical Symmetry (`/rtl-logical-guard`)
- [x] Period filter tabs have unmistakable clickable tab/pill affordance (`bg-amber-500 text-slate-950` active state, `role="tab"`, `aria-selected`, `cursor-pointer`).
- [x] Live Visitor beacon uses a dual-ring emerald pulse (`animate-ping`).
- [x] All 5 UI states (`Idle`, `Loading` skeleton, `Success`, `Error` retry banner, `Empty` state) are explicitly handled.
- [x] Zero physical directional utility classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`); 100% CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`).
- [x] All currency figures (`$`), percentages (`%`), dates, and ticket serials (`#KNZ-...`) are wrapped in `<bdi dir="ltr">`.

# Technical Requirements Document (TRD): 038-fullstack-performance-optimization

## 1. System Architecture & Topology
- **Rendering Architecture**: Next.js 16 App Router (Server Components for SSR data pre-fetching & SEO JSON-LD + Client Components hydrated via TanStack React Query `initialData` with explicit `initialDataUpdatedAt`).
- **State Management**: TanStack React Query v5 (`QueryClient` with calibrated `staleTime`, `gcTime`, and adaptive visibility-aware `refetchInterval`) + lightweight external store synchronization for auth and CMS live drafts.
- **API Convention**: RESTful JSend JSON API (`/api/v1/*`) proxied under a single origin via Nginx (`deploy/single-hoster/nginx-unified.conf`) in production/staging and Next.js `rewrites()` in local development.
- **Execution Runtime**: Node.js 20 LTS (`server.js` standalone) + PHP 8.4-FPM (`Laravel 12` with OPcache + compiled config/route/view caches) + Nginx reverse proxy + MySQL 8 / MariaDB (external managed Aiven MySQL over TLS/SSL in Render staging/production).

---

## 2. Technology Stack Selection & Rationale

| Layer | Selected Technology | Version | Rationale & Performance Optimization Role |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js (App Router) + React | `16.x` / `19.x` | Parallel SSR data fetching (`Promise.all`) eliminates client waterfalls; `next/dynamic` splits closed modals/drawers out of initial hydration chunks. |
| **Styling** | Tailwind CSS | `v4.x` | Zero-runtime CSS tokens (`globals.css`), GPU-composited `transform`/`opacity` animations, and 100% CSS Logical Properties for RTL/LTR. |
| **Backend / API** | Laravel REST API + PHP-FPM | `12.x` / `8.4` | Controller-backed routes enable `php artisan route:cache`; short-TTL cache shields hot public endpoints from repetitive remote SSL queries. |
| **Database** | MySQL 8 (Aiven SSL) / MariaDB | `8.0+` | Persistent PDO SSL sockets + composite covering indexes eliminate TLS handshake churn and full-table/JSON scans over network links. |
| **ORM / Query** | Laravel Eloquent + Query Builder | `12.x` | Single-pass conditional SQL aggregates (`SUM(CASE WHEN ...)`) replace 25+ sequential `COUNT`/`SUM` round-trips in analytics and wallet endpoints. |
| **Authentication** | Laravel Sanctum | `4.x` | Server-derived Bearer/cookie token resolution with zero redundant `/admin/me` probes for non-admin learner accounts. |

---

## 3. Third-Party Integrations & External Services
- **Auth Provider**: Google OAuth 2.0 + First-Party OTP / Password + Sanctum Personal Access Tokens.
- **Transactional Email**: SMTP (`smtp.gmail.com` / configured transport) isolated behind 3-second connect timeouts and queued/post-commit fault guards so mail latency never blocks HTTP responses.
- **Object / Media Persistence**: Local `Storage::disk('public')` backed by chunked MySQL recovery tables (`uploaded_media_assets` + `uploaded_media_chunks`) across ephemeral Render container redeploys, accelerated via batched multi-row chunk inserts and direct Nginx static delivery for public image folders.
- **Payments / Billing**: Hosted Stripe Checkout Sessions (integer USD cents + `Idempotency-Key` + non-blocking row locks per `DEC-017`) and sandbox Payment Simulator.

---

## 4. Security Architecture & Boundary Invariants
- **Authentication Derivation**: Never trust client-supplied `user_id`; derive identity strictly from `$request->user('sanctum')` on every protected endpoint.
- **Authorization & Anti-IDOR**: Preserve all `admin.principal`, `admin.capability:*`, `admin.audit_failures`, and `EntitlementService::hasAccess()` checks. Skipping `/api/v1/admin/me` on the frontend for non-admin users is strictly a UI network optimization; every `/api/v1/admin/*` endpoint continues enforcing server-side capability middleware.
- **Public vs. Protected Media Isolation (`MASTER.md` Law 6)**:
  - **Public Image Allowlist**: Only `/storage/courses/*`, `/storage/draws/*`, `/storage/prizes/*`, `/storage/general/*`, and `/storage/avatars/*` with verified raster/SVG image extensions may emit `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` and be served directly by Nginx.
  - **Protected Media Denylist**: `/storage/course-materials/*`, `/storage/course-audio/*`, `/storage/course-videos/*`, payout ID uploads, payout receipts, and all `/api/v1/media/*` endpoints MUST retain `Cache-Control: private, no-store, max-age=0`, `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`, and signed entitlement checks. Executable extensions (`.php`, `.phar`, `.sh`, `.py`, `.pl`, `.cgi`) remain hard-denied in Nginx (`deny all`).
- **Financial Zero-Float Invariant**: All consolidated SQL aggregations in `AdminAnalyticsController` and `AffiliatePayoutService` operate strictly on integer `BIGINT` cents (`CAST(COALESCE(SUM(...), 0) AS SIGNED)`), preserving exact parity with existing financial calculations.

---

## 5. Performance Budgets & Core Web Vitals
- **Largest Contentful Paint (LCP)**: `<= 2.2s` on mobile 4G / deployed Render single-hoster.
- **Interaction to Next Paint (INP)**: `<= 150ms` across catalog filtering, draw accordions, and admin period tabs.
- **Cumulative Layout Shift (CLS)**: `<= 0.05` (SSR pre-hydration of CMS copy, catalog cards, and active draws prevents post-mount text/card jumping).
- **Initial Client XHR Budget on `/[locale]`**:
  - Unauthenticated visitor: `<= 2` background requests on mount (down from `6–7`), with `0` duplicate refetches of SSR-provided catalog/CMS/active-draw payloads.
  - Authenticated learner: `<= 4` background requests on mount (down from `12–14`), with `0` `/admin/me` 403 probes and `0` closed-drawer notification list fetches.
- **Idle Tab Background Polling Budget**: `<= 2` requests/minute on non-draw pages (down from `18+` requests/minute), accelerating automatically to `4s` live-belt sync on `/draws`, `/raffle`, or within `<= 300s` of any draw close.
- **Backend & Database Round-Trip Budget**:
  - `php artisan route:cache`: `0` closure serialization errors (`100%` compiled route table).
  - `GET /api/v1/user/tickets?summary=1`: `<= 2` indexed SQL queries (down from `13+` queries).
  - `GET /api/v1/admin/analytics`: `<= 9` indexed SQL queries on cache miss (down from `28+` queries) and `0` SQL queries within the 15s period cache window.
  - `POST /api/v1/admin/media/upload-video` (64MB): `<= 20` batched SQL `INSERT` statements (down from `258` sequential single-row inserts).

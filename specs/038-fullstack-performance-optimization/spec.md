# Feature Specification: End-to-End Full-Stack Performance Optimization (`038`)

**Feature Branch**: `038-fullstack-performance-optimization`  
**Created**: 2026-11-01  
**Status**: Ready for Review (Gate 2 Pre-Implementation Stop)  
**Pre-Coding Pillars**: [`docs/precode/038-fullstack-performance-optimization/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/038-fullstack-performance-optimization/01-PRD.md)

---

## 1. Summary & Business Intent

KNZiN serves learners, sweepstakes participants, 40% affiliate partners, and administrators across mobile/desktop connections and a single-domain cloud deployment backed by an external SSL-secured relational database. Currently, opening or navigating pages triggers bursts of redundant background requests, continuous 4-second live-draw polling across non-draw screens, uncached downloads of public course and prize images, repeated server route compilation, and dozens of sequential database round-trips per screen.

This specification establishes the end-to-end performance requirements across **Public Storefront & Draws**, **Learner Hub & Protected Media**, and **Admin Financial/Course Operations**—eliminating latency and redundant network/database work while keeping **100% of existing visual design, navigation, routes, draw rules, 40% partner rules, content protection, and checkout behavior intact**.

---

## 2. Clarified & Locked Product Decisions (Owner Dialog `2026-11-01`)

- **Clarification 1 — Optimization Scope (`A1`)**: Full platform end-to-end across Public Storefront & Draws, Learner Hub & Media, and Admin Dashboard/Analytics on both local and deployed cloud environments.
- **Clarification 2 — Live-Draw Moving Belt Background Sync Policy (`A2`)**: **Smart Adaptive Live-Draw Sync** — maintain fast `4-second` synchronization when the user is actively viewing `/draws` or `/raffle` OR whenever any active draw countdown is within `5 minutes` (`<= 300s`); use a lightweight `30-second` check on other pages during quiet periods, and pause completely while the browser tab is hidden or offline.
- **Clarification 3 — Public Visuals vs. Protected Course Materials Caching (`A3`)**: Fast-cache public marketing visuals (course cover images, draw covers, prize photos, general CMS images, user avatars) in browsers and static edge delivery, while keeping all educational course materials (PDFs, audio lessons, video lessons) and sensitive verification uploads strictly uncached in shared caches, non-downloadable, and locked inside the platform.
- **Clarification 4 — Do-Not-Remove Visual & Product Invariant Lock (`A4`)**: Confirmed 100% preservation of all existing UI aesthetics, color tokens, typography, navigation items, footer attribution, 3-track draws, Moving Belt interactions, 40% partner commission rules, and checkout flows.

---

## 3. User Scenarios & Testing

### User Story 1 — Instant Storefront Load, Cached Public Imagery & On-Demand Header Drawers (Priority: P1)
Visitors and logged-in learners opening the homepage, course details, or profile screens experience immediate content rendering without waiting on duplicate client refetches, unnecessary administrative permission probes, closed-drawer data loads, or repeated image re-downloads.

**Acceptance Scenarios**:
1. **Given** a visitor or logged-in learner opens the homepage (`/[locale]`), **When** initial page rendering finishes, **Then** catalog courses, site-wide CMS copy, and active draw countdowns appear immediately from pre-delivered page data without triggering immediate duplicate background refetches.
2. **Given** a logged-in standard learner (non-administrator) navigates across public or learner pages, **When** the top navigation bar renders, **Then** the application does NOT issue unauthorized administrative capability requests, does NOT fetch full paginated notification lists until the notification drawer is opened, and loads only a lightweight ticket count summary until the ticket drawer or tickets page is opened.
3. **Given** public course covers, prize photos, draw covers, or profile avatars have been loaded once, **When** the user navigates between pages or revisits the storefront, **Then** the browser reuses cached public visuals without re-downloading them on every view.

---

### User Story 2 — Smart Adaptive Live-Draw Moving Belt Synchronization (Priority: P1)
Visitors and learners receive timely live-draw and imminent-countdown alerts with smooth Moving Belt motion while avoiding continuous 4-second background polling when browsing non-draw pages hours before any draw closes.

**Acceptance Scenarios**:
1. **Given** a user is viewing a non-draw page (such as Home, Course Detail, Affiliate, or Profile) and all active draws are more than `5 minutes` away from closing, **When** the tab remains open and visible, **Then** live-belt synchronization checks occur every `30 seconds` instead of every `4 seconds`, and stop completely while the tab is hidden.
2. **Given** a user opens `/[locale]/draws` or `/[locale]/raffle` OR any active draw enters its final `5 minutes` (`<= 300 seconds`), **When** the user is active on the site, **Then** live-belt synchronization automatically operates at `4-second` real-time cadence and surfaces the clickable live/imminent banner routing directly to the spinning Moving Belt.

---

### User Story 3 — High-Speed Media Uploads & Uncompromised In-Platform Lesson Protection (Priority: P1)
Administrators uploading multi-megabyte lesson videos, audio files, or PDFs experience markedly faster upload completion across remote database links, while learners continue accessing free and entitled lessons strictly inside the platform with zero download leakage.

**Acceptance Scenarios**:
1. **Given** an Administrator uploads a valid multi-megabyte PDF, audio lesson, or video lesson (up to `64MB`), **When** the platform persists recovery data so the file survives container restarts, **Then** persistence completes in consolidated batches rather than hundreds of individual round-trips, and post-redeploy restoration reproduces the exact original file byte-for-byte.
2. **Given** a protected course PDF, audio stream, or video stream, **When** accessed by an entitled learner inside the lesson stage or probed directly from an unauthenticated browser tab, **Then** direct/unentitled access remains blocked (`403`), entitled playback streams inline (`Content-Disposition: inline`), and responses strictly forbid shared/public caching (`private, no-store`).

---

### User Story 4 — Fast Admin Financial Analytics, Period Switching & Backend Request Throughput (Priority: P1)
Administrators opening the Financial Command Center or switching time filters (`7d`, `15d`, `30d`, `this_month`, `last_month`, `all`) receive accurate USD revenue, 40% commission, net profit, and traffic metrics rapidly without blank-screen flashes or dozens of sequential database round-trips.

**Acceptance Scenarios**:
1. **Given** an Administrator opens `/[locale]/admin` or `/[locale]/admin/analytics` and switches between time periods, **When** financial and traffic metrics are computed, **Then** every USD cent total, order count, bundle-vs-part split, promoter commission figure, and winner audit row matches authoritative ledger truth identically while completing in consolidated database queries.
2. **Given** the backend service starts in staging or production, **When** route compilation and worker initialization run, **Then** 100% of application routes compile cleanly without fallback to per-request route parsing, and concurrent page requests do not stall behind an undersized worker pool.

---

## 4. Functional Requirements

- **FR-001**: The system MUST preserve 100% of existing visual design, dark/light color tokens, Arabic/English typography, navigation items, footer sections, routes, 3-track draw logic, 40% partner attribution rules, and checkout behavior (`Do-Not-Remove Lock`).
- **FR-002**: The homepage MUST deliver initial catalog courses, site-wide CMS content, and active draw state together on initial load so client views render without duplicate mount-time refetches.
- **FR-003**: Global navigation MUST defer full notification inbox pagination and full wallet/ticket ledger queries until the user explicitly opens the respective drawer or dedicated page, fetching only lightweight badge counts during normal browsing.
- **FR-004**: Global navigation MUST NOT send administrative capability probes for authenticated accounts that hold no administrative indicator, while retaining full server-side authorization enforcement on all administrative endpoints.
- **FR-005**: Closed interactive modals, sheets, and drawers MUST load on demand rather than blocking initial page interactivity.
- **FR-006**: Live-draw Moving Belt background monitoring MUST adapt its cadence dynamically: `4 seconds` on `/draws` and `/raffle` or whenever any active draw is within `5 minutes` of closing, `30 seconds` on other visible pages, and paused (`0` requests) when the tab is hidden or offline.
- **FR-007**: Public visual assets (course covers, draw covers, prize images, general CMS images, user avatars) MUST be served with public browser caching (`24-hour` fresh lifetime with background revalidation), whereas all course lesson PDFs, audio files, videos, and identity/payout documents MUST enforce `private, no-store` inline delivery and entitlement verification.
- **FR-008**: All backend HTTP endpoints MUST support ahead-of-time route compilation with zero uncacheable route definitions while preserving every existing URL, route name, and security signature check.
- **FR-009**: High-frequency public read endpoints (active draws, concluded draws, live belt state, catalog, CMS, activity feed) and admin analytics periods MUST use calibrated short-lived caching with immediate invalidation whenever an Administrator creates, edits, toggles, or executes a course, draw, winner, order, or payout.
- **FR-010**: High-frequency database lookups (orders by status/date, active/imminent draws, concluded winners, paid vs. reserve tickets, scoped notifications by category/read state, affiliate ledger summaries, and telemetry ranges) MUST be backed by composite indexes and eliminate per-request schema-existence probes.
- **FR-011**: Administrative financial analytics and learner wallet summaries MUST consolidate sequential aggregate lookups into single-pass integer-cent aggregations with zero floating-point drift.
- **FR-012**: Database-backed media recovery storage MUST persist uploaded file chunks in multi-chunk batches while preserving exact binary integrity upon restoration.

---

## 5. Success Criteria

- **SC-001**: Initial client background API requests on `/[locale]` drop by `>= 60%` for both unauthenticated visitors (`<= 2` requests) and authenticated learners (`<= 4` requests), with `0`unauthorized `/admin/me` `403` calls from standard learner sessions.
- **SC-002**: Idle background polling requests on non-draw pages drop by `>= 80%` (`<= 2` requests/minute while no draw is within `5 minutes`), while `/draws`, `/raffle`, and `<= 5-minute` imminent windows maintain `4-second` live synchronization.
- **SC-003**: `100%` of public visual requests under `/storage/(courses|draws|prizes|general|avatars)/*` return `Cache-Control: public, max-age=86400`, and `100%` of lesson media endpoints (`/api/v1/media/*` and `/storage/(course-materials|course-audio|course-videos)/*`) return `Cache-Control: private, no-store, max-age=0` with `Content-Disposition: inline`.
- **SC-004**: Ahead-of-time backend route caching succeeds with exit code `0` (`100%` of routes compiled, `0` uncacheable route closures).
- **SC-005**: Navbar ticket-badge summary requests execute in `<= 2` database queries (down from `13+`), and uncached Admin Analytics period requests execute in `<= 9` database queries (down from `28+`) with `100%` exact integer-cent parity.
- **SC-006**: Multi-megabyte Admin media uploads reduce database chunk-insert round-trips by `>= 85%` while passing SHA-256 byte-for-byte restoration verification.
- **SC-007**: `100%` of existing backend feature/security tests and frontend TypeScript + invariant test suites pass with `0` regressions across Arabic (`RTL`) and English (`LTR`).

# Engineering Progress & Working State (KNZiN)

## 1. Executive Status
- **Latest Completed Feature**: `030-youtube-scale-notifications-and-post-click-destinations` (YouTube-Scale Notification Architecture, Online/Offline Resync, Phone-Style Top Slide-Down Arrival Banner, Admin Portal Bell, & 100% Post-Click "View Details" Destinations: Batched `whereIn` idempotency checks per 250-row chunk across all fan-out services/commands; Unified deterministic UUIDv5 keys in `__construct` + `via()`; Dedicated **Admin Course Sale & Order Verification Receipt** (`data-testid="admin-order-sale-receipt"`) in `OrderSummaryCard.tsx` when Admin clicks "View Details" on `CoursePurchasedAdminNotification` (`?from=admin_sales`); Completed Learner Order Receipt hiding 48h TTL warning + direct `/courses/{slug}/learn` & `/tickets` CTAs; Draw notification deep-linking (`/draws?draw={id}&tier={tier}`) with auto-scroll & `#draw-card-{id}` target banner; Live draw `executeLiveDraw` dispatching `WinnerKycNotification` with celebratory Winner KYC Banner on `/account/kyc`; Reused `AffiliatePayoutStatusNotification` (`requested_admin`) for `admin_ops` payout alerts; Online/visibilitychange instant resync + Phone-Style Top Slide-Down `toast.custom` banner + `AdminShell.tsx` notification bell)
  - **Verification**: ✅ **`npx tsc --noEmit` (0 errors), `php -l` (14/14 backend files clean), PHPUnit Notification Suites (`26/26` passed, 97 assertions), & Frontend Notification Invariant Suites (`18/18` passed)**
- **Previously Completed Feature**: `029-course-category-filtration`, `028-mobile-more-hub-and-fullstack-settings`, `027-glassy-hero-nav-and-mobile-capsule`, `026-hero-stage-timer-contrast-and-ar-onboarding` & `025-polymarket-interactive-draws-and-ux`
- **Last Updated**: 2026-10-20T13:55:00+02:00
- **Post-Build Reminder Commitments (Deferred Standalone Features)**:
  1. **Email Automation & Marketing Broadcast List (`نظام الإشعارات والبريد الإلكتروني`)** — Transactional emails (OTP, order receipts, draw winners, payout updates) + Admin marketing broadcast list.
  2. **Installable PWA & Standalone Mobile App Mode (`تطبيق كَنزين PWA للهواتف`)** — Web App Manifest (`display: "standalone"`), home-screen install prompt (`تثبيت تطبيق كَنزين`), app icons, and offline/shell caching.

---

## 2. Authoritative Artifacts for `018-draw-tracks-and-marketing-ui`

### 2.1 Design Locks & Style Guide
- [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) & [design-system/knzin/MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/design-system/knzin/MASTER.md) — Active design & architecture lock (`NO-TEXT-BADGES` & `NO-BADGE-ICONS` — zero icons before badges, zero borders, zero backgrounds; `NO-MONOCHROME-TINT-SOUP`; `12` tickets full 6-part course vs `1` ticket per part; 3-Track Draw Arena + Last 10 Winners; `شركاء الـ 40%`; `/[locale]/profile`; Admin Time-Filtered Financial Command Center + 1-Click Balance Zeroing).
- [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md) — Semantic design system & component style guide.

### 2.2 SpecKit Pipeline (`specs/018-draw-tracks-and-marketing-ui/`)
- [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/spec.md) — `US1`–`US5`, `FR-001`–`FR-016`, `SC-001`–`SC-006`.
- [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/plan.md) — Full-stack technical architecture, Design Guide, Skills/Tools/MCPs Matrix, and exact file manifest (`4` new files, `25` modified files).
- [tasks.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/tasks.md) — 16 dependency-ordered tasks (`T001`–`T016`) across Phase 1 (`[DB]`), Phase 2 (`[Backend]`), Phase 3 (`[Frontend-UI]`), Phase 4 (`[Frontend-UI]`), and Phase 5 (`[QA/Gate]`).
- [checklist.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/checklist.md) — 12-item quality & compliance checklist (`CHK-01`–`CHK-12`).
- [CLIENT_SYSTEM_OVERVIEW_AR.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/CLIENT_SYSTEM_OVERVIEW_AR.md) — Non-technical Arabic guide & visual schema for the client explaining the Frontend user journey, how the Backend works, and how the Database works.

### 2.3 6 Pre-Coding Pillar Documents (`docs/precode/018-draw-tracks-and-marketing-ui/` — 100% Audit Pass)
- [01-PRD.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/01-PRD.md)
- [02-TRD.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/02-TRD.md)
- [03-APP_FLOW.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/03-APP_FLOW.md)
- [04-DESIGN_BRIEF.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/04-DESIGN_BRIEF.md)
- [05-BACKEND_SCHEMA.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/05-BACKEND_SCHEMA.md)
- [06-IMPLEMENTATION_PLAN.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/06-IMPLEMENTATION_PLAN.md)

---

## 3. Completed & Deferred Milestones (Always Remind the Owner)
1. **Completed (`019-native-mobile-shadcn-ux`)**: ✅ **Native Mobile-App UX Upgrade with `shadcn/ui` Primitives** (`components.json` + `.agy/mcp.json`, Vaul Bottom Sheet `Drawer` + `ResponsiveModal` with top grabber handle, 6-Slot `InputOTP` on `/auth/login`, iOS/Android Top-Drop `Sonner` Toast, Native Mobile Touch Physics in `globals.css`, Mobile Bottom Tab Bar tactile press + ticket count badge, and Horizontal Swipe-Snap Active Draw Cards on mobile).
2. **Deferred Milestone A (Remind Owner)**: **Email Automation & Marketing Broadcast List (`نظام الإشعارات والبريد الإلكتروني`)**.
3. **Deferred Milestone B (Remind Owner)**: **Installable PWA & Standalone Mobile App Mode (`تطبيق كَنزين PWA للهواتف`)**.

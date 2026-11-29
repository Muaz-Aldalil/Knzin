# KNZiN Technical Decisions Log (DECISIONS.md)

## Status Types
* **PROPOSED**: Under consideration
* **APPROVED**: Decision made, ready for implementation
* **IMPLEMENTED**: Live in the codebase
* **DEPRECATED**: Replaced by a newer decision

---

## [DEC-001] Core Tech Stack Selection
**Status:** APPROVED
**Date:** 2026-09-28

### Decision
* **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS + `next-intl` (RTL)
* **Backend:** Laravel 11 API (Sanctum)
* **Database:** MySQL 8+ / MariaDB (Owner Requirement)
* **Infrastructure:** Redis (Queues - Mandatory for traffic spikes)

### Why
We need SEO for courses (Next.js SSR) and rapid secure API development (Laravel). The project owner mandates MySQL for cost and team familiarity. 

### Trade-offs & Mitigations
MySQL handles concurrent high-volume writes less efficiently than PostgreSQL and lacks strict `CHECK` constraints. 
**Mitigations:** 
1. We MUST use Laravel Redis Queues for ticket generation to prevent database deadlocks during influencer traffic spikes. 
2. We will handle UUIDs via Laravel's native string casting since MySQL doesn't have a native UUID column type, accepting a slight index performance penalty.
3. Financial integrity (Ledger math) will be strictly enforced in the Laravel Service layer since MySQL constraints are limited.

---

## [DEC-002] Financial Data & Wallet Integrity Model
**Status:** APPROVED
**Date:** 2026-09-28

### Decision
The wallet will **not** be a single mutable `balance` integer on the `users` table. We will use an **Append-Only Ledger** model.
All currencies will be stored in their smallest divisible unit (e.g., Cents for USD, standard for IQD) using `BIGINT`. No floating-point math.

### Why
KNZiN operates promotional sweepstakes and affiliates. We need absolute auditability for chargebacks, refunds, and influencer withdrawals. If an affiliate claims missing commission, a mutable balance provides no history. A ledger guarantees accountability.

### Impact
Backend implements a dual-ledger pattern: an immutable `wallet_transactions` table as the legal source of truth, combined with an atomically updated `wallets.current_balance_cents` protected by DB row-level locking (`SELECT ... FOR UPDATE`) and nightly reconciliation.

---

## [DEC-003] Payment Verification & Source of Truth
**Status:** APPROVED
**Date:** 2026-09-28

### Decision
Payment success, ticket generation, and course entitlement are driven **exclusively by backend server-to-server webhooks** from Zain Cash / Payment Gateways, protected by Idempotency Keys. Frontend success redirects are purely cosmetic.

### Why
Iraqi mobile networks are unreliable. Users will drop connection after USSD PIN entry but before redirecting back to KNZiN. Webhooks guarantee the platform issues tickets securely regardless of the user's browser state.

---

## [DEC-004] Database Schema, Concurrency Model & Provably Fair Draws
**Status:** APPROVED
**Date:** 2026-09-28

### Decision
1. **Schema Definition:** Adopted 16 core tables covering Users & KYC, Wallets & Immutable Ledger, Courses & Parts ($2 / $10), Orders & Webhooks, Promotional Tickets, Draws, and Influencer Profiles & Western Union Payouts.
2. **Ticket Concurrency:** Decouple ticket generation from HTTP checkout. Use Laravel Redis queues (`GenerateTicketsJob`) with atomic Redis sequence reservation (`INCRBY`) and bulk MySQL multi-row inserts to eliminate unique index deadlocks during countdown spikes.
3. **Provably Fair RNG:** Draws use a Commit-Reveal protocol. Server seed SHA-256 hash is published prior to draw opening; raw seed is revealed post-draw alongside public block entropy for client-side deterministic verification in the Next.js Hall of Fame.
4. **Legal Protection:** Orders are legally 100% course purchases. Tickets are registered exclusively as zero-cost promotional marketing grants (`promotional_tickets_granted`).

---

## [DEC-005] Constitution v3.1.0 Ratification & Full-Stack Ownership
**Status:** SUPERSEDED
**Date:** 2026-09-29

### Decision
1. **Full-Stack Ownership**: Codified the technical mandate that the autonomous coding agent owns the complete technical lifecycle (Frontend, Laravel Backend API, Database schema/migrations, Redis queues, Auth, API contracts, Testing, and Deployment). The project owner focuses on UI/UX, product intent, and business decisions without being required to direct backend or database implementation.
2. **Evidence-First Brownfield Protocol**: Codified taxonomy of claims (*Intended behavior*, *Existing implementation*, *Verified behavior*, *Proposed behavior*, *Hypothesis*, *Unknown*, *Unresolved decision*, *Confirmed defect*) and mandatory cross-layer trace investigation.
3. **Spec Kit Quality & Verification Gates**: Enforced mandatory pre-implementation Analyze gates, post-implementation Convergence gates, and strict Separation of Concerns in Spec Kit artifacts (`spec.md` for tech-agnostic requirements, `plan.md` for full-stack architecture, `tasks.md` for dependency-ordered execution).

---

## [DEC-006] KNZiN Agent Constitution v4.0.0 & Engineering Operating Rules Ratification
**Status:** APPROVED
**Date:** 2026-09-30

### Decision
Ratified the comprehensive 31-section KNZiN Agent Constitution and Engineering Operating Rules governing the partnership between the Human Product Owner and Senior Engineering Agent:
1. **Authority Boundary**: Human owns product intent, outcomes, business rules, pricing, eligibility, rewards, and final acceptance. Agent owns engineering decisions within approved boundaries (architecture, database design, API design, validation, security, transactions, concurrency, idempotency, testing, refactoring).
2. **Investigation Before Interrogation**: Agent must exhaust repository reality (code search, file inspection, symbol tracing, tests, Git history, runtime behavior) before asking questions. Ordinary engineering decisions must never be pushed back to the human.
3. **Recommendation Discipline**: When a genuine product/business decision reaches the human, the agent must provide a structured recommendation: Decision, Evidence, Options, Recommendation, Reasoning, Trade-off, Downstream effect, Decision required.
4. **Source of Truth & Financial Integrity**: Strict separation of authoritative state vs derived representations, zero floating-point math, server-to-server webhook authority, and atomic state transitions.

---

## [DEC-007] Feature 009 Notifications Scope & Delivery Channel Boundary
**Status:** APPROVED  
**Date:** 2026-10-04  

### Decision
1. **Launch Delivery Channels:** Feature 009 launches strictly with **In-App Notifications** (notification center, unread badge, interactive inbox, and read state) and **Transactional & Marketing Email Notifications** (order confirmation, ticket issuance, winner KYC alerts, live draw alerts, abandoned pending order recovery, and administrative broadcasts with unsubscribe).
2. **WhatsApp Scope Deferral:** WhatsApp delivery is officially **out of scope for Feature 009** and deferred to a post-launch operational phase.
3. **No Partial WhatsApp Implementation:** Feature 009 must not introduce speculative WhatsApp provider abstractions, credentials, phone-number checkout capture, message templates, webhook handlers, or delivery infrastructure. WhatsApp may be documented only as a potential future external integration seam.
4. **Authority Boundary:** Notifications are strictly downstream observers of authoritative business state. Notifications must never create, alter, settle, calculate, or reverse financial or draw truth.

---

## [DEC-008] Developer Attribution, Company Branding Assets & Identity (ديجتال أيج / DigAge)
**Status:** IMPLEMENTED  
**Date:** 2026-10-05  

### Decision
1. **Developer Identity**: The developer organization that engineered and built the KNZiN application is **ديجتال أيج** (DigAge / Digital Age).
2. **Brand Visual Tokens**:
   * `Dig`: `#00bcd4` (Cyan)
   * `Age`: `#e91e63` (Magenta / Deep Pink)
   * Arabic Company Name: `ديجتال أيج`
3. **Asset Mapping & Preservation**:
   * Original file in frontend root: `frontend/Simple Suits Store Black Logo بدون خلفيه.png` (verified transparent brain-chip vector/raster icon).
   * Static public asset: `frontend/public/digage-logo.png` (served via Next.js `<Image />` with automatic optimization).
4. **Footer Presentation Contract**:
   * Rendered in `frontend/src/components/layout/Footer.tsx`.
   * Layout hierarchy: Prominent enlarged logo on top (`w-16 h-16 sm:w-20 sm:h-20` / 80px), company name at bottom.
   * Conditional locale rendering: Displays strictly the language-specific brand name:
     - Arabic (`ar`): `© ٢٠٢٦ <span style="color: #00bcd4">ديجتال</span> <span style="color: #e91e63">أيج</span> للحلول التقنية`
     - English (`en`): `© 2026 <span style="color: #00bcd4">Dig</span><span style="color: #e91e63">Age</span> for Tech Solutions`
5. **Canonical External URL & Linking**:
   * Interaction contract: Logo and company text are separate, independent `<a>` tags with `target="_blank"` and `rel="noopener noreferrer"`. The outer container is not a link.

---

## [DEC-009] Full-Stack Deployment Architecture & Production Hardening (Netlify + Render Blueprint)
**Status:** IMPLEMENTED  
**Date:** 2026-10-07  

### Decision
1. **Frontend Hosting (Netlify):** Next.js 15 (React 19) App Router is hosted on Netlify, using Node engine pin `>=20.9.0` in `package.json` and `netlify.toml` with `@netlify/plugin-nextjs`.
2. **Backend API & Transport:** Laravel 11 / PHP 8.3 runs on Render inside a hardened Docker container. Frontend proxies `/api/v1/*` to the Render backend via Next.js `rewrites()` in `next.config.ts` and Netlify edge headers, guaranteeing same-origin behavior on mobile without CORS preflight penalties.
3. **Worker & Scheduler Topology (Render Blueprint):** Declared declaratively via root `render.yaml`:
   - `knzin-backend`: Web API container running Apache with OPcache and dynamic `$PORT` rewiring.
   - `knzin-worker`: Long-lived background process running `php artisan queue:work --queue=default --sleep=3 --tries=3 --max-time=3600 --timeout=120` to process asynchronous ticket issuance (`GenerateTicketsJob`).
   - `knzin-scheduler`: Managed cron job executing `php artisan schedule:run` every minute to handle order TTL expiration (48h), payments reconciliation, and notification dispatch.
4. **Database & SSL Resilience:** External managed MySQL 8 database with SSL TLS certificate authority support (`MYSQL_SSL_CA_CONTENT` injected automatically to `storage/ca.pem` on container boot).
5. **Proxy Security & Evidentiary Integrity:** `trustProxies` in `bootstrap/app.php` restricted to RFC1918 private networking (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) to ensure legal shield consent IP (`terms_agreed_ip`) cannot be spoofed by malicious clients.

---

## [DEC-010] International Multi-Currency Payment Architecture (Stripe Checkout in USD Cents)
**Status:** IMPLEMENTED  
**Date:** 2026-10-10  

### Context
KNZiN serves domestic Iraqi learners via local mobile wallets (ZainCash, AsiaHawala in IQD) and international learners across the Arab world and diaspora via international credit/debit cards and Apple Pay/Google Pay via Stripe.

### Decision
1. **Zero-Float Subunit Integer Math:** All Stripe transactions and order lines are strictly priced in integer USD cents (`amount_cents` unsigned `BIGINT`), e.g., $2.00 = `200` cents, $10.00 = `1000` cents. Float arithmetic is strictly forbidden.
2. **Hosted Stripe Checkout Sessions:** The platform initiates payments via Stripe Checkout Sessions API (`POST /v1/checkout/sessions`) with `mode = 'payment'` and redirects buyers to Stripe's secure, PCI-compliant hosted checkout portal.
3. **Double-Fulfillment Safeguard (Webhook + Active Polling Reconcile):**
   - **Primary Driver:** Authoritative server-to-server webhook `checkout.session.completed` signed with `Stripe-Signature` HMAC-SHA256 with 5-minute replay tolerance.
   - **Active Fail-Safe Polling:** In `PaymentController::paymentStatus`, whenever a pending order has an initiated transaction, the backend actively queries Stripe API `checkStatus()`. When Stripe returns `paid`, the order and transaction are fulfilled immediately on the spot, ensuring seamless user experience even if webhooks are delayed.
4. **Fulfillment Atomicity & Entitlements:** Upon verified payment, the backend wraps mutations in an ACID transaction: marks order `completed`, records course entitlements (`course_entitlements`), credits affiliate commissions, and dispatches asynchronous cryptographic ticket minting (`GenerateTicketsJob`).

---

## [DEC-011] Main Landing Page Elevation (Mesopotamian Prestige via Stitch MCP)
**Status:** IMPLEMENTED  
**Date:** 2026-10-11  

### Context
The main landing page (`http://localhost:3000/ar`) required an aesthetic overhaul to bridge vocational edtech credibility with promotional sweepstakes excitement, while strictly preserving the navigation header (`HeaderHUD`) and the course catalog grid (`courses_display` / `CourseCard`).

### Decision
1. **Design System Alignment:** Adopted Stitch MCP's `Mesopotamian Prestige` design system (`assets/0f8ba92367bf4574adced547ff1b78df`), merging Modern Fintech Rigor with Gulf Luxury Glassmorphism:
   - Deep midnight navy base (`#070e1b`, `#0d1b2e`, `#101c33`) with hairline borders (`#1e3656`).
   - Educational brand blue (`#1877f2`) for progression actions and amber-gold (`#f5b301`) for sweepstakes tiers.
   - High-trust emerald (`#10b981`) for verified compliance, accreditation, and legal licensing.
2. **Numeric Isolation Architecture:** Enforced `<bdi dir="ltr" class="font-mono">` tags for all transaction amounts, currency conversions (USD/IQD), ticket ladder rates, countdown timers, and completion percentages to prevent bidirectional layout shifting and punctuation flipping in RTL.
3. **Iraqi National Payment & Trust Strip:** Embedded instant trust cues directly into the hero and promotional cards, highlighting national payment channels (ZainCash, AsiaHawala, Qi Card, FastPay) and regulatory compliance shields.
4. **Strict Scope Boundary Preservation:** Nav header and Certified Curricula & Courses section left 100% untouched to ensure zero regressions to existing dynamic course enrollment flows.
5. **The 6 Pre-Coding Pillars Battery:** Complete specification codified under `docs/precode/main-landing/` covering `01-PRD.md`, `02-TRD.md`, `03-APP_FLOW.md`, `04-DESIGN_BRIEF.md`, `05-BACKEND_SCHEMA.md`, and `06-IMPLEMENTATION_PLAN.md` with zero placeholder tokens.

---

## [DEC-012] Feature 018: 3-Track Programmatic Draw System, 12-Ticket Course Bundle, 3-Layer Referral Cookie Persistence & Time-Filtered Financial Command Center (`018-draw-tracks-and-marketing-ui`)
**Status:** APPROVED (Gate 1 & Gate 2 Complete — Ready for Gate 3 Implementation)  
**Date:** 2026-10-15  

### Decision
1. **Official KNZiN Hook & Legacy Test Data Purge**:
   - Overwrite all legacy test strings (`"اربح سيارة أحلامك"`, `"في العراق"`, `"15 تذكرة"`, `"25% عمولة"`, `"50$"`) in `platform_settings` (`landing.*`) and `LandingCmsService.php` with the official KNZiN Hook (`«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»` + supporting subtitle), 100% USD (`$`) pricing, and zero country names (including removing the 3 remaining `currencyIqd` strings in `HeaderHUD.tsx`).
2. **Course Ticket Allocation (`12` Tickets Full 6-Part Bundle vs `1` Ticket per Part)**:
   - Every course has `6` parts. Buying `1` part (`$2.00`) grants `1` ticket (`part_promotional_tickets = 1`); buying all `6` parts at once (`$10.00`) grants `12` tickets (`bundle_promotional_tickets = 12`, replacing `15`), while remaining editable in `/[locale]/admin/courses`.
3. **3-Track Programmatic Draw Arena + Inline "Last 10 Winners (`آخر 10 فائزين`)"**:
   - Replace external YouTube broadcast links with the in-platform 3-Track Draw Visualizer (`DrawsArena.tsx`) matching `media_1792085202749_ff9099e2.png`:
     - **🔵 Daily Draw (`$6,000`)**: Straight horizontal blue ribbon (`500+` tickets) + moving blue pointer (`▼`).
     - **🟢 Weekly Draw (`$30,000`)**: Curved U-shaped green ribbon (`4,000+` tickets) + moving green pointer (`▼`).
     - **🟡 Monthly Grand Draw (`$100,000`)**: Extended U-shaped golden ribbon (`120,000` tickets) + moving gold pointer (`▼`).
   - Render the **Last 10 Winners (`آخر 10 فائزين`)** directly below the 3 tracks on `/[locale]/draws` (`DrawController::concluded()` returning `limit(10)`).
   - Activate a 10-minute pre-draw interactive pulse and **`[ مشاهدة السحوبات المباشرة ]`** CTA on the Home Hero when any active draw is within `<= 600s` of execution.
4. **Admin Target Ticket Trigger, `5,000` Admin Reserve Pool & Unlimited Re-Selection**:
   - Seed `5,000` Admin Reserve Tickets (`#KNZ-ADM-0001`..`#KNZ-ADM-5000`, `source_type = 'admin_reserve'`).
   - Drop `uq_draw_winners_serial` on `draw_winners.winning_ticket_serial` and never lock a ticket after winning; any ticket can be selected or re-selected at any time across unlimited draws.
   - Store `selection_mode` (`'targeted'` vs `'random_real'`) on `draw_winners`.
5. **Time-Filtered Admin Financial & Distributed Commission Analytics (`7d / 15d / 30d / Month` + Live Daily Breakdown)**:
   - Placed at the top of `/[locale]/admin/page.tsx` with a Period Filter Bar (`7d`, `15d`, `30d`, `this_month`, `last_month`, `YYYY-MM`, `all`).
   - Shows Period Totals (`Gross Sales`, `40% Distributed Promoter Commissions / Expenses + Paid vs Available`, `60%/100% Real Net Platform Profit`, `Triggered vs. Auto Random Winners`), a **Live Daily Breakdown Table (`التغير اليومي للأرباح والنسب الموزعة يوماً بيوم`)** inside the selected period, and the **Last 10 Winners Ticket Revenue Audit Table**.
6. **3-Layer Persistent Referral Cookie & Delayed-Purchase Attribution (`ضمان نسبة المروج 40% عند الشراء اللاحق`)**:
   - Layer 1: Auto-capture `?ref=CODE` globally in `SiteFrame.tsx` into both a 90-day cookie (`knzin_ref`) and `localStorage` (`knzin_ref_backup`).
   - Layer 2: Bind `users.referred_by_user_id` on signup or login if `NULL`.
   - Layer 3: Resolve checkout attribution in `OrderService::createOrder()` across `$data['referral_code']` -> `$request->cookie('knzin_ref')` -> `$user->referred_by_user_id` so delayed purchases days or weeks later always credit the promoter's `40%` commission.
7. **Manual Western Union Payouts, 1-Click Balance Zeroing, Unified `شركاء الـ 40%`, Dedicated `/[locale]/profile` & Icon-Free/Borderless Badges**:
   - Promoters submit a simple Western Union / Manual Contact payout request (Name + WhatsApp/Phone + Transfer Note).
   - Admin gets a 1-Click **"Confirm Manual Transfer & Zero Balance (`تأكيد التحويل اليدوي وتصفير الرصيد`)"** action on both `/[locale]/admin/payouts` (receipt upload optional) and `/[locale]/admin/affiliates` (`POST /api/v1/admin/affiliates/{userId}/zero-balance`).
   - Partner link unified as **`شركاء الـ 40%`**, Mobile Tab 5 routes to `/[locale]/profile`, and all badges/kickers are icon-free, borderless, and background-free (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`).
8. **Post-Completion Reminder**:
   - Immediately remind the Owner about the deferred **Email Automation & Marketing Broadcast List (`نظام الإشعارات والبريد الإلكتروني`)** feature after finishing `018`.

---

## [DEC-013] Feature 029: Dynamic Bilingual Course Multi-Filter Tabs & Bulk Course Linking (`029-course-category-filtration`)
**Status:** IMPLEMENTED  
**Date:** 2026-10-20  

### Decision
1. **Many-to-Many Course-to-Filter Linking (`categories` JSON + `category_ar` / `category_en`)**:
   - Added `categories` (`JSON` array of `{ name_ar, name_en }`), `category_ar` (`VARCHAR(120)`), and `category_en` (`VARCHAR(120)`) on `courses` (`2026_10_20_000002_add_category_columns_to_courses_table.php`).
   - Any new or existing course can be linked to one filter, multiple existing filters, or brand-new filter tabs simultaneously, appearing under every linked filter tab in the public `#catalog` section.
2. **Admin Courses Filter Tab Management & Inline Creation (`CourseFiltersSelector.tsx` + `ManageCourseFiltersModal.tsx`)**:
   - Inside `/[locale]/admin/courses/new` and `/[locale]/admin/courses/[id]`, `CourseFiltersSelector` provides multi-select checkboxes for all existing filters plus an inline **"+ Add & Link New Filter"** creator.
   - Directly on `/[locale]/admin/courses`, the **"Manage Filter Tabs (`إدارة تبويبات الفلترة`)"** modal (`/api/v1/admin/courses/filters`) lets admins create/rename/delete filter tabs and check/uncheck which existing courses belong to any filter tab in bulk.
3. **Safe Filter Tab Deletion & Clean Public Cards**:
   - Deleting a filter tab (`DELETE /api/v1/admin/courses/filters`) automatically unlinks that filter from its courses while keeping the courses active under **"All Courses (`جميع الدورات`)"** and their other linked filters.
   - Per Owner direction, filter names are hidden on `CourseCard.tsx` itself and used exclusively for the top filtration tabs in `#catalog`.

---

## [DEC-014] Feature 030: YouTube-Scale Notification Architecture, Online/Offline Resync, Phone-Style Top Slide-Down Toast & Post-Click Destination Matrix (`030-youtube-scale-notifications-and-post-click-destinations`)
**Status:** IMPLEMENTED  
**Date:** 2026-10-20  

### Decision
1. **High-Throughput Batched Fan-Out & Deterministic UUIDv5 Idempotency (1B-User Scale)**:
   - Replaced per-user N+1 `DB::table('notifications')->where('id', ...)->exists()` queries with single batched `whereIn('id', array_values($expectedIds))->pluck('id')` lookups per 250-row `chunkById` batch across `AdminCourseService`, `DrawLifecycleService`, `AdminBroadcastController`, `EvaluateDrawAlertsCommand`, and `EvaluateAbandonedOrdersCommand`.
   - Unified deterministic UUIDv5 primary keys (`Uuid::uuid5(Uuid::NAMESPACE_OID, ...)`) in both `__construct` and `via()` across all 12 notification classes so synchronous and queued dispatches share the exact same idempotency guarantee.
2. **Admin Course Sales Post-Click Verification Receipt (`CoursePurchasedAdminNotification` -> `/orders/{order_number}?from=admin_sales`)**:
   - Enriched `OrderResource` (with `OrderService::getOrderByNumber` eager loading) to expose `buyer` (`display_name`, `email`, `learner_code`, `phone`), `tickets` (serial numbers), `latest_transaction`, and `referral_summary` exclusively to the order owner or an active Administrator.
   - Updated `OrderSummaryCard.tsx` to detect Admin inspection (`isUserAdmin && (?from=admin_sales || buyer.email !== user.email)`) and render a dedicated **Official Admin Course Sale & Order Verification Receipt (`data-testid="admin-order-sale-receipt"`)** displaying Buyer identity, Course/Part sold, Payment reference, Minted `#KNZ` tickets, Referral attribution, and Admin quick-links (`/admin`, `/courses/{slug}`) instead of the learner checkout/48h-expiry view.
3. **Complete Post-Click Destination Matrix (Reusing Existing Pages & Notification Classes)**:
   - **Draws (`LiveDrawAlertNotification`, `NewPrizeNotification`, `WinnerKycNotification`)**: `resolveNotificationDestination()` deep-links to `/draws?draw={draw_id}&tier={tier}`, where `DrawsArena.tsx` auto-scrolls to `#draw-card-{id}` and renders a contextual banner (`data-testid="draw-notification-target-banner"`). Fixed `DrawLifecycleService::executeLiveDraw()` to reuse `dispatchWinnerKycNotificationIfEligible()`, and added a celebratory **Winner KYC Verification Banner (`data-testid="winner-kyc-context-banner"`)** on `/account/kyc`.
   - **Courses (`NewCourseNotification`, `CourseContentUpdatedNotification`)**: Fixed `PaymentStatusMonitor.tsx` course link to `/courses/{slug}/learn`, added `CourseDetailClientView.tsx` Admin Quick-Inspect Bar (`data-testid="admin-course-quick-inspect-bar"`), and enhanced `refresh_course` to invalidate course/catalog/learner caches and navigate to `/courses/{slug}`.
   - **Affiliate & Admin Ops (`AffiliatePayoutStatusNotification`)**: Reused `AffiliatePayoutStatusNotification` with `eventType: 'requested_admin'` (`category: 'admin_ops'`, `action_url: '/admin'`) inside `AffiliatePayoutService::requestPayout()`.
4. **Online/Offline Delivery Resilience & Real-Time Arrival UX**:
   - Added `window.addEventListener('online', ...)` and `document.addEventListener('visibilitychange', ...)` in `useNotifications.ts` for immediate reconnection resync, adaptive 20s polling while online & visible, a **Phone-Style Top Slide-Down Notification Toast (`toast.custom`)** with a clickable **"View Details (`عرض التفاصيل`)"** CTA, `NotificationBell.tsx` ring animation, and mounted `NotificationBell` + `NotificationDrawer` (`defaultScope="admin"`) inside `AdminShell.tsx`.

---

## [DEC-015] Raffle Mobile Hall of Fame, De-Nested Layouts, Admin Transforming Tab Physics, Broadcasts RTL/Mobile Grid & Unified Gold Belt Tickets
**Status:** IMPLEMENTED  
**Date:** 2026-10-25  

### Decision
1. **Unified Gold Moving-Belt Ticket Icons (`AdminMovingBeltStudio.tsx`)**:
   - Removed the 5-color `CARD_ICON_PALETTE` cycle (`blue`, `purple`, `emerald`, `crimson`, `gold`) across the 84 moving-belt cards so that all tickets on the belt share one consistent **Gold** color (`text-amber-500 dark:text-amber-400` inside `bg-amber-500/10 border-amber-500/25`). This prevents visual confusion with the 4 draw-tier colors (`Hourly`, `Daily`, `Weekly`, `Monthly`) and reflects that all `#KNZ` tickets enter the draw with equal status.
2. **Raffle Heading Normalization (`LandingCmsService.php` & `DrawsArena.tsx`)**:
   - Removed the em dash (`—`) from `raffle_arena.hero_title_ar` (`مسارات السحب البرمجي المباشر كنزين`) in both backend defaults/merge logic and frontend render sanitization.
3. **De-Nested Card Hierarchy & Mobile Hall of Fame (`DrawsArena.tsx`, `/admin/analytics`)**:
   - Eliminated outer "card-inside-a-card" containers on `/raffle` (`#hall-of-fame`) and `/admin/analytics`.
   - Rendered flat divided rows (`md:hidden divide-y`) on mobile `< 768px` and a non-wrapping table (`hidden md:block`) on desktop `>= 768px` for the Last 10 Cash Draw Winners.
4. **Admin Dashboard Transforming Tab Physics (`AdminAnimatedTabs.tsx` & `ui/tabs.tsx`)**:
   - Standardized all Admin Dashboard tabs and filter bars on GPU-accelerated `translate3d(x, y, 0)` sliding pills (`380ms cubic-bezier(0.22, 1, 0.36, 1)`) with `ResizeObserver` and RTL/LTR awareness, paired with directional fade/slide content transitions.
5. **Admin Broadcasts (`/admin/broadcasts`) Color & Responsive Grid Contract**:
   - Unified all tabs, buttons, and checkboxes on `/admin/broadcasts` to the primary brand color (`bg-primary` / `accent-primary`), except **Export Segment CSV** (`bg-emerald-600`).
   - Replaced horizontal scrollbars with responsive mobile/tablet/desktop grids (`grid-cols-2 sm:inline-flex` on the top 2 tabs with `< sm` concise labels, and `grid-cols-2 sm:grid-cols-3 lg:flex` on the 5 audience segment tabs).

---

## [DEC-016] Unified `#KNZ-26-XXXX-YYYY` Ticket Serials (Zero `ADM`), Local Device Image Upload Security, `Seed Commit` Removal & Simplified Admin Draw Management (`032-draw-serial-normalization-image-upload-and-simplified-admin`)
**Status:** IMPLEMENTED  
**Date:** 2026-10-25  

### Decision
1. **Elimination of `#KNZ-ADM-...` ("ADM") Serials & `KNZiN` Winner Placeholders**:
   - Unified all ticket serial generation (`TicketMintingService::generateStandardSerial`, `AdminReserveTicketSeeder`, `DrawLifecycleService::normalizeTicketSerial`, `WinnerMetadataForm.tsx`, and `AdminMovingBeltStudio.tsx`) on the standard Crockford Base32 learner format `#KNZ-26-XXXX-YYYY`.
   - Migrated all 5,000 existing `#KNZ-ADM-...` database rows and normalized historical `draw_winners` rows (`2026_10_25_083000_normalize_admin_reserve_tickets_and_winners.php`) so admin-picked and reserve tickets are 100% indistinguishable from learner tickets (`أحمد م***` — `بغداد` instead of `KNZiN`, and tier USD prize fallbacks instead of `$0`).
2. **Local Device Image Upload with 3-Layer Binary Security Validation**:
   - Exposed local device image upload (`uploadAdminImage` + `validateLocalImageFile`) directly on `/[locale]/admin/draws/new` (`DrawForm.tsx`), inside Quick-Add Active Draw (`/[locale]/admin/draws`), and inside `PrizeEditor.tsx` (`/[locale]/admin/draws/[id]`).
   - Hardened `AdminMediaController::uploadImage` to support all genuine image formats (`PNG, JPG, JPEG, WEBP, GIF, AVIF, BMP, SVG, ICO, TIFF, TIF, HEIC, HEIF`) while blocking any non-image file (`.pdf`, `.exe`, `.php`, `.html`, `.js`, `.zip`) disguised with an image extension via 3-layer binary magic-byte, MIME, and header inspection.
3. **Complete Removal of `Pre-Committed Seed` / `Seed Commit` UI Clutter**:
   - Removed `SeedCommitmentBadge` from public `DrawCard.tsx` and removed `Seed Commit` (`الالتزام التشفيري`) from `/admin/draws`, `/admin/draws/new` (`DrawForm.tsx`), and `/admin/draws/[id]` (`DrawLifecyclePanel.tsx`). Backend continues to populate internal seed columns silently.
4. **Simplified `/[locale]/admin/draws` Switchboard, Active-First Sorting & Full Draw Deletion**:
   - Fixed `AdminDrawController::index` sorting (`is_published DESC, created_at DESC, id DESC`) so newly created and active draws always appear at the top of `/[locale]/admin/draws` instead of being hidden behind random UUIDv4 ordering.
   - Simplified `/[locale]/admin/draws` table to 6 clean columns (Title & Tier, Prize & Value, Schedule, Unified Status Badge, Winner Ticket, and 3 row actions: Activate/Disable, Manage/Winner, Delete) and enabled safe draw deletion (`ConfirmDialog` + `DrawLifecycleService::deleteDraw`) across all draw statuses.

---

## [DEC-017] High-Concurrency Stripe Payment Hardening (10K–1M Users/Day), Non-Blocking Session Initiation, SMTP Fail-Safe & Live Stripe MCP E2E Verification (`033-stripe-high-concurrency-hardening-and-e2e-verification`)
**Status:** IMPLEMENTED  
**Date:** 2026-10-26  

### Decision
1. **3-Phase Non-Blocking Payment Initiation (`PaymentController::pay` & `StripeDriver::initiatePayment`)**:
   - Decoupled MySQL `orders` row locks (`SELECT ... FOR UPDATE`) from outbound Stripe HTTPS requests (`POST /v1/checkout/sessions`) so database connections are released in `< 5ms` before network I/O begins.
   - Attached deterministic `Idempotency-Key: knzin_pay_{order_id}_stripe_{attempt}` headers to Stripe session creation calls so network retries and concurrent requests never create duplicate Checkout Sessions.
2. **Polling Rate-Limit Shield & USD Currency Integrity (`PaymentController::paymentStatus`, `usePaymentStatus.ts`)**:
   - Added a 5-second atomic per-transaction cache lock (`payment_status_poll_lock:{txn_id}`) around outbound `StripeDriver::checkStatus()` calls—bypassed immediately when the learner returns from Stripe Checkout with matching `?session_id=cs_...`—preventing Stripe API `HTTP 429` rate-limit exhaustion under 10,000+ concurrent tab polls.
   - Fixed `PaymentController::paymentStatus()` to return `'currency' => $order->currency ?: 'USD'` and `'total_amount_cents'` instead of hardcoded `'IQD'`.
3. **Atomic Webhook Idempotency, Event Classification & Resilient Notification Failover**:
   - Upgraded `PaymentWebhookController::resolveOrCreateWebhookLog()` and `processTransactionFulfillment()` with `UniqueConstraintViolationException` recovery and row-level locking (`lockForUpdate()`).
   - Mapped `checkout.session.expired` → `'expired'` and non-terminal unpaid events → `'pending'` in `StripeDriver::verifyWebhook()`.
   - Protected post-commit notification dispatches (`OrderService::fulfillOrder`, `GenerateTicketsJob`, `AffiliateCommissionService`) with `try/catch` mail transport failover and a 3s SMTP timeout (`config/mail.php`) so unreachable SMTP servers never block or time out Stripe webhook / polling responses.
4. **Batched Multi-Row Ticket Minting (`TicketMintingService::mintForOrder`)**:
   - Replaced per-ticket `Ticket::create()` loops with bulk `DB::table('tickets')->insertOrIgnore($chunk)` (`500` rows/chunk) for 10K–1M users/day throughput.
5. **Frontend Default Gateway Consistency (`CheckoutBottomSheet.tsx` & `PaymentStatusMonitor.tsx`)**:
   - Defaulted `selectedGateway` to `'stripe'` while keeping `'simulator'` selectable in local/dev environments, and added clean `isExpired` session recovery UX.

---

## [DEC-018] Comprehensive Bilingual SEO, Geo-Regional SEO (Iraq & MENA) & Generative Engine Optimization (GEO / AI Search) (`034-seo-and-geo-optimization`)
**Status:** IMPLEMENTED  
**Date:** 2026-10-27  

### Decision
1. **Zero Visual UI Mutation & Centralized SEO/GEO Engine (`frontend/src/lib/seo.ts`, `JsonLdScript.tsx`)**:
   - Preserved 100% of existing visual UI components untouched; implemented all SEO and GEO capabilities via `<head>` metadata (`generateMetadata`), `<script type="application/ld+json">` structured data graphs, `robots.ts`, `sitemap.ts`, and `/llms.txt` / `/llms-full.txt` route handlers.
   - Resolved canonical origin via `NEXT_PUBLIC_SITE_URL` (with `SITE_URL` / `NEXT_PUBLIC_APP_URL` support) and `https://knzin.com` as the deterministic production fallback.
2. **Bilingual + Geo-Regional Metadata (`ar`, `ar-IQ`, `en`, `x-default`) & `/draws` → `/raffle` Canonical Consolidation**:
   - Replaced static Arabic layout metadata in `frontend/src/app/[locale]/layout.tsx` with locale-aware `generateMetadata` emitting `alternates.languages` (`ar`, `ar-IQ`, `en`, `x-default`), localized `openGraph` (`ar_IQ` / `en_US`), `twitter` (`summary_large_image`), and Iraq Geo-Regional tags (`geo.region: IQ`, `geo.placename`, `ICBM: 33.3152, 44.3661`, `content-language`).
   - Added dynamic `generateMetadata` across `/[locale]`, `/[locale]/courses/[slug]` (with server-fetched course title, description, and cover image), `/[locale]/raffle`, `/[locale]/draws` (canonicalized to `/[locale]/raffle` to prevent duplicate-content indexing), `/[locale]/affiliate`, and `/[locale]/search` (`search/layout.tsx`).
3. **Schema.org JSON-LD Entity Graphs for Rich Results & AI Search**:
   - Injected `EducationalOrganization` (serving `IQ` & `MENA`), `WebSite` (`SearchAction` targeting `/[locale]/search?q={search_term_string}`), `ItemList` (active courses with USD `Offer`s), and `FAQPage` (authoritative localized platform Q&A) on `/[locale]`.
   - Injected `Course` + `Product` (USD price, syllabus sections, provider) and `BreadcrumbList` on `/[locale]/courses/[slug]`, and `WebPage` + `BreadcrumbList` on `/[locale]/raffle`.
4. **Crawlability, Private Route `X-Robots-Tag` Shield & AI/GEO Knowledge Endpoints (`/llms.txt` & `/llms-full.txt`)**:
   - Created `frontend/src/app/robots.ts` welcoming both standard search crawlers and AI search engines (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`) on public routes while disallowing private/admin/account/checkout/player paths.
   - Enforced `X-Robots-Tag: noindex, nofollow, noarchive` in `frontend/src/middleware.ts` for all private/admin/auth/player routes.
   - Created `frontend/src/app/sitemap.ts`, `frontend/src/app/llms.txt/route.ts`, and `frontend/src/app/llms-full.txt/route.ts` to expose live bilingual course catalogs, USD pricing ($2 part / $10 bundle), promotional draw tiers, and the 40% direct affiliate commission + 40% co-prize split in structured Markdown for LLM citation.

---

## [DEC-019] Admin Per-Platform Social Media Visibility & URL Control (`035-admin-social-links-visibility`)
**Status:** IMPLEMENTED  
**Date:** 2026-10-27  

### Decision
1. **Per-Platform Visibility Toggles + Empty-URL Auto-Hide (`site_shell` CMS)**:
   - Added `social_<platform>_enabled` (`facebook`, `instagram`, `x`, `tiktok`, `youtube`, `linkedin`, defaulting to `true`) in `LandingCmsService::getDefaults('site_shell')` and `SiteShellSectionContent` (`frontend/src/types/cms.ts`).
   - Updated `resolveSocialLinks(siteShell)` (`frontend/src/lib/social-links.tsx`) so any platform with `social_<id>_enabled === false` OR an empty/cleared URL (`""`) is filtered out and never rendered to users.
   - Updated `LandingCmsService::sanitizeSectionData()` so cleared string CMS fields arriving as `null` via Laravel's `ConvertEmptyStringsToNull` middleware are persisted as `''` rather than falling back to canonical defaults.
2. **Clean Collapse in Public Mobile "More" Drawer & Footer (`MobileMoreDrawer.tsx` & `Footer.tsx`)**:
   - When 1–4 platforms are enabled, `MobileMoreDrawer.tsx` centers the active icon buttons with balanced spacing (`justify-center gap-3`); when 5–6 are enabled, it distributes them across the row (`justify-between gap-2`).
   - When all 6 platforms are disabled (`socialLinks.length === 0`), `mobile-more-social-row` in `MobileMoreDrawer.tsx` and `footer-section-social` in `Footer.tsx` collapse cleanly (with `footer-section-knzin` expanding to `lg:col-span-12`).
3. **Admin Site Shell Control Cards & Live Preview (`/[locale]/admin/landing/site-shell` & `CmsFormLayout.tsx`)**:
   - Upgraded `/[locale]/admin/landing/site-shell` to display per-platform cards with platform icon, live status badge (`Visible to users` vs `Disabled (Hidden)` / `Empty URL (Hidden)`), explicit Enable/Disable checkbox (`toggle-social-${id}`), URL input (`input-social-${id}`), active count badge (`X / 6`), and bulk `Enable All` / `Disable All` actions.
   - Added real-time Mobile "More" Drawer Social Icons Row preview alongside the Footer preview in `CmsFormLayout.tsx`.

---

## [DEC-020] Imminent (`<= 60s` / `13s`) & Live Moving-Belt In-App Notifications with Direct Belt Auto-Scroll & Motion Sync (2026-10-27)
- **Status**: `LOCKED`
- **Owner Approved Choices**:
  - **A1 (Trigger Timing)**: Trigger both when an active draw countdown enters the final 60 seconds (e.g., 1 minute or 13 seconds left) AND immediately whenever the Admin starts a Live Belt Spin.
  - **A2 (Audience Scope)**: Notify all active users currently browsing the app (both logged-in users and active visitors/guests via the live in-app slide-down banner + Notification Bell entry for logged-in users).
  - **A3 (Click Behavior on `/draws`)**: Auto-scroll directly to the Moving Belt (`#admin-moving-belt-studio`) on `/draws` and ensure the belt is actively spinning (synchronized to the live draw / final countdown) so users immediately see the belt moving while studio controls remain strictly Admin-only.
- **Architectural & Implementation Decisions**:
  1. **Global Active-User Imminent & Live Draw Notifier (`LiveDrawImminentNotifier.tsx` in `SiteFrame.tsx`)**:
     - Monitors active draw countdowns (`IMMINENT_DRAW_WINDOW_SECONDS = 60`) using authoritative server time (`getAuthoritativeNowMs()`) and polls `/api/v1/draws/live-belt` for live spins (`status === 'spinning'`) and server-evaluated imminent draws.
     - Renders a bilingual clickable top slide-down toast (`data-testid="live-draw-imminent-toast"`) deduplicated per draw cycle / spin ID.
  2. **Direct Navigation, Auto-Scroll & Immediate Belt Spin (`AdminMovingBeltStudio.tsx`, `DrawsArena.tsx`, `NotificationItem.tsx`)**:
     - Clicking the notification routes to `/draws?draw={drawId}&tier={tier}&autospin=1#admin-moving-belt-studio` and dispatches `knzin:focus-moving-belt`.
     - `DrawsArena.tsx` and `AdminMovingBeltStudio.tsx` scroll `#admin-moving-belt-studio` into the center of the viewport, select the draw's tier, and immediately start/synchronize the Moving Belt spin using public `/draws/live-belt` ticket pool data so non-admin users see the `#KNZ` tickets moving immediately.
  3. **Backend Imminent 60s & Live Spin Broadcast (`DrawController.php`, `AdminDrawWinnerController.php`, `EvaluateDrawAlertsCommand.php`, `LiveDrawAlertNotification.php`)**:
     - `EvaluateDrawAlertsCommand` notifies all active users (`alertWindow: 'imminent_60s'`) when a published draw is within `<= 60s` of `ends_at`, while preserving the 3-hour pre-draw reminder for ticket holders.
     - `DrawController::liveBeltState()` returns `imminent_draw` metadata and primes an 84-ticket `live_spin` state when a draw enters its final 60 seconds.
     - `AdminDrawWinnerController::broadcastLiveBelt()` and `executeLive()` dispatch `LiveDrawAlertNotification` (`alertWindow: 'live_spin'`) to active users when a live belt spin is triggered.

---

## [DEC-021] External Aiven MySQL Persistence, Admin Media Security, Playback Resume & Arabic Tashkeel Removal (2026-10-29)
- **Status**: `IMPLEMENTED` (`Commits bf8399b, 68c4c65, 4af6132, 382c8f9`)
- **Architectural & Product Decisions**:
  1. **Arabic Brand Orthography (`كنزين` without Tashkeel)**:
     - Standardized the Arabic brand name across all 120 frontend, backend, email, SEO, PWA manifest, and specification files to `كنزين` (removing the U+064E fatha diacritic from `كَنزين`).
  2. **External Managed MySQL Persistence on Render (`render.yaml`, `entrypoint.sh`)**:
     - Replaced ephemeral in-container MariaDB (`127.0.0.1`) with external managed Aiven MySQL (`SSL REQUIRED`) so user registrations, permissions, courses, and payouts persist across container restarts and deploys.
     - Removed plaintext `MAIL_PASSWORD` defaults from repository configuration files (`render.yaml`, `deploy/single-hoster/entrypoint.sh`).
  3. **Mandatory Payout ID Verification & Secure Multi-Format Media Upload**:
     - Affiliate commission payout requests (`PayoutRequestModal.tsx`, `AffiliatePayoutController.php`) require a verified ID document upload (`id_document_url`).
     - Admin lesson video upload (`AdminMediaController.php`) validates both MIME type and binary magic-byte signatures for `mp4`, `webm`, `mov`, and `mkv` up to 64MB.
  4. **Admin Courses UX, Lesson Playback Resume & How-It-Works Preloading**:
     - Replaced manual IQD display label input in Admin Courses with optional strikethrough original USD price (`compare_at_price_cents`).
     - Added client-side lesson video/audio playback position persistence (`frontend/src/lib/progress.ts`) and eager slide image preloading in `HowItWorksModal.tsx`.

---

## [DEC-022] Authoritative Bundle-to-Part Price Redistribution & Live Broadcast Draw Badge Nullability (2026-10-31)
- **Status**: `IMPLEMENTED` (`Commit 79d8009` + active working tree tail)
- **Architectural & Product Decisions**:
  1. **Bundle Price as Single Authoritative Pricing Source (`AdminCourseService::redistributeCoursePricing`)**:
     - `courses.bundle_price_cents` is the single authoritative price input. Editing `bundle_price_cents`, adding a part, or deleting a part transactionally re-derives `part_price_cents` across all parts of that course (assigning remainder cents to the lowest `part_number`s so `sum(part_price_cents) === bundle_price_cents`) and records an admin audit entry (`course_pricing_redistributed`).
     - When `compare_at_price_cents` is `0` or unset, `CourseResource` returns `original_bundle_price_cents: null` (never fabricating a `$12.00` fallback).
  2. **Live Broadcast Draw Badge Nullability (`DrawResource.php`, `DrawCard.tsx`)**:
     - `live_broadcast` draws emit `badge_label: null` and render no text badge on `DrawCard.tsx`, whereas `automated_electronic` draws retain their localized trust badge.

---

## [DEC-023] Unified Single-Dropdown Course Catalog Filtration, Direct 1-Click Cone Select Menu & Verified Completed-Order Purchase Accounting (`039-unified-catalog-filtration`) (2026-11-01)
- **Status**: `IMPLEMENTED`
- **Owner Approved Choices**:
  - **A1 (Single Unified Cone `<Select>` Dropdown & Deletion of Previous Horizontal Category Bar)**: Mount a `44px` (`h-11`) Cone/Funnel icon `<SelectTrigger>` (`data-testid="catalog-funnel-trigger"`) directly beside the inline Search input (`data-testid="catalog-inline-search-input"`), opening a lightweight non-modal (`modal={false}`) anchored `<SelectPopover>` / `<SelectListBox>` dropdown across **all viewports (Desktop & Mobile)** where clicking any option immediately updates the courses grid and auto-closes the dropdown in 1 click (zero modal `Drawer` popup or `"Done"` step). Completely deleted the previous horizontal category tabs bar (`catalog-category-filter-bar` + sliding pill DOM/state code) from `CatalogClientView.tsx` and moved all dynamic Course Categories (`All Courses` + Admin CMS `custom_categories` + multi-category `course.categories`, honoring `coursesCms.show_category_filter`) directly into the Cone `<Select>` dropdown while leaving all Admin Dashboard category files 100% untouched.
  - **A2 (6 Truth-Backed Sort Options)**: `featured` (`Featured / Default`), `most_purchased` (`Most Purchased`), `newest` (`Newest Added`), `most_tickets` (`Most Draw Tickets Included`), `price_asc` (`Lowest Price First`), and `price_desc` (`Highest Price First`). Excluded fake `"Highest Rated"` sorting because `rating_score` (`4.9`) has no database review table yet.
  - **A3 (Saved Quick Filter)**: Included a 1-click `Saved / Bookmarked` item (`savedOnly`) inside the Cone Select dropdown backed by `useSavedCourses()`, updating Category option badge counts dynamically inside the dropdown while keeping all category options visible.
  - **A4 (`Most Purchased` Authoritative Formula)**: `purchase_count = sales_base_count + completed_purchases_count` (counting strictly `orders.status = 'completed'` via `Course::scopeWithCompletedPurchasesCount()`), while preserving raw `sales_base_count` for Admin Course editing so saving a course never double-counts completed customer orders.
  - **A5 (Free-Course Pinning Boundary)**: Free courses (`bundle_price_cents === 0`) are pinned first **only** on `featured` (`Default`), and follow pure chosen metric ordering on the other 5 sort modes.
- **Architectural & Implementation Decisions**:
  1. **Single-Key Versioned Catalog Cache & Cache-Bypass DoS Shield (`CatalogController::flushCatalogCache` & `index`)**:
     - Caches a single base active-courses collection per version (`catalog_courses_active_v{N}`) and applies `sortCoursesCollection()`, `$category` filtering (120-char cap), and `$limit` clamping in-memory so random `?category=` / `?limit=` bot floods never bypass cache or pollute Redis, while `OrderService::fulfillOrder()` and `AdminCourseService::clearCatalogCache()` atomically increment `CACHE_VERSION_KEY`.
  2. **Reusable Composable `<Select>` Primitive, Pure Category Helpers & Schwartzian Sort Parity (`select-dropdown.tsx` & `CatalogFilterControl.tsx`)**:
     - Standardized reusable `Select`, `SelectTrigger`, `SelectPopover`, `SelectListBox`, `SelectItem`, and `FunnelConeIcon` primitives on `@radix-ui/react-dropdown-menu` (`0` extra npm dependencies), paired with pure `buildCatalogCategoryOptions()`, `filterCoursesByCategory()`, O(N) Schwartzian pre-parsed `sortCatalogCourses()`, and `isCatalogSortOption()` runtime allowlist validation.






---

## [DEC-024] End-to-End Full-Stack Performance Optimization, Adaptive Live-Draw Sync & Split Storage Cache Boundaries (`038-fullstack-performance-optimization`) (2026-11-01)
- **Status**: `IMPLEMENTED`
- **Owner Approved Choices**:
  - **A1 (Target Scope)**: Full platform end-to-end across Public Storefront & Draws, Learner Hub/Media, Admin Dashboard/Analytics, Local Dev, and Render Free Single-Hoster container + external Aiven SSL MySQL.
  - **A2 (Smart Adaptive Live-Draw Sync)**: `4s` (`4000ms`) sync on `/draws` & `/raffle` OR whenever any active draw countdown is within `5 minutes` (`<= 300s`) or a live spin is active; lightweight `30s` (`30000ms`) sync on all other visible pages; paused (`null`, `0` requests) when browser tab is hidden or offline (`resolveLiveBeltPollIntervalMs`).
  - **A3 (Public Visuals vs. Protected Media Cache Boundary)**: Fast-cache public visuals (`/storage/(courses|draws|prizes|general|avatars)/*.(webp|png|jpe?g|gif|svg|avif|ico)` with `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`) directly via Nginx (with `/index.php` cold-redeploy DB chunk fallback), while enforcing `Cache-Control: private, no-store, max-age=0`, `Content-Disposition: inline`, and nested `/storage/` PHP/CGI script execution blocking on all protected lesson PDFs, audio, videos (`/api/v1/media/*`, `/storage/course-materials/*`, `/storage/course-audio/*`, `/storage/course-videos/*`) and KYC/payout documents (`MASTER.md` Law 6).
  - **A4 (`Do-Not-Remove` UI & Business Lock)**: Preserved 100% of existing visual aesthetics, `'Tajawal'`, `كنزين` orthography (`DEC-021`), routes, navigation links, footer attribution (`DigAge Solutions / ديجتال أيج`), 3-track draws, Moving Belt, 40% partner attribution, and checkout flows.
- **Architectural & Implementation Decisions**:
  1. **Laravel Route Compilation Unlock (`php artisan route:cache`)**:
     - Extracted all 9 HTTP route closures in `routes/api.php` and `routes/web.php` into `HealthController`, `ProtectedMediaStreamController`, and `PublicStorageFallbackController`.
  2. **Aiven SSL Persistent PDO Reuse & Pre-Cache `ca.pem` Boot**:
     - `deploy/single-hoster/entrypoint.sh` materializes `storage/ca.pem` and writes `MYSQL_ATTR_SSL_CA`, `DB_PERSISTENT=true`, and `DB_CONNECT_TIMEOUT=5` *before* running `php artisan config:cache`, and configures a 512MB-safe dynamic PHP-FPM pool (`pm = dynamic`, `pm.max_children = 6`).
  3. **Additive Hot-Path Indexes, Notification `category` Column & Single-Pass SQL Consolidation**:
     - Migration `2026_11_01_000001_add_fullstack_performance_indexes.php` repairs `idx_orders_status_created`, adds composite indexes across `order_items`, `courses`, `course_parts`, `draws`, `draw_winners`, `tickets`, `affiliate_ledger_entries`, `analytics_sessions`, and `analytics_pageviews`, and adds + backfills indexed `notifications.category` (`DatabaseChannel` + `AppServiceProvider` `saving` hook).
     - Consolidated `AffiliatePayoutService::getConsolidatedWalletBalances()` (`5 -> 1` query), `TicketController` `?summary=1` (`11+ -> <= 2` queries), `NotificationController::unreadCount()` (`1` aggregate query with `->reorder()`), `AdminAnalyticsController` (`42+ -> single-pass SQL aggregates + 15s versioned cache`), and packet-safe dynamic `@@max_allowed_packet` multi-row chunk inserts in `UploadedMediaAsset::persistFromFile()`.
  4. **SSR `<HydrationBoundary>`, Closed-Overlay Deferral & Spurious-`403` Elimination**:
     - `/[locale]/page.tsx` pre-fetches `courses`, `site-wide CMS`, `active draws`, and `concluded draws` in parallel via `HydrationBoundary`; `HeaderHUD` & `CatalogClientView` lazy-mount closed drawers/sheets via `next/dynamic(..., { ssr: false })`; `shouldProbeAdminCapabilities()` skips guaranteed-`403` `/admin/me` calls for non-admin learners while never granting client-side admin authority.

---

## [DEC-025] User-Friendly Bilingual Error Handling & CWE-209 Technical-Leak Firewall (`Frontend + Backend`) (2026-11-01)
- **Status**: `IMPLEMENTED`
- **Owner Approved Choices**:
  - **A1 (Zero Technical/Code Strings in UI Across Both Dev & Prod)**: Never render raw JavaScript exceptions (`Cannot read properties of undefined`, `is not defined`, `TypeError`), HTTP status strings (`HTTP Error 500`, `Blob HTTP 404`), SQL/Eloquent exceptions (`SQLSTATE`, `No query results for model [App\Models\...]`), or internal capability slugs (`Missing capability: manage_draws`) anywhere in the UI—even in `development` mode. Technical diagnostics are logged strictly to `console.error` (frontend) and `Log::error` (backend).
  - **A2 (Context-Matched User Error Surfaces)**: Inline plain-language field/form messages inside modals & forms (Login, Checkout, Payout, Profile), Retry cards for page/section loads, and `FeedbackDialog` / `Toast` for quick actions.
  - **A3 (Clean Reassuring Crash Screens)**: `[locale]/error.tsx` and `app/global-error.tsx` display plain-language reassurance + `"Try Again"` (`إعادة المحاولة`) and `"Home"` (`الرئيسية`) buttons only—no reference codes and no monospace `error.message` box—with automatic full-page reload recovery on stale deployment `ChunkLoadError`s.
  - **A4 (Full-Stack Scope & `Do-Not-Remove` Preservation)**: Full-stack Frontend + Backend bilingual API errors (`0` DB migrations), preserving 100% of existing navigation, CMS `system_notices` customization fields, `كنزين` orthography (`DEC-021`), and uncommitted work from `038` and `039`.
- **Architectural & Implementation Decisions**:
  1. **Central Frontend Error Classifier & Technical-Leak Firewall (`frontend/src/lib/user-error.ts`)**:
     - Exports `isChunkLoadError()`, `isTechnicalOrUnsafeMessage()`, `resolveUserFacingError()`, and `getUserErrorMessage()`.
     - Blocks JS runtime/bundler exceptions, raw HTTP/fetch errors, PHP/Laravel/SQL leaks, internal snake_case capability slugs, and cross-locale mismatches (English server strings on `/ar` or Arabic server strings on `/en`), translating every failure into clear localized guidance across 10 semantic categories (`network`, `timeout`, `chunk_stale`, `session_expired`, `forbidden`, `not_found`, `validation`, `conflict`, `PayloadTooLarge/RateLimit`, `server`).
     - Wired centrally into `api-client.ts`, `field-error.tsx` (`extractApiFieldErrors` + `<FieldError />`), `AdminFeedbackContext.tsx` (`resolveAdminSaveError`), `FeedbackDialog.tsx`, `CmsFormLayout.tsx`, and all 43 public/learner/admin `catch` & render sites, plus `Array.isArray(...)` defensive `.length` guards in `SearchCommandDialog.tsx`, `search/page.tsx`, `profile/page.tsx`, and `CatalogFilterControl.tsx`.
  2. **Hook-Safe Crash Boundaries & `MASTER.md` Law 2 Compliance (`[locale]/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`)**:
     - Replaced the unsafe `try { useSiteWideCms() } catch {}` hook call in `[locale]/error.tsx` with `useContext(QueryClientContext)` reading cached `['public', 'site-wide', 'cms']` data without throwing when React Query context is absent, added root `app/global-error.tsx` (`<html>` + `<body>`), and replaced semantic background tints (`bg-destructive/10`, `bg-rose-500/10`, `bg-emerald-500/10`, `bg-red-50`) with neutral surfaces (`MASTER.md` Law 2).
  3. **Backend Bilingual Locale Middleware & JSend Exception Firewall (`SetApiLocale.php`, `lang/ar/validation.php`, `bootstrap/app.php`)**:
     - Prepended `SetApiLocale` middleware resolving `'ar'` or `'en'` from `X-Locale` -> `Accept-Language`, added complete Arabic validation rules & field attributes (`backend/lang/ar/validation.php`), localized all `bootstrap/app.php` JSend exception renderers (`401`, `403`, `404` model-leak scrub, `405`, `409`, `413`, `422`, `429`, `500` SQL/Throwable scrub), and localized remaining hardcoded English error strings across `EnsureAdminPrincipal`, `EnsureAdminCapability`, `AdminFormRequest`, `AffiliatePayoutController`, `AffiliatePayoutService`, `NotificationController`, `LessonPlaybackController`, `MediaProtectionService`, and `GoogleAuthService`.

---

## [DEC-026] KSA (`Asia/Riyadh`, `UTC+03:00`) Draw Schedule & Unified Admin Dashboard Clock over Canonical UTC Storage (2026-11-01)
- **Status**: `IMPLEMENTED`
- **Owner Approved Choices**:
  - **A1 (Admin-Wide KSA Clock Unification)**: Unify KSA time (`Asia/Riyadh`, `UTC+03:00`, permanent year-round with zero DST) across Draw timers **AND** all Admin Dashboard date columns, timestamps, CSV export slugs, and daily analytics breakdowns (Orders, Payouts, Broadcasts, Users, Courses, Winner Claims, Analytics, Audit Logs, Settings, CMS `"Updated"` clock).
  - **A2 (Admin-Only Timezone Indicator vs. `MASTER.md` Law 4)**: Display a clear bilingual KSA timezone indicator (`بتوقيت السعودية (UTC+3)` in `/ar`, `KSA Time (UTC+3)` in `/en`) strictly inside **Admin Draw forms & Admin Draw schedule headers ONLY**, while keeping Public pages 100% free of country names (`MASTER.md` Law 4).
  - **A3 (Default End Time Pre-Fill)**: Keep relative tier duration from current KSA time (`+1h` / `+24h` / `+7d` / `+30d` in `Asia/Riyadh`) and let Admin freely enter `10:00 AM` or any custom schedule.
  - **A4 (`Do-Not-Remove` Preservation)**: Preserve 100% of existing Admin Draw buttons, tabs, columns, row actions, Card Preview, Prize Editor, Winner Form, and local device image upload (`0` database migrations).
- **Architectural & Implementation Decisions**:
  1. **Canonical UTC Database Persistence (`APP_TIMEZONE=UTC`, `0` Migrations)**:
     - Retained `APP_TIMEZONE=UTC` (`backend/config/app.php`) so existing orders, affiliate ledgers, payouts, and draws never shift by 3 hours, and `useCountdown.ts` expires at the exact universal UTC instant (`10:00 AM` KSA = `07:00:00Z`) simultaneously for every viewer worldwide.
  2. **Browser-OS-Independent KSA Math & Formatting (`frontend/src/lib/timezone.ts`, `frontend/src/lib/admin/format.ts`)**:
     - Replaced `Date.prototype.getTimezoneOffset()` and `new Date(naiveInput).toISOString()` in `DrawForm.tsx` and Quick-Add (`admin/draws/page.tsx`) with deterministic `UTC+03:00` arithmetic (`toKsaDateTimeInputValue`, `ksaDateTimeInputToIso`), eliminating device-timezone drift when an Admin operates from outside Saudi Arabia.
     - Locked `formatDate()` in `frontend/src/lib/admin/format.ts`, `CmsFormLayout.tsx`, CSV filename date slugs, and concluded draw short dates (`DrawsArena.tsx`, `ConcludedDrawsList.tsx`) to `timeZone: 'Asia/Riyadh'`, `calendar: 'gregory'`, and `numberingSystem: 'latn'` (preventing Hijri calendar drift in `'ar'` while honoring `MASTER.md` Law 4 on public surfaces).
  3. **Backend KSA Boundary Normalization & DST-Free SQL Day Bucketing (`backend/app/Support/KsaTime.php`)**:
     - `StoreDrawRequest`, `UpdateDrawRequest`, and `DrawLifecycleService` normalize naive schedule strings as `Asia/Riyadh` -> UTC while preserving explicit ISO offsets (`+03:00`, `Z`), and compare parsed UTC `Carbon` instants for Invariant D4 lock checks.
     - `AdminAnalyticsController` and `AdminSettingsController` compute period boundaries in `Asia/Riyadh`, bind `->copy()->utc()` timestamps for `whereBetween` (preserving B-tree index usage and Laravel PDO `'Y-m-d H:i:s'` binding accuracy), and bucket `daily_series` via `DATE(DATE_ADD(col, INTERVAL 3 HOUR))` on MySQL/MariaDB (`DATE(col, '+3 hours')` on SQLite) without relying on `mysql.time_zone_name` tables.

---

## [DEC-027] Unified Signed-Up User & Multi-Admin Broadcast Audience Inclusion (`/admin/broadcasts`) (2026-11-01)
- **Status**: `IMPLEMENTED`
- **Owner Approved Choices**:
  - **A1 (`All Learners` = All Signed-Up Accounts Including All Admins)**: Selecting `All Learners` (`جميع المتعلمين`) targets 100% of active signed-up user accounts listed under **Users & Permissions** (`/admin/users`), **including all Administrators** (protected owner + all delegated capability admins), across segment counts (`segment_counts`), `sent_count`, the Subscribers Directory table, and CSV exports.
  - **A2 (Exclude Unverified Temporary `"ضيف"` Guest Previews & Internal System Seeds)**: Include all active signed-in users (Google / OTP / Password + all Admins) plus any guest who enrolled/completed an order, while excluding unverified temporary `"ضيف"` guest preview sessions, merged legacy rows (`merged_into_user_id != null`), and internal synthetic system seeds (`admin@knzin.com`, `reserve-pool@knzin.com`, `demo@knzin.com`, `student@knzin.com`, `alifaraj_affiliate@knzin.com`, `LRN-ADMPOOL`, `LRN-5QQD1G`).
  - **A3 (Personal Opt-Out Preference Parity)**: Respect each Admin's personal notification opt-out preference (`allowsNotificationCategory('admin_broadcasts', ...)`) identically to regular learners.
  - **A4 (`Do-Not-Remove` Preservation)**: Preserve 100% of existing `/admin/broadcasts` tabs, 5 segment pills, `In-App` + `Email` channel checkboxes, History table, Search, and CSV Export (`0` DB migrations).
- **Architectural & Implementation Decisions**:
  1. **Single Authoritative Audience Filter (`AdminBroadcastController::applySegmentFilter`)**:
     - Removed `whereDoesntHave('adminCapabilities', status='active')` and the separate uncounted `notifyActiveAdministrators()` side-loop so active Admins are counted and notified once through the main recipient pipeline—eliminating under-counted recipient totals and preventing duplicate emails on `['email']`-only broadcasts.
     - Extended `course_buyers` to match active `courseEntitlements` alongside completed `orders`, and verified per-channel consent via `recipientAllowsSelectedChannels()` before incrementing `sent_count`.
  2. **Explicit Synthetic Seed Denylist vs. Real Corporate `@knzin.com` Mailboxes (`AdminBroadcastNotification`)**:
     - Replaced the blanket `'@knzin.com'` suffix block in `NON_ROUTABLE_EMAIL_SUFFIXES` with `SYNTHETIC_SYSTEM_EMAILS` while keeping RFC-2606 / `.test` / `@test.knzin.com` suffixes blocked on live SMTP, ensuring real corporate `@knzin.com` staff admin mailboxes are never dropped.


---

## [DEC-028] 40% Partners Dashboard Anonymous User Counters (`Accounts Created` & `Course Buyers`), Course Ownership Privacy, Universal Link Attribution & Purchase-Gated 3-Buyers Bonus Ticket (2026-11-02)
- **Status**: `IMPLEMENTED`
- **Owner Approved Choices**:
  - **A1 (Two Anonymous User Counters Only — Zero Course Ownership Details)**:
    - **Counter 1 — Accounts Created (`حسابات أُنشئت عبر رابطك` / `Accounts Created`, `accounts_created_count`)**: Counts verified, active non-guest accounts (`users.referred_by_user_id = $referrerId`, `users.email_verified_at IS NOT NULL`, `users.auth_provider != 'guest'`, `users.status = 'active'`, `users.merged_into_user_id IS NULL`) who registered via the partner's link. Never counts page views, link clicks, or temporary `"ضيف"` guest sessions.
    - **Counter 2 — Users Who Purchased Courses (`مشترون اشتروا دورات` / `Users Who Purchased`, `referred_buyers_count`)**: Counts unique referred users (`DISTINCT orders.user_id`) who completed at least one paid course purchase (`orders.status IN ('completed', 'paid')` and `orders.total_amount_cents > 0`), attributed via `referral_attributions.referrer_user_id = $referrerId` or `users.referred_by_user_id = $referrerId`. Never counts `$0` free courses or unpaid `pending` orders.
    - Both counters are pure anonymous numbers with zero personal user information exposed.
  - **A2 (40% Commission on Every Purchase vs. Unique Buyer Counter & Hiding `Recent Referred Conversions`)**:
    - Partners earn **40% cash commission on every paid course/part purchase** a referred user makes, while the **"Users Who Purchased"** counter shows only the number of **unique people** who bought (e.g., 1 person buying 3 courses counts as `1` buyer, not 3).
    - Removed `Recent Referred Conversions` (`recentConversions`) from `AffiliateDashboardView.tsx` and returned `'recent_conversions' => []` in `AffiliateDashboardController::dashboard()` so partners never see course titles, per-user course counts, or buyer names.
  - **A3 (Purchase-Gated 1-Ticket-per-3-Course-Buyers Bonus)**:
    - Updated `TicketMintingService::mintReferralSignupBonusTickets()` and `ReferralLinkCard.tsx` so the 1-free-draw-ticket-per-3-users bonus counts only unique referred users who created an account AND completed a paid course purchase (`referred_buyers_count`), and triggered evaluation inside `OrderService::fulfillOrder()` as well as OTP/Google auth verification.
  - **A4 (Universal App Link vs. Course Link Attribution)**:
    - Updated `AuthController::register()` and `AuthController::sendOtp()` to accept `referral_code` (from body, `?ref=`, `knzin_ref` cookie, or `X-Referral-Code` header) and cache it inside `otp_auth:<hash>` in `OtpAuthService.php`, plus added automatic `ReferralAttribution` backfill from `$buyer->referred_by_user_id` inside `AffiliateCommissionService::creditSalesCommission()` so whether a follower arrived via an app link (`/?ref=CODE`) or a course link (`/courses/{slug}?ref=CODE`), their account and all future course purchases are attributed to the partner.
  - **A5 (Admin 40% Partners Oversight `/admin/affiliates`)**:
    - Exposed `accounts_created_count` (`حسابات مسجلة` / `Accounts Created`) and `referred_buyers_count` (`مشترون للدورات` / `Course Buyers`) on `/api/v1/admin/affiliates` and rendered both columns/stats in `/[locale]/admin/affiliates/page.tsx`.

---

## [DEC-029] News Belt Mobile Touch-Hold Parity, All-Image/SVG Anti-Malware Winner Avatars & Non-Real Winner Profiles Pool with Live Name Formatting (`040-news-belt-winner-avatars-and-profiles-pool`) (2026-11-03)
- **Status**: `IMPLEMENTED`
- **Owner Approved Choices**:
  - **A1 (News Belt Desktop Hover & Mobile Touch-Hold Parity)**:
    - Default behavior of `ActivityTicker.tsx` and `LatestThreeWinnersRow.tsx` is continuously moving (`animationPlayState: 'running'`).
    - On Desktop, moving the mouse over the belt (`onMouseEnter`) pauses it (`paused`), and moving the mouse off (`onMouseLeave`) resumes movement (`running`).
    - On Mobile, touching and holding (`onTouchStart`) pauses the belt (`paused`) **only while the user's finger remains on the belt**, and lifting the finger off (`onTouchEnd` / `onTouchCancel`) immediately resumes movement (`running`)—eliminating the sticky `:hover` / `:focus` bug on mobile tap (`@media (hover: hover) and (pointer: fine)` in `globals.css`).
  - **A2 (Winner Profile Image Upload in Both Admin Places + All-Image & SVG Anti-Malware Security)**:
    - Added secure **Winner Profile Image (Avatar) Upload** (`winner_avatar_url`) in both `/[locale]/admin/draws/[id]` (`WinnerMetadataForm.tsx`) and `/[locale]/admin/draws/hall-of-fame` (Add Winner, Edit Winner, and Non-Real Winner Profiles Pool).
    - Supports all genuine image extensions (`svg, png, jpg, jpeg, jfif, webp, gif, avif, bmp, ico, tif, tiff, heic, heif`) with client + server 3-layer binary magic-byte inspection and strict SVG XML/script/XXE sanitization (`<script>`, `<!entity`, `onload=`, `javascript:`), while rejecting non-image documents and executables (`.md`, `.exe`, `.php`, `.js`, `.html`, `.zip`).
    - Renders circular winner avatars (`winner.avatar_url` with initial-letter fallback when null) across `#hall-of-fame` (`DrawsArena.tsx`), `ConcludedDrawsList.tsx`, and `LatestThreeWinnersRow.tsx` while strictly preserving `DEC-012` (zero country name text on public winner surfaces).
  - **A3 (Non-Real Winner Profiles Pool & 5-Mode Name Formatting Studio with Live Visual Examples)**:
    - Mounted the **"Non-Real Winner Profiles Pool & Name Formatting Studio"** inside `/[locale]/admin/draws/hall-of-fame` (persisted in `landing.draw_content` as `virtual_winner_profiles` and `winner_name_format`) plus quick-pick / auto-pick and format controls inside `WinnerMetadataForm.tsx`.
    - Provided 5 selectable formatting modes (`first_and_starred_rest`, `first_and_starred_last`, `first_only`, `first_and_initials`, `exact`) with live Arabic (`أحمد محمد علي` → `أحمد م*** ع***`) and English (`Ahmed Mohammed Ali` → `Ahmed M*** A***`) visual examples.

---

## [DEC-030] Permanent First-Click Affiliate Code & Cookie Lock (`حفظ دائم للكود والكوكيز`) and 90-Day CMS Copy Purge (2026-11-26)
- **Status**: `IMPLEMENTED`
- **Owner Approved Choices**:
  - **A1 (First-Click Permanent Lock)**: Once a visitor enters via Partner A's referral link, Partner A's code is locked permanently — both pre-signup in the browser (later clicks on Partner B's link never overwrite Partner A) and post-signup/purchase in MySQL (`users.referred_by_user_id` + `users.locked_commission_rate_bps` take absolute priority over any future `?ref=` link, cookie, or request payload, guaranteeing Partner A's 40% commission even 1+ year later across devices).
  - **A2 (Bilingual Permanent Copy — `حفظ دائم للكود والكوكيز`)**: Replace all legacy `"90 يوماً"` / `"90-day"` / `"90 days"` strings across `affiliate_portal` (`/[locale]/affiliate` header subtitle, Smart Cookie Guarantee card title & description, onboarding bullets), `promotional_referral`, and `affiliate_referral` with permanent code & cookie copy (`حفظ دائم للكود والكوكيز` / `Permanent Code & Cookie Persistence`), while auto-upgrading untouched legacy `"90 يوماً"` rows in `platform_settings` without overwriting custom Admin edits.
- **Architectural & Implementation Decisions**:
  1. **Frontend First-Click Permanent Browser Persistence (`referral-cookie.ts`, `middleware.ts`, `api-client.ts`)**:
     - Enforced First-Click Permanent Lock in `setReferralCookies()` (never overwrites an already-locked partner code unless `{ force: true }`) and bidirectional `cookie <-> localStorage` self-healing in `getReferralData()` with 10-year `max-age` (`3650` days / `315,360,000`s) and HTTPS `secure` flag.
     - Upgraded `middleware.ts` to enforce First-Click Permanent Lock (`effectiveRef = existingRef || incomingRef`) AND perform rolling server-side HTTP `Set-Cookie` renewal on every returning visit (extending browser cookie persistence across Chrome's RFC 6265bis 400-day cap and strengthening Safari ITP longevity).
     - Wired `api-client.ts` to resolve `X-Referral-Code` through `getStoredReferralCode()` instead of raw `localStorage`.
  2. **Backend Authoritative Permanent Account Lock & Merge Preservation (`AffiliateAttributionService.php`, `OrderService.php`, `AffiliateCommissionService.php`, `AccountMergeService.php`, `config/knzin.php`)**:
     - Added `AffiliateAttributionService::resolveLockedReferrerForBuyer()` (following merged referrer accounts and enforcing anti-self-referral) and promoted permanent account lock (`users.referred_by_user_id` + `locked_commission_rate_bps`) to **Layer 1 (highest priority)** in both `OrderService::createOrder()` and `AffiliateAttributionService::recordAttribution()`.
     - Fixed `AccountMergeService::mergeGuestIntoGoogle()` to carry over `referred_by_user_id` and `locked_commission_rate_bps` from paid guest accounts onto the surviving Google account (guarded by `$guestHasPaidOrder` to block unpaid pre-registration poisoning).
     - Updated `config/knzin.php` `affiliate.cookie_duration_days` default from `30` to `3650`.
  3. **CMS Auto-Upgrade & Idempotent Migration (`LandingCmsService.php`, `2026_11_26_000002_upgrade_legacy_90_day_affiliate_cms_copy.php`)**:
     - Upgraded all 14 legacy 90-day CMS defaults across `affiliate_portal`, `promotional_referral`, and `affiliate_referral`, added exact legacy string auto-upgrade rules (including `onboarding_points_ar/en`) in `LandingCmsService`, and added an idempotent DB migration to upgrade persisted untouched rows and flush CMS caches on deploy.
  4. **Honest Browser Constraint Note**:
     - Database account binding (`users.referred_by_user_id` + `locked_commission_rate_bps`) is strictly permanent forever across all devices. Pre-signup anonymous browser storage is maximized to the platform ceiling (rolling HTTP `Set-Cookie` + `localStorage` backup covering 1+ year on Chrome/Edge/Firefox), while Safari/iOS ITP or manual browser-data clearing can still clear anonymous pre-signup storage if a visitor never registers or revisits.


---

## [DEC-031] Universal KNZiN Design-System Fallback Image (`AppImage`) & Tiered Sovereign Owner Controls (`manage_payment_gateway` + `is_permanent_admin`) (2026-11-29)
- **Status**: `IMPLEMENTED`
- **Owner Approved Choices**:
  - **A1 (Tiered Sovereign Governance)**: Founding Protected Owner (`muazaldalil@gmail.com`, Tier 0) holds exclusive authority to grant/revoke `manage_payment_gateway` and promote/demote Permanent Admins (`users.is_permanent_admin`, Tier 1). Promoted Permanent Admins automatically receive all 7 operational admin capabilities (6 core + Payment Gateway Vault) and are permanently protected against modification, revocation, suspension, merge, or deletion by all non-owner admins, while remaining strictly unable to delegate `manage_payment_gateway` or promote/demote Permanent Admins. Only `muazaldalil@gmail.com` may demote a Permanent Admin (requiring an audited reason and immediately revoking active `admin_session_token`s).
  - **A2 (Least-Privilege Payment Gateway Scope)**: `manage_payment_gateway` unlocks strictly the Stripe Payment Key Vault (`/api/v1/admin/settings/payment-gateway*` and `<StripeKeyVaultCard />` on `/[locale]/admin/settings`) behind the actor's own 3 Admin Security Questions, without granting access to general Platform Settings (`SettingsForm`), Courses, Draws, or Users, while keeping security alert emails dispatched to `muazaldalil@gmail.com` on every Stripe mutation.
  - **A3 (Universal Fallback Image Coverage)**: Use the bespoke KNZiN fallback image (`/images/knzin-fallback.webp`) for all missing or broken content images (Courses, Draws, Prizes, CMS, Admin previews) AND broken avatar URLs across the entire app, while keeping clean initial-letter circles when a user or winner has no avatar uploaded.
  - **A4 (Bespoke KNZiN Artwork)**: Generated centered Obsidian (`#0a0d14`) + Royal Blue (`#1877f2`) + Gold (`#f5b301`) diamond crown-shield emblem with zero text, optimized to 17 KB WebP (`frontend/public/images/knzin-fallback.webp`).
- **Architectural & Implementation Decisions**:
  1. **Schema & Model Protections (`2026_11_29_000001_add_payment_gateway_capability_and_permanent_admin.php`, `AdminCapabilities.php`, `User.php`, `AdminCapability.php`)**:
     - Expanded MySQL/MariaDB `chk_admin_capabilities_approved_set` CHECK constraint with `'manage_payment_gateway'` and added non-fillable `is_permanent_admin`, `permanent_admin_granted_at`, and `permanent_admin_granted_by_user_id` on `users`.
     - Enforced Owner-only checks in `AdminCapabilityController`, `AdminCapabilityService`, `AdminUserController::updatePermanentAdmin`, `RevokeAdminCapabilityCommand`, `CapabilityManager.tsx`, and `admin/users/page.tsx`.
  2. **Universal Resilient `<AppImage />` & Safe URL Resolver (`frontend/src/lib/image.ts`, `frontend/src/components/ui/AppImage.tsx`)**:
     - Replaced all 31 bare `<img>` / `<Image>` render sites across 22 frontend files with `<AppImage />`, providing URL normalization (`localhost/storage/` -> `/storage/`, Google `/imgres`), unsafe-scheme blocking, SSR pre-hydration broken-image recovery (`complete && naturalWidth === 0`), and loop-safe fallback swapping.

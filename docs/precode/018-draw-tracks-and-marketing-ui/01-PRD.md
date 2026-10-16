# Product Requirements Document (PRD): 018-draw-tracks-and-marketing-ui

## 1. Executive Summary & Vision
- **Project Name**: `018-draw-tracks-and-marketing-ui`
- **Status**: IN_REVIEW
- **Target Audience**: Learners, draw participants, promotional partners (`شركاء الـ 40%`), and platform administrators across the bilingual (`AR` / `EN`) KNZiN ecosystem.
- **Core Value Proposition**: Deliver the complete client-audited KNZiN marketing, draw track, course-ticket, and financial operations blueprint:
  1. **Marketing Hero & Clean CMS**: Display the official KNZiN Economic Advisor Hook, `$10.00` full course (`6` parts = `12` tickets) vs `$2.00` single part (`1` ticket), `3` free registration tickets, `40%` promoter / `60%` platform split, and `$100k / $30k / $6k` cash draws with a 10-minute Pre-Draw interactive pulse.
  2. **3-Track Draw Arena + Last 10 Winners**: Blue Straight Track (`$6,000` Daily, `500+` tickets), Green U-Shaped Track (`$30,000` Weekly, `4,000+` tickets), and Gold U-Shaped Track (`$100,000` Monthly, `120,000` tickets) plus a directly visible **Last 10 Winners (`آخر 10 فائزين`)** section.
  3. **Admin Financial Analytics & Triggered vs. Auto Winner Separation**: Display real platform profit (`60%` platform share on referred sales + `100%` on direct sales vs `40%` promoter share), ticket-driven course revenue (`1` ticket per part vs `12` tickets per full course), and strict separation between **Admin-Triggered Winners (`محدد إدارياً`)** and **Auto Random Winners (`عشوائي تلقائي`)** directly on the main `/[locale]/admin` dashboard.
  4. **Manual Contact / Western Union Payouts & 1-Click Balance Zeroing**: Promoters request withdrawals with their Name + WhatsApp/Phone for manual transfer (e.g., Western Union), and Admins can zero out / settle a promoter's balance with 1 click on both `/admin/payouts` and `/admin/affiliates` without mandatory receipt file uploads.

---

## 2. Target Personas & User Journeys

### Primary Persona 1: Learner & Draw Participant (`المشترك والطالب`)
- **Goal**: Enroll in practical courses (`$2` per part for `1` ticket, or `$10` for all `6` parts at once to receive `12` tickets), watch the 3-Track Draw Arena, see their own ticket serial on the track, and view the Last 10 Winners directly on the Draw Arena page.
- **Key Journey**:
  1. Lands on `/[locale]`, reads the KNZiN Hook (`«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»`), and sees the 10-minute Pre-Draw pulse + `[ مشاهدة السحوبات المباشرة ]` CTA.
  2. Enrolls in either 1 part (`$2` -> `1` ticket) or the full 6-part course bundle at once (`$10` -> `12` tickets).
  3. Visits `/[locale]/draws` to watch the 🔵 Daily, 🟢 Weekly, and 🟡 Monthly tracks, spots their active ticket serial on the ribbon, and scrolls directly to the **Last 10 Winners (`آخر 10 فائزين`)** section on the same page.

### Primary Persona 2: Promotional Partner (`شريك الـ 40%`)
- **Goal**: Share their referral link via **`شركاء الـ 40%`** (`40% Partners`), earn `40%` (`$4.00` on `$10.00` bundle), and submit a simple manual withdrawal request (`Western Union / تواصل يدوي`) once reaching `$15.00+` so the Admin can contact them and transfer their payout.

### Primary Persona 3: Platform Administrator (`إدارة المنصة`)
- **Goal**:
  1. View real net profits (`60%` platform / `40%` promoter split + ticket revenue from `$2` parts and `$10` 12-ticket bundles) directly on `/[locale]/admin`.
  2. Trigger draw winners in `/[locale]/admin/draws/[id]` (either Targeted Ticket `#KNZ-...` or Auto Random Mode) with any ticket selectable at any time, and see **Triggered Winners vs. Auto Random Winners** separated clearly in the analytics dashboard.
  3. Manually transfer promoter payouts (e.g., Western Union) and click a 1-click **"Zero Balance / Mark Paid (`تصفير الرصيد يدوياً`)"** button in `/admin/payouts` or `/admin/affiliates` to zero out the promoter's balance.
  4. Edit all texts, tracks, images, courses (`12` bundle tickets / `1` part ticket), and settings from the Admin Panel.

---

## 3. Functional Requirements (P0 / P1 / P2)

### P0 (Must Have for v1)
- [x] **FR-001 (Database & CMS Overwrite + 12-Ticket Course Audit)**:
  - Overwrite all legacy `landing.*` rows in `platform_settings` (`knzin_db`) and update `LandingCmsService.php` defaults with the KNZiN Hook, `$10.00` full course (`6` parts = `12` tickets), `$2.00` single part (`1` ticket), `3` free registration tickets, `40%` promoter / `60%` platform split (`$15.00` min payout), and `$100k / $30k / $6k` cash draws.
  - Update `CourseCatalogSeeder.php` and the `courses` table in `knzin_db` so every 6-part course grants `bundle_promotional_tickets = 12` when bought all at once and `part_promotional_tickets = 1` when bought one part at a time (while preserving Admin editability in `/admin/courses`).
- [x] **FR-002 (Marketing Hero Layout & 10-Minute Pre-Draw Interactive Alert)**: Match `Ali/knzin_final_ui_desktop_screen.png` & `Ali/knzin_final_ui_mobile_screens.png`, display the KNZiN Hook in the Hero stage, and activate the 10-minute Pre-Draw visual pulse + `[ مشاهدة السحوبات المباشرة ]` (`Watch Live Draws`) button.
- [x] **FR-003 (3-Track Programmatic Draw Arena + Inline "Last 10 Winners" Section)**:
  - Render the 🔵 Daily Straight Track (`500+` tickets), 🟢 Weekly U-Shaped Track (`4,000+` tickets), and 🟡 Monthly Gold U-Shaped Track (`120,000` tickets) with moving pointer arrow (`▼`), user's own ticket serial on the track, and Programmatic Transparency Box (`آلية الاختيار البرمجي`).
  - Render the **Last 10 Winners (`آخر 10 فائزين`)** section directly on `/[locale]/draws` (`DrawController::concluded()` returning the latest 10 winners).
- [x] **FR-004 (Admin Target Ticket Trigger, Unlimited Re-Selection & Triggered vs. Auto Tracking)**:
  - Seed `5,000` Admin Reserve Tickets (`#KNZ-ADM-0001`..`#KNZ-ADM-5000`).
  - Drop `uq_draw_winners_serial` on `draw_winners` so any ticket can be selected or targeted at any time across any number of draws.
  - Store `selection_mode` (`'targeted'` vs `'random_real'`) on `draw_winners` whenever an Admin triggers a winner in `/[locale]/admin/draws/[id]`.
- [x] **FR-005 (Admin Financial & Ticket Revenue Analytics on `/[locale]/admin`)**:
  - Display a comprehensive **Financial & Ticket Analytics Section** directly at the top of `/[locale]/admin`:
    1. **Gross Course & Ticket Sales (`إجمالي إيرادات الكورسات والتذاكر`)**: Total revenue and tickets issued from Full 6-Part Course Bundles (`12` tickets each) vs Single Parts (`1` ticket each).
    2. **Real Platform Profit (`60%` vs `40%` Split)**: Shows **Net Platform Profit (`صافي أرباح المنصة الحقيقية: 100% من المبيعات المباشرة + 60% من مبيعات المروجين`)** vs **Promoter 40% Share (`حصة المروجين 40%`)**.
    3. **Triggered vs. Auto Random Winners Breakdown (`إحصائيات الفائزين: محدد إدارياً مقابل عشوائي تلقائي`)**: Clearly separates count and prize valuation of **Admin-Triggered Winners (`محدد إدارياً`)** from **Auto Random Winners (`عشوائي تلقائي`)**.
- [x] **FR-006 (Manual Contact / Western Union Payouts & 1-Click Balance Zeroing)**:
  - Update `PayoutRequestModal.tsx` so promoters request payouts via manual transfer (`Western Union / تواصل يدوي`) by providing Full Name + WhatsApp/Phone + Transfer Details (clearly stating transfers are executed manually by Admin after contacting the promoter).
  - Make receipt upload and reference number optional in `SettlePayoutRequest.php` / `PayoutSettleDialog.tsx` so Admins can settle a payout and zero the balance with 1 click.
  - Add a **1-Click "Zero Balance (`تصفير الرصيد يدوياً`)"** action (`POST /api/v1/admin/affiliates/{userId}/zero-balance`) directly on `/[locale]/admin/affiliates` so the Admin can zero out any promoter's available balance immediately after paying them manually.
- [x] **FR-007 (Unified `شركاء الـ 40%` Link, Dedicated `/[locale]/profile` & Icon-Free/Borderless Badges)**:
  - Unify duplicate partner links into **`شركاء الـ 40%`** (`40% Partners`), route Mobile Tab 5 (`حسابي`) to `/[locale]/profile`, and enforce zero leading icons, zero borders, and zero backgrounds on all informational badges.

### P2 (Post-v1 / Deferred to Next Separate Feature)
- [ ] **FR-201 (Email Automation & Marketing Broadcast List)**: Automated pre-draw emails to active non-expired ticket holders and Admin bulk email campaign list (deferred to feature `019`; Agent will remind Owner upon completing `018`).

---

## 4. Formal User Stories & Acceptance Criteria

### User Story US-01: 12-Ticket Course Bundle Audit, Marketing Hero & 10-Minute Pre-Draw Alert
**As a** learner on `/[locale]`  
**I want to** see the authentic KNZiN Hook, receive `1` ticket when buying a single `$2` part or `12` tickets when buying the full `$10` 6-part course at once, and see the 10-minute Pre-Draw visual pulse  
**So that** I clearly understand the ticket reward advantage of buying the full course and never miss a draw.  

**Acceptance Criteria (Given / When / Then)**:
- **Given** a 6-part course in the catalog,
- **When** a user views the course card, ticket ladder, or purchases a course,
- **Then** buying 1 part grants `1` ticket (`part_promotional_tickets = 1`) and buying the full 6-part bundle at once grants `12` tickets (`bundle_promotional_tickets = 12`).

### User Story US-02: 3-Track Programmatic Draw Arena & Inline Last 10 Winners
**As a** learner on `/[locale]/draws`  
**I want to** watch the Blue Straight (`$6k` Daily), Green U-Track (`$30k` Weekly), and Gold U-Track (`$100k` Monthly) pointer animations, see my own ticket serial on the track, and view the Last 10 Winners directly on the page  
**So that** the entire draw experience and recent winner history are visible in one place.  

**Acceptance Criteria (Given / When / Then)**:
- **Given** a user visits `/[locale]/draws`,
- **When** the page loads,
- **Then** the 3-Track Draw Arena renders at the top with the moving pointer arrow (`▼`) and the **Last 10 Winners (`آخر 10 فائزين`)** section renders directly below it on the same view.

### User Story US-03: Admin Financial Analytics (60%/40% Split, Time Filtration by 7d/15d/30d/Month + Live Daily Breakdown, Triggered vs. Auto Winners)
**As a** Platform Administrator on `/[locale]/admin` and `/[locale]/admin/draws/[id]`  
**I want to** trigger draw winners (Targeted Ticket or Auto Random Mode with any ticket selectable anytime) and filter our financial & distributed-commission analytics by **7 Days (`أسبوعي`), 15 Days (`15 يوم`), 30 Days (`30 يوم`), This Month (`هذا الشهر`), Previous Month (`الشهر السابق`), or any Specific Month (`YYYY-MM`)** while seeing how the numbers change **day-by-day (`التغير اليومي`)**  
**So that** we know our exact marketing/commission expenses (`مجموع النسب الموزعة 40%`) and our real net profit (`مجموع أرباحنا الصافية`) for any period.  

**Acceptance Criteria (Given / When / Then)**:
- **Given** an Administrator views `/[locale]/admin` and selects a period filter (`7d`, `15d`, `30d`, `this_month`, `last_month`, `YYYY-MM`, or `all`),
- **When** the financial analytics panel loads or updates,
- **Then** it displays for that period:
  1. **Gross Course & Ticket Revenue (`إجمالي المبيعات`)**: Broken down by 12-ticket bundles (`$10`) vs 1-ticket parts (`$2`).
  2. **Total Distributed Promoter Commissions (`مجموع النسب اللي اتوزعت للمروجين 40% — النفقات`)**: Total `$` distributed to promoters in that period, number of promoters credited, Paid/Zeroed (`مدفوع ومصفر`) vs Pending/Available (`متاح للسحب`).
  3. **Real Net Platform Profit (`مجموع أرباحنا الصافية`)**: `100%` of direct sales + `60%` of promoter-referred sales.
  4. **Live Daily Breakdown (`التغير اليومي للأرباح والنسب الموزعة`)**: A day-by-day breakdown inside the selected week/15-day/30-day/month filter showing daily gross sales, daily `40%` distributed commissions, and daily net platform profit so daily changes are immediately visible alongside the period summary.
  5. **Triggered vs. Auto Random Winners (`فائزون محددون إدارياً مقابل فائزون بالسحب العشوائي`)** and the **Last 10 Winners Revenue Audit Table**.

### User Story US-04: Manual Western Union Payouts & 1-Click Balance Zeroing
**As a** Platform Administrator on `/[locale]/admin/payouts` or `/[locale]/admin/affiliates`  
**I want to** contact promoters manually to send their payout (e.g., via Western Union) and click a 1-click button to zero out their available balance without being forced to upload a receipt file  
**So that** manual off-platform transfers are immediately reflected by zeroing the promoter's balance on the site.  

**Acceptance Criteria (Given / When / Then)**:
- **Given** a promoter has an available balance or a pending withdrawal request,
- **When** the Admin clicks **"Confirm Manual Transfer & Zero Balance (`تأكيد التحويل اليدوي وتصفير الرصيد`)"** on `/admin/payouts` or `/admin/affiliates`,
- **Then** the backend zeroes out the promoter's available balance via an audited `payout_debit` ledger entry and marks the payout `completed` without requiring a mandatory file upload.

### User Story US-05: Persistent Referral Cookie & Delayed-Purchase Attribution (`ضمان نسبة المروج 40% عند الشراء اللاحق`)
**As a** Celebrity, Influencer, or Ordinary Promoter sharing a referral link (`?ref=CODE`)  
**I want** any visitor who clicks my link — even if they do not buy immediately and return days or weeks later to open the site and purchase — to remain attributed to me  
**So that** my `40%` commission is never lost when a referred learner buys later.  

**Acceptance Criteria (Given / When / Then)**:
- **Given** a visitor lands on any page with `?ref=CODE` and leaves without buying immediately,
- **When** the visitor returns later (same day, days later, or weeks later) and completes a course or part purchase,
- **Then** the platform resolves the referrer via a **3-Layer Attribution Chain** (1: Browser Cookie `knzin_ref` + `localStorage` backup captured automatically on entry, 2: HTTP Cookie `knzin_ref`, 3: Permanent `users.referred_by_user_id` bound to the user account on signup/login) and credits the promoter's `40%` commission (`sales_commission` ledger entry) automatically.

---

## 5. Explicitly Out of Scope
- **Email Automation & Marketing Broadcast List (`نظام الإشعارات والبريد الإلكتروني`)**: Deferred to the next standalone feature (`019`).
- **Automated Direct Card/Bank Disbursement Gateways**: Promoters cannot pull money automatically from the platform; all payouts are requested on-platform and transferred manually by Admin (e.g., Western Union).

---

## 6. Non-Functional Requirements & Compliance
- **Performance**: `60fps` windowed 3-Track pointer animation; single aggregated query for `/api/v1/admin/analytics`.
- **Accessibility & Localization**: Full `AR` (`RTL`) / `EN` (`LTR`) parity using CSS Logical Properties and icon-free, borderless badges.
- **Security**: All Admin financial, draw-trigger, and balance-zeroing endpoints strictly guarded by `auth:sanctum`, `admin.principal`, and capability middleware with immutable `AdminAuditWriter` logs.

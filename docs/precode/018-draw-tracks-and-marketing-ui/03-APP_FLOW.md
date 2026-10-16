# App Flow & State Machine: 018-draw-tracks-and-marketing-ui

## 1. Route Map & Navigation Hierarchy

| Route Path | Access Level | Navigation Label (`AR` / `EN`) | Source Component | Next Potential Routes |
| :--- | :--- | :--- | :--- | :--- |
| `/[locale]` | Public | `الدورات` / `Courses` | `frontend/src/components/catalog/CatalogClientView.tsx` | `/[locale]/draws`, `/[locale]/courses/[slug]`, `/[locale]/affiliate` |
| `/[locale]/draws` & `/[locale]/raffle` | Public | `السحوبات` / `Draws` | `frontend/src/components/draws/DrawsArena.tsx` | `/[locale]`, `/[locale]/dashboard` |
| `/[locale]/affiliate` | Public / Protected | `شركاء الـ 40%` / `40% Partners` | `frontend/src/components/affiliate/AffiliateDashboardView.tsx` | `/[locale]`, `/[locale]/auth/login` |
| `/[locale]/dashboard` | Protected (Learner) | `دوراتي` / `My Learning` | `frontend/src/components/dashboard/LearnerDashboardView.tsx` | `/[locale]/courses/[slug]/learn`, `/[locale]/draws` |
| `/[locale]/profile` | Public / Protected | `حسابي` / `Profile` | `frontend/src/app/[locale]/profile/page.tsx` | `/[locale]/dashboard`, `/[locale]/affiliate`, `/[locale]/auth/login` |
| `/[locale]/admin` | Protected (Admin) | `لوحة الإدارة` / `Admin Panel` | `frontend/src/app/[locale]/admin/page.tsx` | `/[locale]/admin/draws`, `/[locale]/admin/payouts`, `/[locale]/admin/affiliates`, `/[locale]/admin/courses` |
| `/[locale]/admin/draws/[id]` | Protected (Admin) | `إدارة السحب` / `Manage Draw` | `frontend/src/app/[locale]/admin/draws/[id]/page.tsx` | `/[locale]/admin/draws`, `/[locale]/draws` |
| `/[locale]/admin/payouts` & `/affiliates` | Protected (Admin) | `تسوية السحوبات` / `Payouts & Affiliates` | `frontend/src/app/[locale]/admin/payouts/page.tsx` & `affiliates/page.tsx` | `/[locale]/admin` |

---

## 2. Primary User, Promoter Cookie Attribution & Admin Journey Flowcharts

```mermaid
flowchart TD
    Visitor(["Visitor Lands with ?ref=CODE"]) --> CaptureCookie["Layer 1: Auto-Capture knzin_ref in 90-Day Cookie + localStorage"]
    CaptureCookie --> LeavesOrBrowses{"Buys Immediately or Leaves?"}
    LeavesOrBrowses -- "Leaves & Returns Days/Weeks Later" --> AccountBind["Layer 2: Bind users.referred_by_user_id on Signup/Login"]
    LeavesOrBrowses -- "Buys Immediately" --> CourseBuy{"Enroll in Course?"}
    AccountBind --> CourseBuy
    CourseBuy -- "1 Part ($2.00)" --> Grant1["Grant 1 Draw Ticket + Credit 40% ($0.80) to Promoter & 60% ($1.20) to Platform"]
    CourseBuy -- "Full 6 Parts ($10.00)" --> Grant12["Grant 12 Draw Tickets + Credit 40% ($4.00) to Promoter & 60% ($6.00) to Platform"]
    Grant1 --> DrawsArena["/[locale]/draws — 3-Track Arena + Last 10 Winners"]
    Grant12 --> DrawsArena

    Admin(["Admin Opens /[locale]/admin"]) --> FilterBar["Select Time Filter: 7d | 15d | 30d | This Month | Prev Month | Custom Month (YYYY-MM) | All"]
    FilterBar --> FinanceView["View Period Totals + Live Daily Breakdown: Gross Sales, 40% Distributed Commissions (Expenses), 60%/100% Net Profit, Triggered vs Auto Winners"]
    Admin --> DrawControl["/[locale]/admin/draws/[id]: Trigger Target Ticket (#KNZ-...) or Auto Random Winner"]
    Admin --> ManualPayout["Contact Promoter (Western Union) -> Click '1-Click Zero Balance (تصفير الرصيد يدوياً)'"]
```

---

## 3. The 5-State UI Matrix
Every core view and interactive component explicitly handles all 5 states (`Idle`, `Loading`, `Success`, `Error`, `Empty`):

| View / Component | 1. Idle State | 2. Loading / Pending | 3. Success State | 4. Error State | 5. Empty State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Home Hero & Pre-Draw Pulse (`CatalogClientView.tsx`)** | Displays KNZiN Hook, live countdowns (`$100k`, `$30k`, `$6k`), `$2` (1 ticket) / `$10` (12 tickets) ladder, and Hall of Fame | Shimmer skeleton cards matching Hero and Course Grid heights (`CLS <= 0.1`) | Smooth countdown ticking every 1s; clicking Watch Live Draws navigates to `/[locale]/draws` | Graceful fallback to default KNZiN Hook and cached draw schedule if API fails | If zero active draws exist, displays upcoming draw schedule banner + `$10` courses |
| **3-Track Draw Arena + Last 10 Winners (`DrawsArena.tsx`)** | Renders Blue Straight (`$6k`), Green U-Track (`$30k`), and Gold U-Track (`$100k`) + inline Last 10 Winners list | Track skeleton + animated pointer sweep (`جاري فحص التذاكر على المسار...`) | Pointer arrow (`▼`) smoothly decelerates and locks onto `winning_ticket_serial`; Last 10 Winners visible below | Inline retry banner if `/api/v1/draws/active` fails to load | If user has no active tickets, shows track with prompt to get 3 free tickets or enroll (`$2` = 1 ticket, `$10` = 12 tickets) |
| **Admin Time-Filtered Finance & Daily Breakdown (`admin/page.tsx`)** | Shows Period Filter (`7 أيام`, `15 يوم`, `30 يوم`, `هذا الشهر`, `الشهر السابق`, `اختيار الشهر`, `الكل`), Gross Sales, `40%` Distributed Commissions (`النفقات`), `60%` Net Platform Profit, Live Daily Breakdown table, and Triggered vs Auto Winners | Skeleton metric cards & daily rows while `/api/v1/admin/settings?period=...` resolves | Live-synced USD metrics + day-by-day movement table + Last 10 Winners showing `Triggered (محدد إدارياً)` vs `Auto (عشوائي)` and ticket revenue | Inline error banner with retry button | Zero-orders state for selected period showing `$0.00` with clean active period summary |
| **Manual Payout Request & 1-Click Balance Zeroing (`PayoutRequestModal.tsx`, `admin/payouts`, `admin/affiliates`)** | Promoter form for Manual Transfer / Western Union (Name + WhatsApp/Phone); Admin 1-click "Zero Balance" button | Submit button locked with `Loader2` spinner (`جاري تصفير الرصيد...`) | Toast confirmation + promoter available balance immediately updates to `$0.00` | Inline validation message or error toast | Zero pending payouts or `$0.00` balance state disables the Zero Balance button cleanly |
| **Dedicated Mobile Profile (`/[locale]/profile/page.tsx`)** | Displays user avatar, name, `#KNZ` learner code, quick stats, navigation links, theme/locale switchers, and logout | Skeleton profile header while `useAuth` resolves | Instant navigation to `/dashboard`, `/affiliate`, or `/draws`; clean logout redirect | Session expired banner with direct button to `/[locale]/auth/login` | Guest view on `/[locale]/profile` shows clean Sign In / Register card with 3 Free Tickets offer + theme/locale controls |

---

## 4. Delayed-Purchase Referral Attribution & Manual Balance Zeroing Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Visitor as Referred Visitor
    actor Promoter as Celebrity / Promoter (40%)
    actor Admin as Platform Admin (60%)
    participant Browser as Frontend (SiteFrame + Cookie/localStorage)
    participant API as Laravel Backend API
    participant DB as MySQL (knzin_db)

    Visitor->>Browser: Visits knzin.com/ar?ref=LRN-CELEB1 (Does NOT buy yet)
    Browser->>Browser: Layer 1: Save knzin_ref in 90-day Cookie + localStorage
    Note over Visitor,Browser: Days or Weeks Pass — Visitor Opens Site Directly Without ?ref=
    Visitor->>API: Registers / Logs In & Places Order ($10 Full Course -> 12 Tickets)
    API->>DB: Layer 2 & 3: Resolve knzin_ref / users.referred_by_user_id -> Create ReferralAttribution
    API->>DB: Order Paid -> Mint 12 Tickets + Credit $4.00 (40%) to Promoter & $6.00 (60%) Net to Platform
    Admin->>API: GET /api/v1/admin/settings?period=15d (or 30d / this_month / YYYY-MM)
    API-->>Admin: Period Totals + Live Daily Breakdown (Gross, 40% Distributed Commissions, 60% Net Profit)
    Promoter->>API: POST /api/v1/affiliate/payouts (Name + WhatsApp for Western Union)
    Admin->>API: POST /api/v1/admin/payouts/{no}/settle OR /admin/affiliates/{id}/zero-balance
    API->>DB: Zero available balance + Mark payout completed + Write Audit Log
```

---

## 5. Edge & Resilience Protocols
- **Pre-Draw 10-Minute Threshold Synchronization**: Uses authoritative `server_time_utc` from `/api/v1/draws/active` so client clock skew cannot falsely hide or prematurely trigger the 10-minute pre-draw pulse.
- **3-Layer Referral Persistence**: Even if a visitor clears browser cookies or returns weeks later without the referral query parameter, `localStorage` backup (`knzin_ref_backup`) and account-level `users.referred_by_user_id` ensure the promoter never loses their `40%` commission.
- **Idempotent Manual Balance Zeroing**: `POST /api/v1/admin/affiliates/{userId}/zero-balance` locks the user row (`lockForUpdate()`) inside `DB::transaction` so double-clicking can never drive a promoter's balance negative.

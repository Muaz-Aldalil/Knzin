# Specification & Implementation Quality Checklist: `018-draw-tracks-and-marketing-ui`

**Created**: 2026-10-15  
**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/spec.md) | [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/plan.md) | [tasks.md](file:///d:/Work%20Projects/Knzin%20Project/specs/018-draw-tracks-and-marketing-ui/tasks.md)

## 1. Course Tickets, Hero Hook & 10-Min Pre-Draw Alert (`CHK-01` – `CHK-04`)
- [x] **CHK-01 (KNZiN Hook & Database Overwrite)**: Are all legacy test strings (`"اربح سيارة أحلامك"`, `"في العراق"`, `"15 تذكرة"`, `"25% عمولة"`, `"50$"`) replaced with the official KNZiN Hook and 100% USD (`$`) copy?
- [x] **CHK-02 (`12` Tickets Full 6-Part Course vs `1` Ticket per Part)**: Does buying 1 part (`$2.00`) grant `1` ticket while buying all 6 parts at once (`$10.00`) grants `12` tickets (`bundle_promotional_tickets = 12`), and are both editable by Admin in `/[locale]/admin/courses`?
- [x] **CHK-03 (10-Minute Pre-Draw Interactive Alert)**: Does the Hero stage activate a visual pulse and display the **`[ مشاهدة السحوبات المباشرة ]`** (`Watch Live Draws`) button when any active draw is within `<= 10` minutes (`600s`) of execution?
- [x] **CHK-04 (Icon-Free, Borderless, Background-Free Badges)**: Are all badges and section kickers free of leading icons (`<Sparkles />`, `<ShieldCheck />`), borders, and backgrounds (`NO-TEXT-BADGES`), and are the 3 remaining `currencyIqd` references in `HeaderHUD.tsx` removed?

## 2. 3-Track Programmatic Draw Arena & Unlimited Ticket Selection (`CHK-05` – `CHK-08`)
- [x] **CHK-05 (3-Track Geometry & Colors)**: Does `DrawsArena.tsx` render the **Blue Straight Daily Track (`$6,000` / `500+`)**, **Green U-Shaped Weekly Track (`$30,000` / `4,000+`)**, and **Gold U-Shaped Monthly Track (`$100,000` / `120,000`)** with moving pointer arrows (`▼`) and the `آلية الاختيار البرمجي` transparency box?
- [x] **CHK-06 (Inline Last 10 Winners on `/[locale]/draws`)**: Does `/[locale]/draws` display the **Last 10 Winners (`آخر 10 فائزين`)** directly below the 3-Track Arena?
- [x] **CHK-07 (`5,000` Admin Reserve Tickets & Unlimited Re-Selection)**: Is `uq_draw_winners_serial` dropped so any ticket (`#KNZ-ADM-0001`..`#KNZ-ADM-5000` or any learner ticket) can be selected at any time across unlimited draws without ever being locked?
- [x] **CHK-08 (Zero Public Leakage of Internal Selection Mode)**: Are `selection_mode` (`targeted` vs `random_real`) and `admin_reserve` flags restricted strictly to `/api/v1/admin/*` endpoints?

## 3. Time-Filtered Financial & Commission Analytics, 3-Layer Referral Cookie & 1-Click Balance Zeroing (`CHK-09` – `CHK-12`)
- [x] **CHK-09 (Time Filtration by `7d / 15d / 30d / Month` + Live Daily Breakdown)**: Does `/[locale]/admin` allow filtering by `7d`, `15d`, `30d`, `this_month`, `last_month`, `YYYY-MM`, and `all`, showing **Gross Revenue**, **Total Distributed Commissions (`40%` expenses + Paid vs Available)**, **Real Net Platform Profit (`60%` referred + `100%` direct)**, and a **Live Daily Breakdown Table (`التغير اليومي يوماً بيوم`)**?
- [x] **CHK-10 (Triggered vs. Auto Random Winners Separation)**: Does `/[locale]/admin` clearly separate **Admin-Triggered Winners (`targeted`)** from **Auto Random Winners (`random_real`)** and display the **Last 10 Winners Ticket Revenue Audit Table**?
- [x] **CHK-11 (3-Layer Persistent Referral Cookie for Delayed Purchases)**: Does the system capture `?ref=CODE` on any page entry into a 90-day cookie + `localStorage`, bind `users.referred_by_user_id` on signup/login, and resolve all 3 layers in `OrderService::createOrder()` so a visitor who buys days or weeks later still credits the promoter's `40%` commission?
- [x] **CHK-12 (Manual Western Union Payouts, 1-Click Balance Zeroing, `شركاء الـ 40%` & `/[locale]/profile`)**: Can promoters submit a simple Western Union / Manual Contact request, can the Admin zero a promoter's balance in 1 click on both `/admin/payouts` and `/admin/affiliates` without a mandatory receipt upload, is the partner link unified as **`شركاء الـ 40%`**, and does Mobile Tab 5 navigate to `/[locale]/profile`?

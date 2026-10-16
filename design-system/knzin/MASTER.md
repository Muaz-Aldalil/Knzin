# KNZiN Master Design System & Architecture Lock (`MASTER.md`)

> **Status**: ACTIVE LOCK (`018-draw-tracks-and-marketing-ui`)
> **Scope**: All Public & Protected Screens (`Screen 1: Storefront & 10-Min Pre-Draw Alert /[locale]`, `Screen 2: 3-Track Programmatic Draw Arena + Last 10 Winners /[locale]/draws`, `Screen 3: 40% Partners Hub /[locale]/affiliate`, `Screen 4: Dedicated User Profile /[locale]/profile`, `Screen 5: Admin Financial & Commission Command Center + 1-Click Balance Zeroing /[locale]/admin`)
> **Enforced Skills**: `/impeccable`, `/design-taste-frontend`, `/muaz-skill`, `/rtl-logical-guard`, `/stitch-design-taste`

---

## 1. Non-Negotiable Visual & Product Laws (Hard Rules)

### Law 1 — Icon-Free, Borderless, Background-Free Badges & Kickers (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)
- **Rule**: Badges, section kickers, counters, ticket inclusions, tier labels, and metadata must **NEVER** have a leading icon before them (`<Sparkles />`, `<ShieldCheck />`, `<Flame />`, `<Ticket />`), must **NEVER** have a border (`border-0`), and must **NEVER** have a background (`bg-transparent p-0`).
- **How to Render Instead**: Use pure, borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0`) relying strictly on font weight (`font-semibold` / `font-bold`), typographic scale, and foreground color contrast.
- **Concrete Examples**:
  - **Hero & Section Kickers (`سحوبات نقدية مرافقة للتعلم التطبيقي`, `جلسة إدارية مشفرة ومراقبة`)**: Pure text (`text-xs font-bold tracking-wide text-primary bg-transparent border-0 p-0`) — **no leading icon, no pill border, no background**.
  - **Ticket Inclusion (`12 تذكرة سحب مرفقة` / `1 تذكرة سحب مرفقة`)**: Pure `tabular-nums` text (`text-xs font-semibold text-accent tabular-nums bg-transparent border-0 p-0`).
  - **90-Day Smart Cookie Notice (`كوكيز ذكي محفوظ لمدة 90 يوماً + ربط دائم بالحساب`)**: Pure inline muted/secondary text — **no badge wrapper, no icon**.

### Law 2 — Zero Same-Color Background + Text/Icon Tinting (`NO-MONOCHROME-TINT-SOUP`)
- **Rule**: Icons and text must **NEVER** sit inside a background of the same color family (e.g., blue text on light-blue background, emerald text on light-emerald background, gold text on light-gold background).
- **Strictly Banned Tailwind Combinations**:
  - ❌ `bg-primary/10 text-primary`, `bg-primary/12 text-primary`, `bg-blue-500/10 text-blue-400`
  - ❌ `bg-emerald-500/10 text-emerald-400`, `bg-emerald-500/15 text-emerald-500`
  - ❌ `bg-amber-500/10 text-amber-400`, `bg-accent/10 text-accent`
  - ❌ `bg-rose-500/10 text-rose-400`, `bg-red-500/10 text-red-500`
- **Approved Replacements**:
  - Place foreground text directly on neutral dark/light card surfaces (`bg-transparent` on `bg-surface` or `bg-surface-secondary`).
  - Primary Action Buttons use solid high-contrast fills (`bg-primary hover:bg-primary-hover text-white font-bold`, `bg-emerald-600 hover:bg-emerald-700 text-white font-bold`, `bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold`).

### Law 3 — Course Ticket Audit (`12` Tickets for Full 6-Part Course vs `1` Ticket per Part)
- Every course consists of **`6` parts**:
  - Buying **`1` part at a time (`$2.00`)** grants **`1` Included Draw Ticket (`1 تذكرة سحب`)**.
  - Buying the **Full Course Bundle (`6` parts at once, `$10.00` instead of `<del>$12.00</del>`)** grants **`12` Included Draw Tickets (`12 تذكرة سحب` instead of `<del>6 تذاكر</del>`)**.
- Both ticket allocations remain editable by the Admin in `/[locale]/admin/courses`.

### Law 4 — Universal USD-Only (`$`), Official KNZiN Hook & Zero Country Names
- **Official KNZiN Hook**:
  - Primary: `«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»`
  - Supporting: `«نحن نؤمن بأن الشباب يحتاجون إلى المهارة ورأس المال معاً. لذلك في كنزين، نمنحك التدريب التطبيقي وندعمك بفرصة ربح تمويل مالي حقيقي لتبدأ رحلتك الخاصة»`
- **100% USD (`$`)**: Zero `IQD` or `د.ع` anywhere (including removing the 3 remaining `currencyIqd` occurrences in `HeaderHUD.tsx`).
- **Zero Country Names**: Zero country names (`العراق`, `السعودية`, `مصر`, `Iraq`, etc.) anywhere in UI copy, seeders, or database defaults (`draw_winners.winner_governorate` nullable with default `''`).

### Law 5 — Unified `شركاء الـ 40%` Navigation & Dedicated `/[locale]/profile` Page
- Replace the duplicate `شارك واربح 40%` (`/affiliate#referral`) and `الشركاء` (`/affiliate`) links in `HeaderHUD.tsx` and `user-menu.ts` with a single unified link: **`شركاء الـ 40%`** (`40% Partners`) routing to `/[locale]/affiliate`.
- Route Mobile Tab 5 (`حسابي` / `Profile`) directly to the dedicated [`/[locale]/profile`](file:///d:/Work%20Projects/Knzin%20Project/frontend/src/app/%5Blocale%5D/profile/page.tsx) page instead of opening a side drawer.

---

## 2. Color & Surface Token Architecture (`60-30-10` Rule + 3-Track Accents)

All tokens map directly to `frontend/src/app/globals.css`:

| Role | Share | CSS Variable / Tailwind Token | Dark Mode Value (Default) | Light Mode Value | Usage |
| :--- | :---: | :--- | :---: | :---: | :--- |
| **60% App & Card Canvas** | `60%` | `bg-app-bg` (`--bg-app`)<br>`bg-surface` (`--surface-primary`) | `#000000` (Canvas)<br>`#0a0d14` (Card Surface) | `#f8fafc`<br>`#ffffff` | Page background, primary course, draw, profile, and admin cards |
| **30% Structural Neutral & Typography** | `30%` | `bg-surface-secondary` (`--surface-secondary`)<br>`bg-surface-elevated` (`--surface-elevated`)<br>`border-border-subtle` (`--border-subtle`)<br>`text-content-primary` / `text-content-secondary` | `#121622`<br>`#161c28`<br>`#18202d`<br>`#f8fafc` / `#94a3b8` | `#f1f5f9`<br>`#ffffff`<br>`#e2e8f0`<br>`#0b1e3a` / `#475569` | Secondary surfaces, dividers, inputs, table rows, primary & secondary text |
| **10% Track & Financial Accents** | `10%` | **Daily Blue Track**: `#2563EB` (`text-blue-400` / `border-blue-500`)<br>**Weekly Green U-Track**: `#10B981` (`text-emerald-400` / `border-emerald-500`)<br>**Monthly Gold U-Track**: `#F59E0B` (`text-amber-400` / `border-amber-500`) | `#3B82F6`<br>`#10B981`<br>`#F59E0B` | `#2563EB`<br>`#059669`<br>`#D97706` | 3-Track Draw Ribbons (`🔵` Daily `$6k`, `🟢` Weekly `$30k`, `🟡` Monthly `$100k`), moving pointer arrows (`▼`), `60%`/`40%` financial metrics |

---

## 3. Typography & Numeric Discipline

- **Primary Font Stack**: `var(--font-tajawal)` (`Tajawal`, weights `400`, `500`, `700`, `800`, `900`) for Arabic and English UI consistency, paired with `font-mono` + `tabular-nums` for all USD figures (`$100,000`, `$30,000`, `$6,000`, `$10.00`, `$2.00`, `$4.00`, `$0.80`), countdowns, daily revenue rows, and `#KNZ-...` serials.
- **Bidi Isolation**: Wrap every `$` price, countdown timer, date (`YYYY-MM-DD`), and `#KNZ-...` serial in `<bdi dir="ltr" className="tabular-nums font-mono">...</bdi>` so RTL Arabic flow never scrambles symbols.

---

## 4. Screen-by-Screen Blueprint Lock (`018-draw-tracks-and-marketing-ui`)

### Screen 1 (`/[locale]`) — Marketing Hero, 10-Min Pre-Draw Alert & `12`-Ticket Course Catalog
1. **Official KNZiN Hook in Hero Stage (`CatalogClientView.tsx`, `TheHookSection.tsx`)**:
   - Displays `«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»` + supporting subtitle + `صالة الشرف` (`Hall of Fame`) + the **3 Cash Draw Countdown Cards** (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`).
2. **10-Minute Pre-Draw Interactive Alert (`HeroGrandPrizeCountdown.tsx`, `CatalogClientView.tsx`)**:
   - When any active draw has `0 < remainingSeconds <= 600` (`<= 10` minutes before draw execution, or when preview mode is toggled), activates an interactive golden border pulse (`ring-2 ring-amber-400/80 shadow-[0_0_28px_rgba(245,158,11,0.28)]`) and displays the solid **`[ مشاهدة السحوبات المباشرة ]`** (`Watch Live Draws`) button routing to `/[locale]/draws`.
3. **Course Catalog (`12` Tickets Full 6-Part Bundle vs `1` Ticket per Part)**:
   - Single part CTA: `شراء جزء بـ $2 + 1 تذكرة سحب`.
   - Full 6-part course bundle CTA: `الكورس كامل (6 أجزاء) بـ $10 (بدل $12) + 12 تذكرة سحب (بدل 6)`.

### Screen 2 (`/[locale]/draws` & `/[locale]/raffle`) — 3-Track Programmatic Draw Arena + Last 10 Winners
1. **3-Track Programmatic Draw Visualizer (`DrawsArena.tsx`)** matching client diagram `media_1792085202749_ff9099e2.png`:
   - **🔵 Daily Draw Track (`السحب اليومي — $6,000`)**: Straight horizontal blue ticket ribbon (`500+ تذكرة في المسار`) with a moving blue pointer arrow (`▼`) above the ribbon.
   - **🟢 Weekly Draw Track (`السحب الأسبوعي — $30,000`)**: Curved U-shaped green ticket ribbon (`4,000+ تذكرة في المسار` — top row + curved connector + bottom row) with a moving green pointer arrow (`▼`).
   - **🟡 Monthly Grand Draw Track (`السحب الشهري الكبير — $100,000`)**: Extended U-shaped golden ticket ribbon (`120,000 تذكرة في المسار` — multi-row U-track) with a moving golden pointer arrow (`▼`).
2. **Learner Ticket Injection & Pointer Lock**:
   - Injects the authenticated learner's real `#KNZ-...` ticket serial visibly into the track slots.
   - Smoothly animates (`cubic-bezier(0.16, 1, 0.3, 1)`) and locks the pointer arrow (`▼`) onto `winning_ticket_serial` (whether at the start, middle, or end of the ribbon).
3. **Programmatic Selection Transparency Box (`آلية الاختيار البرمجي`)**:
   - Displays the bilingual reassurance notice explaining how the platform's programmatic pointer sweeps active tickets transparently.
4. **Inline "Last 10 Winners (`آخر 10 فائزين`)" Section**:
   - Rendered directly below the 3-Track Arena on `/[locale]/draws`, showing the latest 10 winners (`winning_ticket_serial`, `winner_display_name`, `$` prize won, draw cadence, and date).

### Screen 3 (`/[locale]/affiliate`) — `شركاء الـ 40%` & 3-Layer Persistent Referral Cookie
1. **3-Layer Persistent Referral Cookie (`SiteFrame.tsx`, `referral-cookie.ts`, `OrderService.php`)**:
   - Auto-captures `?ref=CODE` on any page entry into a **90-day cookie (`knzin_ref`) + `localStorage` (`knzin_ref_backup`)**, binds `users.referred_by_user_id` on signup/login, and guarantees the `40%` promoter commission (`$4.00` on `$10` bundle / `$0.80` on `$2` part) even when the visitor buys days or weeks later.
2. **Manual Transfer / Western Union Payout Request (`PayoutRequestModal.tsx`)**:
   - Simple request form where the promoter enters their Full Legal Name, WhatsApp/Phone Number, and Transfer Note (`ويسترن يونيون / تواصل يدوي من الإدارة`).

### Screen 4 (`/[locale]/profile`) — Dedicated Mobile & Desktop Profile Page
1. Linked directly from Mobile Bottom Bar Tab 5 (`حسابي` / `Profile`).
2. Displays user identity, `#KNZ-...` learner code, active ticket count, quick navigation cards (`دوراتي`, `تذاكري والسحوبات`, `شركاء الـ 40%`), Language (`العربية / English`) & Theme (`فاتح / داكن`) switches, and Sign Out button.

### Screen 5 (`/[locale]/admin`) — Time-Filtered Financial & Commission Command Center + 1-Click Balance Zeroing
1. **Period Filter Bar (`شريط الفلترة الزمنية`)** at the top of `/[locale]/admin/page.tsx`:
   - Presets: `آخر 7 أيام (أسبوعي)` (`7d`), `آخر 15 يوم` (`15d`), `آخر 30 يوم` (`30d`), `هذا الشهر` (`this_month`), `الشهر السابق` (`last_month`), `اختيار شهر محدد (YYYY-MM)` (`month`), `كل الأوقات` (`all`).
2. **4 Primary Financial & Winner KPI Cards (Recalculated for Selected Period)**:
   - **Card 1 — Gross Course & Ticket Revenue (`إجمالي مبيعات الكورسات والتذاكر`)**: Total USD sales broken down by `12`-ticket bundles (`$10`) vs `1`-ticket parts (`$2`) + paid tickets issued.
   - **Card 2 — Total Distributed Promoter Commissions (`مجموع النسب الموزعة للمروجين 40% — النفقات`)**: Total `$` distributed to promoters in the selected period, count of benefited promoters, **Paid & Zeroed (`مدفوع ومصفر`)** vs **Available (`متاح للسحب`)**.
   - **Card 3 — Real Net Platform Profit (`مجموع أرباحنا الصافية الحقيقية`)**: `100%` of direct sales + `60%` of promoter-referred sales.
   - **Card 4 — Triggered vs. Auto Random Winners (`فائزون محددون إدارياً مقابل فائزون بالسحب العشوائي`)**: Count and prize valuation separated by `selection_mode = 'targeted'` vs `'random_real'`.
3. **Live Daily Breakdown Table (`التغير اليومي للأرباح والنسب الموزعة يوماً بيوم`)**:
   - Responsive table inside `/[locale]/admin` showing each day within the selected week/15-day/30-day/month filter (`التاريخ | عدد الطلبات | إجمالي المبيعات | النسب الموزعة 40% | صافي ربحنا اليومي`) so daily changes are immediately visible alongside the period total.
4. **Last 10 Winners Ticket Revenue Audit Table (`جدول تدقيق آخر 10 فائزين وعائد تذاكرهم`)**:
   - Shows the last 10 winners, their ticket serial, whether they were `محدد إدارياً (Targeted)` or `عشوائي تلقائي (Auto Random)`, ticket source (`تذكرة إدارة احتياطية` vs `تذكرة مشترك مدفوعة`), and the exact USD course revenue (`$0`, `$2`, or `$10`) that ticket brought in.
5. **Admin Winner Trigger (`WinnerMetadataForm.tsx`) & 1-Click Balance Zeroing (`PayoutSettleDialog.tsx`, `admin/affiliates/page.tsx`)**:
   - Admin can trigger any ticket (`Targeted` or `1-Click Pick from 5,000 Admin Reserve` or `Auto Random`) with **unlimited re-selection** across draws.
   - Admin can click **"Confirm Manual Transfer & Zero Balance (`تأكيد التحويل اليدوي وتصفير الرصيد`)"** on both `/[locale]/admin/payouts` and `/[locale]/admin/affiliates` with 1 click (receipt upload optional).

# Design System & Style Guide: KNZiN Unified Visual, Responsive & CMS Architecture (`DESIGN.md`)

> **Active Feature Lock**: `018-draw-tracks-and-marketing-ui` + `019-email-notifications` + `020-installable-pwa`  
> **Companion Locks**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [018/04-DESIGN_BRIEF.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/018-draw-tracks-and-marketing-ui/04-DESIGN_BRIEF.md) | [019/04-DESIGN_BRIEF.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/019-email-notifications/04-DESIGN_BRIEF.md) | [020/04-DESIGN_BRIEF.md](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/020-installable-pwa/04-DESIGN_BRIEF.md)
> **Enforced Skill Governance Hierarchy**:
> - **Primary UI Craft & Anti-Slop Direction**: `/impeccable` (paired with `/taste-design`; KNZiN's ratified `#000000` AMOLED Obsidian Canvas and `'Tajawal'` `--font-tajawal` override generic `/taste-design` defaults per `/impeccable` *"The brief wins"*)
> - **Responsiveness, Mobile Ergonomics & Touch Physics**: `/muaz-skill` (mobile-first `< 768px` layout adaptation, `44x44px` `min-h-11` touch targets, `viewport-fit=cover` safe-area insets, responsive tables with 2–4 word cell truncation + tooltips)
> - **Full-Stack CMS, Admin Workspace, Data Table & Form Armor**: `/feature-febe` + `/rtl-logical-guard` (Sticky Public Navbar `top-0`, Sticky Admin Sidebar `h-dvh`, 5-State UI Matrix `Idle / Loading / Success / Error / Empty`, single primary CTA per view, Toast/Modal confirmations with zero `window.alert()`, 100% CSS Logical Properties)

---

## 1. Visual Theme & Atmosphere
- **Archetype**: High-Trust Financial Micro-Learning & Programmatic Live Draw Exchange (`Polymarket / Kalshi` Precision Dark Aesthetic).
- **Density**: `7 / 10` (Information-rich financial and draw-track clarity; zero clutter, zero decorative filler).
- **Variance**: `5 / 10` (Structured, scannable, conversion-engineered grids with strong typographic hierarchy).
- **Motion**: `6 / 10` (Continuous GPU-accelerated live ticker marquee, `tabular-nums` second-by-second countdowns, 10-minute pre-draw pulse, and `60fps` programmatic pointer sweep across the Blue Straight, Green U-Shaped, and Gold U-Shaped draw tracks).
- **Bilingual Directionality**: Native Arabic-first (`RTL`) and English (`LTR`) parity enforced strictly via CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`).

---

## 2. Color Calibration & Surface Rules

| Descriptive Name | Hex Code (Dark / Light) | CSS Token | Functional Role |
| :--- | :--- | :--- | :--- |
| **Obsidian Canvas** | `#000000` / `#f8fafc` | `--bg-app` (`bg-app-bg`) | Root viewport background |
| **Carbon Slate Card** | `#0a0d14` / `#ffffff` | `--surface-primary` (`bg-surface`) | Primary container surface for Course, Draw Track, Profile, and Admin Analytics cards |
| **Graphite Secondary Surface** | `#121622` / `#f1f5f9` | `--surface-secondary` (`bg-surface-secondary`) | Secondary action buttons, countdown wells, track slot backgrounds, table headers |
| **Elevated Slate** | `#161c28` / `#ffffff` | `--surface-elevated` (`bg-surface-elevated`) | Modals (`HowItWorksModal`, `PayoutRequestModal`, `PayoutSettleDialog`), active hover states |
| **Hairline Slate Border** | `#18202d` / `#e2e8f0` | `--border-subtle` (`border-border-subtle`) | `1px` structural card & table borders |
| **Pure Alabaster Text** | `#f8fafc` / `#0b1e3a` | `--text-primary` (`text-content-primary`) | Headlines, course titles, prices, timer digits |
| **Muted Steel Text** | `#94a3b8` / `#475569` | `--text-secondary` (`text-content-secondary`) | Short course descriptions, subtitles, helper labels |
| **Daily Track Blue (`🔵`)** | `#3b82f6` / `#2563eb` | `text-blue-400` / `border-blue-500` | Daily `$6,000` Straight Track (`500+` tickets) & solid primary CTA buttons |
| **Weekly Track Green (`🟢`)** | `#10b981` / `#059669` | `text-emerald-400` / `border-emerald-500` | Weekly `$30,000` U-Shaped Track (`4,000+` tickets), `40%` partner commissions & net profit figures |
| **Monthly Track Gold (`🟡`)** | `#fbbf24` / `#d97706` | `text-amber-400` / `border-amber-500` | Monthly `$100,000` Extended U-Shaped Track (`120,000` tickets), 10-min pre-draw pulse & `#KNZ-...` serials |

### Mandatory Badge & Contrast Constraints
1. **Icon-Free, Borderless, Background-Free Badges (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)**:
   - **NEVER** place a leading icon (`<Sparkles />`, `<ShieldCheck />`, `<Flame />`, `<Ticket />`) inside a badge or section kicker.
   - **NEVER** wrap badges, kickers, counters, or tier labels in pill/box borders or backgrounds (`px-2 py-0.5 rounded-* bg-* border-*` are strictly **BANNED**).
   - Render badges and kickers as pure inline typography (`inline-flex items-center bg-transparent border-0 p-0 font-bold`).
2. **No Same-Color Background + Text/Icon Tinting (`NO-MONOCHROME-TINT-SOUP`)**:
   - **NEVER** place colored text or icons on a background tinted with the same hue (`bg-primary/12 text-primary`, `bg-emerald-500/10 text-emerald-400`, `bg-amber-500/10 text-amber-400` are strictly **BANNED**).
   - Colored text sits directly on the neutral card canvas (`bg-transparent` on `bg-surface` or `bg-surface-secondary`).
   - Action buttons use solid high-contrast fills (`bg-primary text-white`, `bg-emerald-600 text-white`, `bg-amber-500 text-slate-950`) or neutral dark fills (`bg-surface-secondary text-content-primary border border-border-subtle`).

---

## 3. Typographic Architecture
- **Font Family**: `'Tajawal'` (`--font-tajawal`) across Arabic and English, paired with `font-mono` (`tabular-nums`) for all USD prices (`$2.00`, `$10.00`, `$6,000`, `$30,000`, `$100,000`), strikethrough comparisons (`~$12~`), countdown clocks (`DD:HH:MM:SS`), daily revenue rows, and `#KNZ-...` serial numbers.
- **Scale Hierarchy**:
  - **Hero Hook Headline**: `clamp(1.25rem, 2.2vw, 1.875rem)`, `font-extrabold leading-snug text-content-primary`
  - **Hero Hook Subtitle**: `clamp(0.875rem, 1.4vw, 1.05rem)`, `font-medium leading-relaxed text-content-secondary`
  - **Draw Prize Valuation (`$100,000` / `$30,000` / `$6,000`)**: `clamp(1.5rem, 2.5vw, 2.25rem)`, `font-black font-mono tabular-nums`
  - **Section Headers**: `clamp(1.125rem, 1.8vw, 1.375rem)`, `font-extrabold tracking-tight`
  - **Card Titles**: `0.9375rem` (`15px`) to `1rem` (`16px`), `font-bold leading-snug line-clamp-2`
  - **Track Ticket Slot Serial (`#KNZ-...`)**: `0.75rem` (`12px`), `font-mono font-bold tabular-nums`

---

## 4. Component Design Guide (`018` + `019` + `020`)

### 4.1 Marketing Hero & 10-Minute Pre-Draw Interactive Alert (`CatalogClientView.tsx`, `HeroGrandPrizeCountdown.tsx`)
- **Hero Stage**: Displays the official KNZiN Hook (`«كنزين : حيث تلتقي خبرة المستشارين الاقتصاديين بفرصة الفوز لتمويل مشروعك الشخصي»` + supporting subtitle), `صالة الشرف` (`Hall of Fame`), and the 3 Cash Countdown Cards (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily).
- **10-Minute Pre-Draw Alert State (`<= 600s` before draw execution)**:
  - Card border transitions to `ring-2 ring-amber-400/80 shadow-[0_0_28px_rgba(245,158,11,0.28)]`.
  - Displays a prominent solid CTA button: **`[ مشاهدة السحوبات المباشرة ]`** (`bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl`) routing directly to `/[locale]/draws`.
- **Course Card (`12` Tickets Full 6-Part Bundle vs `1` Ticket per Part)**:
  - Secondary CTA: `شراء جزء ($2 + 1 تذكرة سحب)` (`bg-surface-secondary text-content-primary border border-border-subtle`).
  - Primary CTA: `الكورس كامل 6 أجزاء ($10 بدل $12 + 12 تذكرة سحب)` (`bg-primary text-white font-bold`).

### 4.2 3-Track Programmatic Draw Arena + Inline "Last 10 Winners" (`DrawsArena.tsx`)
1. **Track 1 — 🔵 Daily Draw (`$6,000` — Blue Straight Track)**:
   - Single horizontal ribbon (`flex items-center gap-2 overflow-hidden rounded-xl border-2 border-blue-500/70 bg-surface-secondary p-3`), displaying `500+ تذكرة في المسار` and a moving blue pointer arrow (`▼`) above the active slot.
2. **Track 2 — 🟢 Weekly Draw (`$30,000` — Green U-Shaped Track)**:
   - Two-row U-shaped ribbon connected on the end (`rounded-2xl border-2 border-emerald-500/70 bg-surface-secondary p-4`), displaying `4,000+ تذكرة في المسار` and a moving green pointer arrow (`▼`).
3. **Track 3 — 🟡 Monthly Grand Draw (`$100,000` — Gold Extended U-Shaped Track)**:
   - Multi-row extended U-shaped golden ribbon (`rounded-2xl border-2 border-amber-500/80 bg-surface-secondary p-5 shadow-[0_0_24px_rgba(245,158,11,0.12)]`), displaying `120,000 تذكرة في المسار` and a moving golden pointer arrow (`▼`).
4. **Learner Ticket Highlight & Winning Slot Lock**:
   - The authenticated user's own `#KNZ-...` ticket serial is highlighted with `border-amber-400 text-amber-300 font-bold` inside the track.
   - When the pointer stops on `winning_ticket_serial`, the winning slot scales up (`scale-105 border-2`) and announces the winner.
5. **Programmatic Selection Transparency Box (`آلية الاختيار البرمجي`)**:
   - Clean neutral card (`bg-surface border border-border-subtle rounded-xl p-4`) explaining the automated pointer selection mechanism.
6. **Inline "Last 10 Winners (`آخر 10 فائزين`)" Section**:
   - 2-column / 3-column responsive grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3`) directly below the 3 tracks showing the last 10 winners (`#KNZ-...` serial, winner name, `$` prize won, draw tier, date).

### 4.3 Unified `شركاء الـ 40%` Link & Dedicated Mobile `/[locale]/profile` Page
- **Header & User Menu (`HeaderHUD.tsx`, `user-menu.ts`)**: Single unified partner link labeled **`شركاء الـ 40%`** (`40% Partners`) routing to `/[locale]/affiliate`.
- **Dedicated Profile Page (`frontend/src/app/[locale]/profile/page.tsx`)**:
  - Linked directly from Mobile Bottom Bar Tab 5 (`حسابي` / `Profile`).
  - Clean card stack (`max-w-2xl mx-auto space-y-4`): Identity Header (Avatar, Display Name, Email, `#KNZ` Learner Code), Active Tickets & Courses Summary, Quick Links (`دوراتي`, `تذاكري والسحوبات`, `شركاء الـ 40%`), Language (`العربية / English`) & Theme (`فاتح / داكن`) switches, Standalone PWA Install Card (`InstallPwaModal.tsx` trigger when not installed), and Sign Out button.

### 4.4 Admin Time-Filtered Financial Command Center & 1-Click Balance Zeroing (`admin/page.tsx`, `admin/payouts`, `admin/affiliates`)
- **Period Filter Bar (`شريط الفلترة الزمنية`)**:
  - Horizontal pill-button bar (`bg-surface border border-border-subtle rounded-xl p-1.5 flex flex-wrap items-center gap-1.5`) with presets: `آخر 7 أيام (أسبوعي)`, `آخر 15 يوم`, `آخر 30 يوم`, `هذا الشهر`, `الشهر السابق`, month selector dropdown (`YYYY-MM`), and `الكل`, using `bg-primary text-white` for the active filter.
- **4 Summary KPI Cards (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4`)**:
  1. **إجمالي مبيعات الكورسات والتذاكر (`Gross Sales`)**: USD total + breakdown of `12`-ticket bundles (`$10`) vs `1`-ticket parts (`$2`).
  2. **مجموع النسب الموزعة للمروجين 40% (`Promoter Commissions / Expenses`)**: USD distributed + benefited promoters count + `مدفوع ومصفر` vs `متاح للسحب`.
  3. **مجموع أرباحنا الصافية الحقيقية (`Real Net Platform Profit`)**: USD net profit (`100%` direct + `60%` referred) in `font-mono text-emerald-400`.
  4. **فائزون محددون إدارياً مقابل عشوائي تلقائي (`Triggered vs. Auto Random Winners`)**: Count & USD valuation separated by `targeted` vs `random_real`.
- **Live Daily Breakdown Table (`التغير اليومي للأرباح والنسب الموزعة يوماً بيوم`)**:
  - Responsive table (`overflow-x-auto bg-surface border border-border-subtle rounded-2xl`) displaying day-by-day rows (`التاريخ | عدد الطلبات | إجمالي المبيعات | النسب الموزعة 40% | صافي ربحنا اليومي`) inside the selected period.
- **Last 10 Winners Ticket Revenue Audit Table (`جدول تدقيق آخر 10 فائزين وعائد تذاكرهم`)**:
  - Responsive table showing each of the last 10 winners, their `#KNZ-...` serial, selection mode (`محدد إدارياً` vs `عشوائي تلقائي`), ticket source (`تذكرة إدارة احتياطية` vs `تذكرة مشترك مدفوعة`), and USD course revenue (`$0.00`, `$2.00`, or `$10.00`).
- **1-Click Manual Balance Zeroing Button (`تأكيد التحويل اليدوي وتصفير الرصيد`)**:
  - Solid action button (`bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs`) on both `/[locale]/admin/payouts` and `/[locale]/admin/affiliates`.

### 4.5 Admin Broadcasts, Subscriber CSV Directory & Hybrid Executive HTML Emails (`019-email-notifications`)
- **Admin Broadcasts Workspace (`/[locale]/admin/broadcasts/page.tsx`)**:
  - Governed by `/impeccable`, `/muaz-skill`, and `/feature-febe` using KNZiN's `#000000` / `#0a0d14` / `#121622` surfaces and `'Tajawal'` (`--font-tajawal`).
  - **2-Tab Workspace (`@/components/ui/tabs`)**:
    - `compose`: Campaign composer (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), bilingual subject/body inputs, channel checkboxes (`in_app`, `email`), solid primary Send CTA (`bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold min-h-11`), and broadcast history log.
    - `subscribers`: 5-Segment KPI selector row (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`), logical search input (`start-3.5`, `ps-10 pe-4`), responsive Subscriber Data Table (`overflow-x-auto`, `max-w-[180px] truncate` + `title` tooltip, 6px semantic status dot for `active`/`suspended`, `tabular-nums` USD total spent), and 1-click UTF-8 BOM CSV export (`bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-h-11`).
- **Hybrid Executive HTML Email Templates (`019-email-notifications`)**:
  - **Outer Frame**: `#F8FAFC` background with `#FFFFFF` content card (`border: 1px solid #E2E8F0; border-radius: 16px`).
  - **Brand Header Banner**: Obsidian Dark `#0a0d14` header with `#f5b301` Gold KNZiN title.
  - **Financial & Serial Callout Box**: `#FFFBEB` box (`border: 1px solid #F59E0B`) highlighting USD figures (`$0.80` / `$4.00` in **"إشعار الفرحة الفوري"** `AffiliateCommissionEarnedNotification`, `$2.00` / `$10.00` in `OrderConfirmationNotification`, `#KNZ-...` serials in `TicketIssuanceNotification`, `LiveDrawAlertNotification`, and `WinnerKycNotification`) and solid `#1877f2` Primary Blue CTAs.

### 4.6 Standalone PWA Install Sheet & Mobile-Optimized Embedded Lesson Stage (`020-installable-pwa`)
- **Standalone PWA Install Sheet (`PwaProvider.tsx` & `InstallPwaModal.tsx`)**:
  - Native Web App Manifest (`manifest.ts`, `display: "standalone"`, `background_color: "#000000"`, `theme_color: "#1877f2"`), custom `public/sw.js` with `public/offline.html` fallback, and swipeable mobile bottom sheet (`ResponsiveModal` / `vaul` on `< 768px` with top grabber handle and `pb-[calc(1.5rem+env(safe-area-inset-bottom))]`).
- **Mobile-Optimized Embedded Lesson Stage (`/[locale]/courses/[slug]/learn` — `LessonAudioPdfStage.tsx` & `LessonPdfStage.tsx`)**:
  - Governed by `/impeccable` and `/muaz-skill` (Locked Decision Q3):
    1. **Compact Sticky Audio Bar**: Docked at the top of the lesson stage (`sticky top-16 z-20 bg-surface/95 backdrop-blur-md border border-border-subtle rounded-2xl p-3`) with play/pause (`min-h-11 min-w-11`), timeline scrubber, speed pills (`1x`, `1.25x`, `1.5x`, `2x`), and `<audio controlsList="nodownload noplaybackrate">` (zero download button).
    2. **Full-Viewport Embedded PDF Stage**: Directly below the sticky audio bar (`min-h-[65dvh] sm:min-h-[680px] rounded-2xl border border-border-subtle bg-surface overflow-hidden`), rendering `${resolvedPdfUrl}#toolbar=0&navpanes=0&scrollbar=1` (`/api/v1/media/download/{courseSlug}/{partNumber}/{resourceId}`, `Content-Disposition: inline`) with zero download buttons.
    3. **Inline 1-Row `"شارك الكورس واكسب 40%"` Strip**: Compact action strip (`min-h-11 rounded-2xl border border-border-subtle bg-surface-secondary px-4 py-2.5 flex items-center justify-between gap-3`) anchored below the stage that shares/copies the pre-written promotional template on tap and expands the message preview on demand.

### 4.7 Admin CMS Pre-Written `40%` Referral Share Template Editor (`020-installable-pwa`)
- **Admin CMS Form Section (`/[locale]/admin/landing/affiliate-portal/page.tsx`)**:
  - Governed by `/feature-febe` and `/rtl-logical-guard`: adds bilingual textareas (`share_message_template_ar` & `share_message_template_en`) with a live helper notice for the `[رابط_الإحالة_هنا]` placeholder token, a 1-click **"إعادة ضبط القالب الافتراضي / Reset to Default Template"** secondary button, and saves via the single primary Save CTA with Toast feedback (zero `window.alert()`).

---

## 5. Explicit Anti-Patterns ("NEVER DO")
- **NEVER** place an icon before a badge or wrap badges/kickers in borders or backgrounds (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`).
- **NEVER** give an icon or text a background of the same color (`bg-primary/12 text-primary`, `bg-emerald-500/10 text-emerald-400`, `bg-amber-500/10 text-amber-400`).
- **NEVER** display country names (`العراق`, `السعودية`, `مصر`, `Iraq`, etc.) or `IQD` / `د.ع` currency anywhere in the UI or HTML emails.
- **NEVER** lock a winning ticket in the backend; any ticket must remain re-selectable at any time across unlimited draws.
- **NEVER** render a `<a download>` button for course PDFs or MP3 audio inside `/[locale]/courses/[slug]/learn` (`LessonAudioPdfStage.tsx` / `LessonPdfStage.tsx`).
- **NEVER** use `window.alert()`, `window.confirm()`, or physical directional classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`).


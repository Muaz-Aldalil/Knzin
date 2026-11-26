# KNZiN Master Design System & Architecture Lock (`MASTER.md`)

> **Status**: ACTIVE UNIFIED LOCK (`018-draw-tracks-and-marketing-ui` + `019-email-notifications` + `020-installable-pwa` + `021-ui-navigation-and-landing-cleanup` + `022-referral-cookie-and-part-checkout` + `023-interactive-tour-first-visit` + `024-notification-preferences-and-consent`)
> **Scope**: All Public, Protected, Standalone PWA, Admin CMS & Email Surfaces (`Screens 1–5: 018/021 Storefront, 3-Track Draw Arena, 40% Partners Hub, Profile & Admin Financial Center`, `Screen 6: 019 Admin Broadcasts, Subscriber CSV Directory & Hybrid Executive HTML Emails /[locale]/admin/broadcasts`, `Screen 7: 020 Standalone PWA Install Sheet, Compact Sticky Audio + Embedded No-Download PDF Stage & 1-Row 40% Share Strip /[locale]/courses/[slug]/learn`, `Screen 8: 020 Admin CMS Pre-Written 40% Referral Share Template Editor /[locale]/admin/landing/affiliate-portal`, `Screen 9: 021–024 Visitor Header, 4-Part Footer, Course Detail Sticky Bar, 4-Element Checkout Dialog, First-Visit Tour & Notification Consent`)
> **Enforced Skill Governance Hierarchy**:
> - **Primary UI Craft & Anti-Slop Direction**: `/impeccable` (paired with `/taste-design`; per `/impeccable` *"The brief wins"*, KNZiN's ratified `#000000` AMOLED Obsidian Canvas and `'Tajawal'` `--font-tajawal` override generic `/taste-design` defaults)
> - **Responsiveness, Mobile Ergonomics & Touch Physics**: `/muaz-skill` (mobile-first `< 768px` layout adaptation, `44x44px` `min-h-11` touch targets, `viewport-fit=cover` safe-area insets, responsive tables with 2–4 word cell truncation + tooltips)
> - **Frontend Component & App Router Architecture**: `/shadcn-ui` + `/nextjs-fullstack` + `/rtl-logical-guard` (Radix overlay-scoped `[data-state="closed"]` pointer-events rules, 100% CSS Logical Properties, Server/Client boundary discipline)
> - **Backend, Identity, Operations & Database Architecture**: `/backend-api` + `/backend-http` + `/backend-identity` + `/backend-ops` + `/laravel-mastery` + `/pest-security-guard` + `/database` + `/backend-data` (FormRequest validation, Sanctum identity derivation, `via()` / `shouldSend()` queue & worker consent enforcement, Eloquent eager-loading & transaction boundaries)

---

## 1. Non-Negotiable Visual & Product Laws (Hard Rules)

### Law 1 — Icon-Free, Borderless, Background-Free Badges & Kickers (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)
- **Rule**: Badges, section kickers, counters, ticket inclusions, tier labels, and metadata must **NEVER** have a leading icon before them (`<Sparkles />`, `<ShieldCheck />`, `<Flame />`, `<Ticket />`), must **NEVER** have a border (`border-0`), and must **NEVER** have a background (`bg-transparent p-0`).
- **How to Render Instead**: Use pure, borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0`) relying strictly on font weight (`font-semibold` / `font-bold`), typographic scale, and foreground color contrast.
- **Concrete Examples**:
  - **Hero & Section Kickers (`سحوبات نقدية مرافقة للتعلم التطبيقي`, `جلسة إدارية مشفرة ومراقبة`)**: Pure text (`text-xs font-bold tracking-wide text-primary bg-transparent border-0 p-0`) — **no leading icon, no pill border, no background**.
  - **Ticket Inclusion (`12 تذكرة سحب مرفقة` / `1 تذكرة سحب مرفقة`)**: Pure `tabular-nums` text (`text-xs font-semibold text-accent tabular-nums bg-transparent border-0 p-0`).
  - **Permanent Smart Cookie Notice (`حفظ دائم للكود والكوكيز + ربط مدى الحياة بالحساب`)**: Pure inline muted/secondary text — **no badge wrapper, no icon**.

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

### Law 6 — In-Platform Embedded Learning Only (Zero Download) & Admin-Adjustable `40%` Share Template (`020-installable-pwa`)
- **Zero File Download Buttons**: Educational PDFs and MP3 audio lessons inside `/[locale]/courses/[slug]/learn` (`LessonAudioPdfStage.tsx` & `LessonPdfStage.tsx`) must be rendered **strictly inside the platform** (`<iframe src={`${resolvedPdfUrl}#toolbar=0&navpanes=0&scrollbar=1`}>` + `Content-Disposition: inline` on `/api/v1/media/download/{courseSlug}/{partNumber}/{resourceId}` + `<audio controlsList="nodownload noplaybackrate">`) with **zero `<a download>` buttons**.
- **Admin-Adjustable Pre-Written `40%` Referral Message**: Every learner and affiliate share button (`ReferralLinkCard.tsx`, `EnrolledCourseCard.tsx`, `CourseDetailClientView.tsx`, and `LessonAudioPdfStage.tsx`) shares/copies the pre-written promotional message containing `[رابط_الإحالة_هنا]` (`share_message_template_ar` / `share_message_template_en`, editable from `/[locale]/admin/landing/affiliate-portal`).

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

## 4. Screen-by-Screen Blueprint Lock (`018` + `019` + `020` + `021`–`024`)

### Screen 1 (`/[locale]`) — Streamlined 3-Stage Homepage (`021-ui-navigation-and-landing-cleanup` Reqs 3, 4 & 5)
1. **Strict 3-Section Homepage Sequence (`CatalogClientView.tsx`, `HeroGrandPrizeCountdown.tsx`)**:
   - **Stage 1 — Hero (`data-tour="public-hero"`)**: Displays the official KNZiN headline, subtitle, and primary Hero CTA (`استكشف الدورات المتاحة` / `Explore Courses`). The Hero bottom promotional bar (`3` promotional bullets, payment methods list, and duplicate secondary scroll link) and `<TheHookSection />` are **removed** from the homepage render tree (`TheHookSection.tsx` remains on disk for existing isolated tests).
   - **Stage 2 — Single Main Grand-Prize / Draw Card (`HeroGrandPrizeCountdown.tsx`)**: Renders immediately below the Hero (`<= 10` minute pre-draw golden pulse + `[ مشاهدة السحوبات المباشرة ]` CTA). The lower 3-card (`Monthly`, `Weekly`, `Daily`) draw row inside `HeroGrandPrizeCountdown.tsx` and the lower Ticket Ladder + 2 promo cards in `CatalogClientView.tsx` are **removed** (`DrawsArena.tsx` on `/[locale]/draws` remains the dedicated 3-track arena).
   - **Stage 3 — Courses / Catalog (`#catalog-grid`, `data-tour="public-catalog"`)**: For authenticated learners with active progress, `<ResumeHeroCard />` renders at the top of the Courses section, followed by the course cards (`$2.00` part + `1` ticket vs `$10.00` full 6-part bundle + `12` tickets), with `<FaqAccordion />` below Courses.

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

### Screen 3 (`/[locale]/affiliate`) — `شركاء الـ 40%` & Permanent First-Click Code & Cookie Lock (`022` Req 8 + `DEC-030`)
1. **Permanent First-Click Referral Code & Cookie Lock (`middleware.ts`, `referral-cookie.ts`, `SiteFrame.tsx`, `OrderService.php`, `AffiliateAttributionService.php`)**:
   - Auto-captures `?ref=CODE` on first page entry into a **10-year persistent cookie (`knzin_ref`, `Max-Age=315360000`, rolling server-side HTTP renewal on every visit) + `localStorage` (`knzin_ref_backup`) with bidirectional self-healing**, enforces **First-Click Permanent Lock** (later clicks on another partner's link never overwrite the locked partner pre-signup or post-signup), binds `users.referred_by_user_id` + `locked_commission_rate_bps` permanently on signup/login/purchase (and across paid guest→Google merges), and guarantees the `40%` promoter commission (`$4.00` on `$10` bundle / `$0.80` on `$2` part) with immutable per-order `referral_attributions`.
2. **Manual Transfer / Western Union Payout Request (`PayoutRequestModal.tsx`)**:
   - Simple request form where the promoter enters their Full Legal Name, WhatsApp/Phone Number, and Transfer Note (`ويسترن يونيون / تواصل يدوي من الإدارة`).

### Screen 4 (`/[locale]/profile`) — Dedicated Mobile & Desktop Profile Page
1. Linked directly from Mobile Bottom Bar Tab 5 (`حسابي` / `Profile`).
2. Displays user identity, `#KNZ-...` learner code, active ticket count, quick navigation cards (`دوراتي`, `تذاكري والسحوبات`, `شركاء الـ 40%`), Language (`العربية / English`) & Theme (`فاتح / داكن`) switches, Standalone PWA Install Card (`InstallPwaModal.tsx` trigger when not installed), and Sign Out button.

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

### Screen 6 (`/[locale]/admin/broadcasts` & HTML Emails — `019-email-notifications`)
1. **Admin Broadcasts & Subscriber CSV Workspace (`/[locale]/admin/broadcasts/page.tsx`)**:
   - Governed by `/impeccable`, `/muaz-skill`, and `/feature-febe`: uses KNZiN's `#000000` / `#0a0d14` / `#121622` surfaces and `'Tajawal'` (`--font-tajawal`) typography (zero `#0B1220` or `Noto Sans` drift).
   - **2-Tab Workspace (`@/components/ui/tabs`)**:
     - `compose`: Campaign composer (`all_learners`, `course_buyers`, `ticket_holders`, `active_draw_ticket_holders`, `affiliates`), bilingual subject/body, channel checkboxes (`in_app`, `email`), solid primary send CTA (`bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold min-h-11`), and broadcast history log.
     - `subscribers`: 5-Segment KPI selector cards (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`), logical search input (`start-3.5`, `ps-10 pe-4`), responsive Subscriber Data Table (`overflow-x-auto`, `max-w-[180px] truncate` + `title` tooltip, 6px semantic status dot for `active`/`suspended`, `tabular-nums` USD total spent), and 1-click UTF-8 BOM CSV export (`bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-h-11`).
2. **Hybrid Executive HTML Email Templates (`019-email-notifications`)**:
   - **Outer Canvas**: `#F8FAFC` frame with crisp `#FFFFFF` content card (`border: 1px solid #E2E8F0; border-radius: 16px`) for 100% Gmail/Apple Mail/Outlook light & dark mode compatibility.
   - **Header Banner**: Obsidian Dark `#0a0d14` KNZiN header with `#f5b301` Gold brand title.
   - **Financial & Serial Callout Box**: `#FFFBEB` background with `1px solid #F59E0B` border displaying USD figures (`$0.80` / `$4.00` in **"إشعار الفرحة الفوري"** `AffiliateCommissionEarnedNotification`, `$2.00` / `$10.00` in `OrderConfirmationNotification`, `#KNZ-...` ticket serials in `TicketIssuanceNotification`, `LiveDrawAlertNotification`, and `WinnerKycNotification`) and solid `#1877f2` Primary Blue CTAs.

### Screen 7 (`/[locale]/courses/[slug]/learn` & Standalone PWA — `020-installable-pwa`)
1. **Standalone PWA Install Sheet (`PwaProvider.tsx` & `InstallPwaModal.tsx`)**:
   - Native Web App Manifest (`manifest.ts`, `display: "standalone"`, `background_color: "#000000"`, `theme_color: "#1877f2"`), custom `public/sw.js` with `public/offline.html` fallback, and swipeable mobile bottom sheet (`ResponsiveModal` / `vaul` on `< 768px` with top grabber handle and `pb-[calc(1.5rem+env(safe-area-inset-bottom))]`).
2. **Mobile-Optimized Embedded Lesson Stage (`LessonAudioPdfStage.tsx` & `LessonPdfStage.tsx`)**:
   - Governed by `/impeccable` and `/muaz-skill` (Locked Decision Q3):
     - **Compact Sticky Audio Bar**: Docked at the top of the lesson stage (`sticky top-16 z-20 bg-surface/95 backdrop-blur-md border border-border-subtle rounded-2xl p-3`) with play/pause (`min-h-11 min-w-11`), timeline scrubber, playback speed pills (`1x`, `1.25x`, `1.5x`, `2x`), and `<audio controlsList="nodownload noplaybackrate">` (zero download button).
     - **Full-Viewport Embedded PDF Stage**: Directly below the sticky audio bar (`min-h-[65dvh] sm:min-h-[680px] rounded-2xl border border-border-subtle bg-surface overflow-hidden`), rendering `${resolvedPdfUrl}#toolbar=0&navpanes=0&scrollbar=1` (`/api/v1/media/download/{courseSlug}/{partNumber}/{resourceId}`, `Content-Disposition: inline`) with zero download buttons.
     - **Inline 1-Row `"شارك الكورس واكسب 40%"` Strip**: Compact high-conversion action bar (`min-h-11 rounded-2xl border border-border-subtle bg-surface-secondary px-4 py-2.5 flex items-center justify-between gap-3`) anchored below the stage that shares/copies the pre-written promotional template on tap and expands the message preview on demand.

### Screen 8 (`/[locale]/admin/landing/affiliate-portal` — `020-installable-pwa`)
1. **Admin CMS Pre-Written `40%` Referral Share Template Editor**:
   - Governed by `/feature-febe` and `/rtl-logical-guard`: adds a dedicated bilingual form section inside `/[locale]/admin/landing/affiliate-portal/page.tsx` for `share_message_template_ar` and `share_message_template_en`.
   - Includes a live helper notice explaining the `[رابط_الإحالة_هنا]` placeholder token, a 1-click **"إعادة ضبط القالب الافتراضي / Reset to Default Template"** secondary button, and saves via the existing single primary Save button with Toast feedback (zero `window.alert()`).

### Screen 9 (`021`–`024`: Visitor Header, 4-Part Footer, Course Detail Bar Clearance, 4-Element Checkout Dialog, First-Visit Tour & Notification Consent)
1. **Radix `[data-state="closed"]` Overlay-Scoped Pointer-Events (`globals.css` — Req 2)**:
   - `[data-state="closed"] { pointer-events: none; }` is scoped strictly to closing overlay/content layers (`[data-slot$="-overlay"][data-state="closed"]`, `[data-slot="dialog-content"][data-state="closed"]`, `[data-slot="dropdown-menu-content"][data-state="closed"]`, `[data-slot="sheet-content"][data-state="closed"]`, `[data-slot="drawer-content"][data-state="closed"]`, `[role="dialog"][data-state="closed"]`, `[role="menu"][data-state="closed"]`) while closed triggers and `AccordionItem` containers remain interactive (`pointer-events: auto`).
2. **Visitor Header vs. Authenticated Account Dropdown (`HeaderHUD.tsx` — Req 1 Option A & Req 7)**:
   - Unauthenticated visitors see the primary Sign-In CTA (`/auth/login`, `data-testid="header-signin-cta"`) and a compact Preferences trigger (`data-testid="preferences-menu-trigger"`) exposing only `Theme`, `Language`, and `How It Works` (zero `زائر` / `Guest` profile badge or guest login block inside the dropdown). Authenticated learners and admins retain `#user-menu-trigger`.
   - Mobile bottom navigation uses `z-[45]` with `touch-manipulation` on `data-testid="mobile-bottom-nav-notifications"` and `pointer-events-none` on inner icon/badge spans so tapping reliably opens `NotificationDrawer.tsx`.
3. **Streamlined 4-Part Global Footer (`Footer.tsx` — Req 6 Option A)**:
   - Removes the `ابدأ الآن` (`Start Now`) column and brief KNZiN description paragraph; orders retained sections strictly as: `1. KNZiN section (brand identity + navigation/legal links)` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name (DigAge Solutions / ديجتال أيج)`.
4. **Course Detail Navigation & Sticky Progress Bar Clearance (`CourseProgressBar.tsx`, `CourseDetailClientView.tsx` — Req 9 Option A)**:
   - Keeps top and mobile/tablet bottom navigation visible on `/[locale]/courses/[slug]` (while preserving immersive `/learn` chrome hiding in `SiteFrame.tsx`) and positions `CourseProgressBar.tsx` at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` with `pb-40 lg:pb-28` on `CourseDetailClientView.tsx`.
5. **Individual Course-Part Purchases & 4-Element Checkout Dialog (`CoursePartList.tsx`, `LessonPlayerClientView.tsx`, `CheckoutBottomSheet.tsx`, `CreateOrderRequest.php` — Req 10 Option A & Req 11 Options 11.1A / 11.2A)**:
   - Individual `$2.00` part purchases work from both the syllabus accordion (`CoursePartList.tsx` with `e.stopPropagation()`) and the locked-lesson paywall (`LessonPlayerClientView.tsx` $\rightarrow$ `/courses/${course.slug}?buyPart=${activePartNumber}`).
   - `CheckoutBottomSheet.tsx` displays only the strict 4-element sequence: `1. Course or part summary and price` $\rightarrow$ `2. Payment method selection` $\rightarrow$ `3. Required acknowledgment checkbox` $\rightarrow$ `4. المتابعة للدفع` (zero displayed username/email fields, zero demo-unlock button, unauthenticated visitors redirected to `/auth/login?redirect=...`, and authenticated email auto-populated in `CreateOrderRequest::prepareForValidation()`).
6. **First-Visit Interactive Tour (`HowItWorksModal.tsx`, `TourProvider.tsx` — Req 12 Option A)**:
   - Removes `data-testid="how-it-works-start-tour"` only from `HowItWorksModal.tsx` while keeping its Close button (`onClick={() => onOpenChange(false)}`), all 4 explanatory steps, `HeaderHUD.tsx` tour triggers, and first-visit auto-start (`knzin_public_tour_v1`) unchanged.
7. **Notification Preference Persistence & Consent Enforcement (`NotificationPreferencesModal.tsx`, `notifications.ts`, `User.php` — Req 13 Options 13A & 13C)**:
   - Normalizes JSend responses so disabled (`false`) toggles persist across modal reopen and reload; enforces `course_announcements`, `prize_draw_promotions` (including `LiveDrawAlertNotification` per `13A` and updated modal notice copy), and `admin_broadcasts` in `via()` and `shouldSend(..., refresh: true)` while keeping the 8 transactional/operational notifications mandatory (`13C`).

# 04 — Design Brief & Visual Tokens (`04-DESIGN_BRIEF.md`): Main Page Reordering, Simplified Course & Part Player, Influencer Permissions, Permanent Affiliate Attribution & Live Draw Belt (`032-landing-course-influencer-affiliate-and-live-draw`)

## 1. Design Aesthetic & Mood

- **Aesthetic Direction**: Executive FinTech & EdTech Trust (`MASTER.md` Obsidian Dark & High-Contrast Gold/Blue Hierarchy).
- **Surface & Component Visual Blueprint**:
  1. **Main Page Top Stack (`media_1793083145880_9ed11432.jpg`)**:
     - **News Belt (`ActivityTicker.tsx`)**: Clean horizontal scrolling ticker strip without the `"Live"` (`مباشر`) badge.
     - **Last 3 Winners Row (`LatestThreeWinnersRow.tsx`)**: Sliding winner cards with avatar badge, country flag, winner initials (`أحمد ب.`), and prize amount (`$5,000`).
     - **Stacked Draw Tier Bars**: Full-width collapsible/stacked draw rows (`Monthly: $100,000`, `Weekly: $30,000`, `Daily: $6,000`, `Hourly: $100`) with dark obsidian/gold card styling and live digital countdown (`DD : HH : MM : SS`).
     - **Courses Catalog (`5 at a time`)**: Clean course cards with free courses (`$0`) pinned at the top, followed by the `عرض المزيد (N)` / `Show More (N)` pill button displaying the dynamic remaining hidden courses count.
     - **Dark Partner 40% Promotional Card (`media_1793085465315_9a8ccaed.png`)**: Rendered both on `/[locale]/affiliate` (mobile-first redesign) and duplicated directly above the FAQ on the main page (`#faq-section`).
  2. **Simplified Course & Part View (`media_1793083462338_c0ca1d15.jpg`, `media_1793084169937_69be3812.png`, `media_1793084945580_145b87bb.png`)**:
     - **Top Header**: Course Title + Share (`?ref=`) + Save (`localStorage`) buttons.
     - **Golden Full-Package Banner**: Warm amber/gold gradient border (`border-amber-500/40 bg-amber-500/10`) highlighting the full bundle price and total tickets (`العرض الذهبي: اشتر الباقة الكاملة بـ $10 فقط واحصل على 12 تذكرة`).
     - **Part Rows**: Clean stacked rows showing `الجزء 1: العنوان ($2 = 1 تذكرة)` with **zero part duration timer (`45 دقيقة` removed)**. Clicking an accessible part expands the Admin's part description + inline non-downloadable PDF viewer + inline non-downloadable Audio/Video player.
     - **Course Outcomes (`LearningOutcomes.tsx`)**: Text-only outcome cards (`size-7` icon containers removed).
  3. **Simplified Checkout Modal (`media_1793085067604_eec9258c.png`)**:
     - Displays only the Course/Part summary, the `LegalShieldCheckbox` statutory disclaimer box, and the primary `المتابعة للدفع` (`Proceed to Pay`) CTA button (payment method selector removed).
  4. **Public vs Admin Live Moving Belt (`media_1793085677830_4ac79640.png` & `media_1793085688131_3c321e01.png`)**:
     - **Normal User View**: Displays **only** the `moving-belt-viewport` with the top/bottom center needle pointers and `#KNZ-••••` masked ticket cards that type out and spin when the Admin starts a live draw.
     - **Admin View**: Displays the studio header (`Live Programmatic Cash Draw`), `Tick Audio On`, `Start Live Draw ▼`, the 4 tier tabs (`Hourly $100`, `Daily $6,000`, `Weekly $30,000`, `Monthly $100,000`), and the Moving Belt viewport below.

---

## 2. The 60-30-10 Color Rule & Semantic Tokens

| Proportion | Role | Token / Utility Class | Hex Equivalent (Dark / Light) |
| :--- | :--- | :--- | :--- |
| **60% Dominant Background** | Canvas & app shell (`bg-background` / `bg-app-bg`) | `bg-app-bg text-content-primary` | `#0B0F19` (Dark) / `#F8FAFC` (Light) |
| **30% Structural Surface** | Course cards, part rows, draw bars, Partner dark card (`bg-card`, `bg-muted`) | `bg-surface` / `bg-surface-secondary` / `bg-[#141720]` | `#111827` & `#141720` (Dark) / `#FFFFFF` & `#F1F5F9` (Light) |
| **10% Accent CTA** | Golden Full Package, Partner Withdraw button, Primary Buy CTA (`bg-primary`) | `bg-amber-500 text-slate-950`, `bg-primary text-white`, `text-brand-gold` | `#F59E0B` (Gold Accent) / `#2563EB` (Primary Blue) |
| **Semantic: Success / Unlocked** | Entitled part, Influencer access badge, Commission earned | `text-emerald-400`, `bg-emerald-500/10` | `#10B981` |
| **Semantic: Warning / Gold Offer** | Golden Full Package Banner, Balance Highlight | `text-amber-400`, `border-amber-500/40` | `#FBBF24` |
| **Semantic: Error / Locked** | Validation error, Unchecked legal box alert | `text-rose-400`, `bg-rose-500/10` | `#F43F5E` |

---

## 3. Typography Hierarchy & Scale

- **Display & UI Font**: **Tajawal** (`var(--font-tajawal), sans-serif`) for Arabic and English headings, body copy, and buttons.
- **Monospace Numerical Figures**: `font-mono tabular-nums` wrapped in `<bdi dir="ltr">` for all USD prices (`$10`, `$2`), countdown timers (`00 : 02 : 33 : 38`), ticket serials (`#KNZ-26-XXXX-YYYY`), and commission balances (`34.40$`).
- **Fluid Sizing Scale**:
  - **Page / Course Title (`h1`)**: `text-xl sm:text-2xl md:text-3xl font-black text-content-primary`
  - **Section / Draw Tier Title (`h2`)**: `text-base sm:text-lg font-extrabold text-content-primary`
  - **Part Row Title (`h3`)**: `text-sm sm:text-base font-bold text-content-primary`
  - **Body & Description Copy**: `text-xs sm:text-sm text-content-secondary leading-relaxed`

---

## 4. Component Tokens & Mobile Ergonomics

- **Card Radii & Borders**: `rounded-xl` / `rounded-2xl` with `border border-border-subtle bg-surface shadow-xs`.
- **Minimum Touch Targets**: All interactive buttons (`More (N)`, Part row toggle, Bookmark/Save, Share, Legal Checkbox, Partner Withdraw CTA) enforce minimum `44x44px` tap targets (`min-h-[44px]`) and `cursor-pointer`.
- **Mobile Partner Page (`/[locale]/affiliate`)**: Single-column vertical stack on mobile (`< 640px`) with full-width golden CTA button (`w-full sm:w-auto`), compact 2x2 KPI grid on small screens, and responsive horizontal/card ledger representation.

---

## 5. RTL/LTR CSS Logical Properties Invariant (`/rtl-logical-guard`)

1. **100% Logical Properties**:
   - Strictly enforce `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, and `text-end`.
   - Zero physical directional classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`).
2. **Bidirectional Isolation**:
   - All `$ USD` amounts, countdown timers, referral URLs (`?ref=KNZ-...`), and ticket serials (`#KNZ-...`) are wrapped in `<bdi dir="ltr">`.

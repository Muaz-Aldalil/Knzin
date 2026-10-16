# 04 — Design Brief & Visual Token System: KNZiN Universal Simple App (`@Prof.Ali` Edition)

**Project:** KNZiN (`كنزين`)  
**Feature Scope:** `universal-simple-app` (`017-universal-simple-app`)  
**Authoritative Design Locks:** [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [design-system/knzin/MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/design-system/knzin/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)  
**Design Direction:** Preserved Waves 1–5 Polymarket High-Density Market Cards + Feature 016 Mobile Social Bottom Bar + `/impeccable` + `/design-taste-frontend` + `/rtl-logical-guard`  
**Date:** 2026-10-15

---

## 1. Aesthetic Preservation & Hard Visual Guardrails

- **Preserved Visual Foundation:** Retains 100% of KNZiN's approved Waves 1–5 Polymarket surface tokens (`bg-surface`, `bg-surface-secondary`, `bg-surface-elevated`, `border-border-subtle`, `text-content-primary`, `text-content-secondary`, `text-content-muted`, `bg-primary`, `text-accent`, `text-brand-gold`) in `frontend/src/app/globals.css` and the Feature 016 5-Tab Mobile Bottom Navigation (`HeaderHUD.tsx` + `MobileNavSheet.tsx`).
- **Hard Visual Rule 1 — Zero Badges for Informational Text (`NO-TEXT-BADGES`):**
  - Ordinary informational text, counters (`🔥 تم الشراء 2,397+ مرة`), ticket counts (`+1 تذكرة سحب`, `+6 تذاكر سحب`), draw tier headers (`🏆 السحب الشهري`, `🗓️ السحب الأسبوعي`, `⏱️ السحب اليومي`), cookie notices (`كوكيز ذكي لمدة 30 يوماً`), and part counts (`5 أجزاء تدريبية`) must **NEVER** be wrapped inside pill, chip, or box badges (`px-* py-* rounded-* bg-* border-*`).
  - Render them as **borderless, background-free inline typography (`inline-flex items-center gap-1.5 bg-transparent border-0 p-0`)** using font weight, scale, and foreground color contrast.
- **Hard Visual Rule 2 — Zero Same-Color Background + Text/Icon Tinting (`NO-MONOCHROME-TINT-SOUP`):**
  - Icons and text must **NEVER** have a background of the same color family (e.g., strictly ban `bg-primary/12 text-primary`, `bg-emerald-500/10 text-emerald-400`, `bg-amber-500/10 text-amber-400`, `bg-rose-500/10 text-rose-400`).
  - Place icons and text directly on the neutral card canvas (`bg-transparent`) or on a strictly neutral dark/light secondary surface (`bg-surface-secondary`) with contrasting foreground strokes/text.
  - Primary action buttons must use **solid fills with high-contrast white/dark text** (`bg-primary hover:bg-primary-hover text-white`, `bg-emerald-600 hover:bg-emerald-700 text-white`) or **neutral dark buttons** (`bg-surface-secondary hover:bg-surface-elevated text-content-primary border border-border-subtle`).
- **Strict Global & Commercial Guardrails:**
  - **Zero Country Names:** Never render any country name in Arabic or English anywhere in the UI. Winner and promoter rows in `صالة الشرف` and the Weekly Leaderboard display **only a compact 2-letter ISO flag emoji/icon** alongside the person's first name and USD amount (`$`).
  - **Zero Local Currency or Giveaway Slop:** 100% USD (`$`) formatting; zero `IQD` / `د.ع` labels and zero `مجانية` / `ترويجية` terminology.
  - **Zero Physical Prize Imagery:** 100% crisp USD (`$`) cash typography (`$100,000` Monthly, `$30,000` Weekly, `$6,000` Daily) and `tabular-nums` countdown clocks.

---

## 2. 60-30-10 Color Rule & Semantic Tokens (`globals.css`)

| Role | Share | Dark Mode Token (`default`) | Light Mode Token | Usage |
| :--- | :---: | :--- | :--- | :--- |
| **60% Primary Canvas & Card Surface** | `60%` | `#000000` (`--bg-app` / `bg-app-bg`), `#0a0d14` (`--surface-primary` / `bg-surface`) | `#f8fafc` (`--bg-app`), `#ffffff` (`--surface-primary`) | Main page background, primary course/draw/referral/ticket cards |
| **30% Structural Neutral & Hairlines** | `30%` | `#121622` (`bg-surface-secondary`), `#161c28` (`bg-surface-elevated`), `#18202d` (`border-border-subtle`) | `#f1f5f9` (`bg-surface-secondary`), `#ffffff` (`bg-surface-elevated`), `#e2e8f0` (`border-border-subtle`) | Secondary buttons, countdown wells, sticky header, Feature 016 bottom navigation, modal surfaces |
| **10% Accent & Semantic Action** | `10%` | Primary Blue `#3b82f6` (`bg-primary`), Brand Gold `#fbbf24` (`text-accent`), Cash Emerald `#10b981` (`text-emerald-400` / `bg-emerald-600`) | `#1877f2` (`bg-primary`), `#f5b301` (`text-accent`), `#10b981` (`text-emerald-600`) | Solid primary CTAs (`bg-primary text-white`), USD cash prize figures (`$100,000`), `40%` cash commission figures |

---

## 3. Typography & Numeric Discipline

- **Primary Font Stack:** `var(--font-tajawal)` (`'Tajawal', system-ui, sans-serif`) paired with `font-mono` (`tabular-nums`) for all USD amounts, countdowns, counters, and `#KNZ-...` serials.
- **Tabular Numerals (`tabular-nums`):**
  - Mandatory on all USD amounts (`$100,000`, `$30,000`, `$6,000`, `$10.00`, `$2.00`, `$0.80`, `$4.00`, `$15.00`), countdown clocks, smart sales counters (`2,397+`), and ticket serials (`#KNZ-...`).
- **Type Scale (`clamp()` Fluid Sizing):**
  - **Opening Brand Tagline:** `clamp(0.95rem, 1.5vw, 1.15rem)` (`font-bold text-content-primary`)
  - **Display Cash Prize:** `clamp(1.5rem, 2.5vw, 2.25rem)` (`font-black font-mono tracking-tight tabular-nums`)
  - **Section Heading (`H2`):** `clamp(1.125rem, 1.8vw, 1.375rem)` (`font-extrabold`)
  - **Course Card Title (`H3`):** `0.9375rem–1rem` (`15px–16px`, `font-bold leading-snug line-clamp-2`)
  - **Body / Short Description:** `0.75rem–0.875rem` (`12px–14px`, `text-content-secondary leading-relaxed line-clamp-2`)
  - **Inline Metadata / Ticker / Counters:** `0.75rem` (`12px`, `font-semibold bg-transparent border-0 p-0`)

---

## 4. Layout & Component Specifications

### 4.1 Preserved Sticky Top Header & Feature 016 5-Tab Bottom Bar (`HeaderHUD.tsx` + `MobileNavSheet.tsx`)
- Preserves the exact Feature 016 `HeaderHUD.tsx` and `MobileNavSheet.tsx` (`<nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden ...">`), ensuring all wallet/balance displays use USD (`$`).

### 4.2 Interactive Moving News Ticker & Hall of Fame Winners Strip (`ActivityTicker.tsx` & `HallOfFameStrip.tsx`)
- **Moving News Ticker (`الشريط الإخباري المتحرك`):** Continuous horizontal ticker showing purchase volume (`20 كورس تم شراؤه...`) and cash wins (`أحمد 🇸🇦 ربح $5,000...` with optional flag emoji only, zero country names, zero badge boxes).
- **Hall of Fame (`صالة الشرف`):** Directly beneath the ticker; compact horizontal strip of winner cards (`bg-surface border border-border-subtle rounded-xl p-3`) displaying winner avatar (`32px` circle), first name, optional flag emoji only (zero country name text), and borderless inline USD prize (`<bdi dir="ltr" className="font-mono font-bold text-emerald-400">+$5,000</bdi>`).

### 4.3 3-Tier Cash Urgency Countdown Strip (`DrawsArena.tsx` & `DrawCard.tsx`)
- 3-column grid on desktop (`grid-cols-1 md:grid-cols-3 gap-4`):
  1. **Monthly (`🏆 السحب الشهري`):** **`$100,000`** cash prize + live `tabular-nums` countdown.
  2. **Weekly (`🗓️ السحب الأسبوعي`):** **`$30,000`** cash prize + live `tabular-nums` countdown.
  3. **Daily (`⏱️ السحب اليومي`):** **`$6,000`** cash prize + live `tabular-nums` countdown.
- Tier labels render as clean borderless eyebrow text (`text-xs font-bold`), countdowns sit in a neutral `bg-surface-secondary` well, and action buttons use solid `bg-primary hover:bg-primary-hover text-white` (replacing the old `bg-primary/12 text-primary`).

### 4.4 Preserved Polymarket Course Card (`CourseCard.tsx`) & Funnel Filter
- **Section Header:** Displays `"الكورسات المتاحة"` alongside a **Funnel Filter Button (`أيقونة القمع / فلترة`)** allowing 1-tap sorting by **Newest (`الأحدث`)** or **Best-Selling (`الأكثر شراءً`)** across the first 20 courses.
- **Card Container (`bg-surface border border-border-subtle hover:border-border rounded-xl p-4 sm:p-5`):**
  - **Metadata Row (Borderless Inline Text — Zero Badges):** Parts count (`5 أجزاء تدريبية`), borderless Smart Sales Counter (`🔥 تم الشراء 2,397+ مرة` in `tabular-nums`), and borderless inline ticket count (`<Ticket className="w-3.5 h-3.5 text-accent" /> 6 تذاكر سحب مرفقة` — removing `px-2 py-0.5 rounded-md bg-surface-secondary` from `CourseCard.tsx` line 60).
  - **Title & Description:** `44x44px` (`w-11 h-11 rounded-lg`) cover thumbnail + 2-line title + 2-line concise description.
  - **Dual-Action Pricing Footer:**
    - **Price & Strikethrough Anchor Row:** Shows **`$10.00`** alongside explicit muted strikethrough on **`<del className="line-through text-content-muted font-mono">$12.00</del>`** and **`6 تذاكر سحب (بدل 5)`**.
    - **Dual Buttons (`grid grid-cols-2 gap-2`):**
      1. Secondary Neutral Button (`bg-surface-secondary hover:bg-surface-elevated text-content-primary border border-border-subtle`): `شراء جزء ($2 + 1 تذكرة)`
      2. Primary Solid Button (`bg-primary hover:bg-primary-hover text-white` — replacing `bg-primary/12 text-primary` on line 126): `الكورس كامل ($10 + 6 تذاكر)`

### 4.5 Sticky "How It Works" Bar (`HowItWorksBottomBar.tsx` + `HowItWorksModal.tsx`)
- Docked cleanly above the Feature 016 mobile bottom navigation (`fixed bottom-16 lg:bottom-0 inset-x-0 z-30`), opening the 3-step explainer modal on click.

---

## 5. Bidirectional (`RTL` / `LTR`) Logical Property Rules

- All spacing, borders, and positioning must use CSS Logical Properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `text-start`, `text-end`, `inset-x-*`).
- Search and funnel filter icons must use logical placement (`start-3`, `ps-10 pe-4`, `pointer-events-none`) so icons never overlap text in either Arabic (`RTL`) or English (`LTR`).
- Zero English text leakage on Arabic pages (`/ar`) and zero Arabic text leakage on English pages (`/en`).

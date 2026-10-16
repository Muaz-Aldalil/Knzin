# Design Brief & Visual Tokens: 018-draw-tracks-and-marketing-ui

## 1. Design Aesthetic & Visual Direction
- **Aesthetic Persona**: High-Trust Financial & EdTech Arena ("Obsidian & Gold Executive Vault") aligned with `Ali/knzin_final_ui_desktop_screen.png`, `Ali/knzin_final_ui_mobile_screens.png`, and the 3-Track Draw reference (`media_1792085202749_ff9099e2.png`).
- **Strict Badge & Label Rule (Non-Negotiable Owner Mandate)**:
  - **Zero Leading Icons on Badges**: Remove all leading icons (`<Sparkles />`, `<ShieldCheck />`, `<Flame />`, `<Trophy />`, etc.) from badges and section kickers across `CatalogClientView.tsx`, `HeroGrandPrizeCountdown.tsx`, `TheHookSection.tsx`, `DrawsArena.tsx`, `DrawCard.tsx`, `AffiliateDashboardView.tsx`, and `profile/page.tsx`.
  - **Zero Borders & Zero Background Fills on Badges**: All informational badges, section kickers, and counters must be completely borderless and background-free (`border-0 bg-transparent p-0`), relying strictly on font weight, tracking, and semantic text color.

---

## 2. The 60-30-10 Color Rule & 3-Track Tier Palette

| Allocation | Role | CSS Token / Hex | Usage |
| :--- | :--- | :--- | :--- |
| **60% Dominant** | Primary Canvas & App Shell | `bg-surface` (`#0B0F17`) | Main page background across Home, Draws Arena, Partners, and Profile. |
| **30% Structural** | Elevated Cards, Track Beds & Containers | `bg-surface-secondary` (`#111827`) / `bg-surface-elevated` (`#1E293B`) | Hero Draw Stage, Course Cards, Track Ribbons, and Partner Zones. |
| **10% Accent CTA** | Primary Action & Highlight | `bg-primary` (`#10B981` Emerald) & `bg-brand-gold` (`#F59E0B` Gold) | Primary CTAs (`$10` Course Enroll, `مشاهدة السحوبات المباشرة`, Pointer Arrow Lock). |

### 3-Track Draw Arena Semantic Colors
1. **Daily Draw Track (`$6,000` — Blue Straight Track)**:
   - Track Accent: `#3B82F6` (`text-blue-400`, `border-blue-500/40`, pointer arrow `#3B82F6`).
   - Geometry: Horizontal straight ribbon with `500+` ticket pool indicator.
2. **Weekly Draw Track (`$30,000` — Green U-Shaped Track)**:
   - Track Accent: `#10B981` (`text-emerald-400`, `border-emerald-500/40`, pointer arrow `#10B981`).
   - Geometry: Curved U-shaped ribbon (`حرف U`) with `4,000+` ticket pool indicator.
3. **Monthly Grand Draw Track (`$100,000` — Gold U-Shaped Track)**:
   - Track Accent: `#F59E0B` (`text-amber-400`, `border-amber-500/50`, pointer arrow `#F59E0B`).
   - Geometry: Extended multi-segment U-shaped golden ribbon (`حرف U طويل`) with `120,000` ticket pool indicator.

---

## 3. Typography Hierarchy
- **Arabic Font Family**: `Cairo`, `Tajawal`, sans-serif (weights `500`, `700`, `800`).
- **English Font Family**: `Plus Jakarta Sans`, `Inter`, sans-serif.
- **Monospace Font Family (Timers & Ticket Serials)**: `JetBrains Mono`, monospace (`tabular-nums`, `dir="ltr"`).
- **Scale**:
  - **Hero Hook Headline**: `clamp(1.5rem, 2.8vw, 2.5rem)`, `font-black`, `leading-tight`.
  - **Hero Supporting Hook**: `clamp(0.95rem, 1.2vw, 1.125rem)`, `text-content-secondary`, `leading-relaxed`.
  - **Section Kicker (Borderless, Icon-Free Badge)**: `text-xs font-bold uppercase tracking-wider text-primary bg-transparent border-0 p-0`.
  - **Track Ticket Serial Node**: `text-[11px] font-mono font-bold tabular-nums`.

---

## 4. Component Tokens & Layout Rules
- **Hero Stage Above-the-Fold (`100dvh` budget)**:
  - Accounts for sticky header height (`min-h-[calc(100dvh-7rem)]`), displaying the KNZiN Hook, the 3 Cash Draw Timers (`$100k`, `$30k`, `$6k`), the 10-minute Pre-Draw pulse CTA, and the Hall of Fame (`صالة الشرف`).
- **Card Grid**:
  - 3 cards per row on desktop (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`) with "Show More / Collapse All" when a section exceeds 3 items on secondary lists.
- **Tap Targets**:
  - Minimum `44x44px` (`min-h-11` / `min-h-12`) on all buttons, track tier selectors, and the 5 mobile bottom navigation tabs (`الرئيسية`, `السحوبات`, `دوراتي`, `الإشعارات`, `حسابي`).

---

## 5. RTL/LTR CSS Logical Properties
- **Strict Bidirectional Compliance**:
  - Use `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, and `text-end` exclusively.
  - Zero physical directional utilities (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`) in any modified or created component.
  - Ticket serials (`#KNZ-26-D821`, `#KNZ-ADM-0042`), wallet USD balances (`$0.00`), and countdown timers (`00:09:45`) always render with `dir="ltr"` and `tabular-nums` so characters never invert in Arabic (`RTL`).

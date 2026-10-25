# 04 — Design Brief & Visual Tokens (`04-DESIGN_BRIEF.md`): Sovereign Financial, Commercial & Website Analytics Suite (`030-financial-and-platform-analytics`)

## 1. Design Aesthetic & Mood

The **KNZiN Financial & Platform Analytics Suite (`/[locale]/admin/analytics`)** follows KNZiN's dual-theme (`MASTER.md` Obsidian Dark & Clean Light Mode) financial-command aesthetic paired with the executive visual clarity of the Hadonco `website-analytics` blueprint:
- **Executive Financial Command**: High-contrast tabular numbers (`font-mono tabular-nums`), unmistakable clickable segmented filter tabs, and clear separation between **Financial & Revenue KPIs** (Top Row) and **Live Traffic & Engagement Intelligence** (Second Row & Matrices).
- **Unmistakable Clickable Filter Tabs**: Every interactive period selector (`24h`, `7d`, `15d`, `30d`, `This Month`, `Last Month`, `Select Month`, `All Time`) and chart mode switcher (`Financial Revenue ($)` vs. `Visitors & Pageviews`) uses a segmented pill track (`bg-surface-secondary p-1 rounded-xl border border-border-subtle`) with a high-contrast active fill (`bg-primary text-slate-950 font-extrabold shadow-xs`) so administrators immediately recognize clickable filter tabs versus static analytics cards.

---

## 2. The 60-30-10 Color Rule & Semantic Tokens

| Proportion | Role | Token / Utility Class | Hex Equivalent (Dark / Light) |
| :--- | :--- | :--- | :--- |
| **60% Dominant Canvas** | Page background & outer workspace | `bg-app-bg text-content-primary` | `#000000` (Dark) / `#F8FAFC` (Light) |
| **30% Structural Surface** | Analytics cards, tables, chart housing, filter bars | `bg-surface` / `bg-surface-card` / `bg-surface-secondary` / `border-border-subtle` | `#0A0D14` & `#121622` (Dark) / `#FFFFFF` & `#F1F5F9` (Light) |
| **10% Focal Accent & CTAs** | Active filter tab fill, primary chart line, rank `#1` gold crown | `bg-primary text-slate-950`, `text-primary`, `border-primary` | `#F59E0B` (Amber Gold) |
| **Semantic: Net Profit & Live Pulse** | Net Platform Profit (`60%/100%`), Positive `%` Delta, Live Visitor Beacon | `text-emerald-400`, `bg-emerald-500` | `#10B981` / `#34D399` |
| **Semantic: Promoter Expense (40%)** | Distributed `40%` Commissions, Pending Balance | `text-amber-400`, `bg-amber-500` | `#FBBF24` / `#F59E0B` |
| **Semantic: Alert / Negative Delta** | Negative period delta, Error retry banner | `text-rose-400`, `bg-rose-500` | `#F43F5E` |

---

## 3. Typography Hierarchy & Scale

- **Primary Font Stack**: Unified **Tajawal** (`var(--font-tajawal), sans-serif`) across both Arabic (`/ar`) and English (`/en`) for headings, labels, and tables.
- **Monospace Numerical Stack**: `font-mono tabular-nums` wrapped in `<bdi dir="ltr">` for all USD currency values (`$10,450.00`), ticket serials (`#KNZ-ADM-0001`), percentages (`+18.4%`), and ISO dates (`2026-10-24`).
- **Fluid Sizing Scale**:
  - **Page Title (`h1`)**: `text-2xl sm:text-3xl font-extrabold tracking-tight`
  - **Section Header (`h2`)**: `text-base sm:text-lg font-extrabold`
  - **KPI Primary Value**: `text-2xl sm:text-3xl font-extrabold font-mono tabular-nums`
  - **Filter Tab / Table Header**: `text-xs font-bold`
  - **Metadata & Sub-labels**: `text-[11px] text-content-secondary`

---

## 4. Component Tokens & Interactive Affordances

- **Card Radii & Borders**: `rounded-2xl border border-border-subtle bg-surface-card p-5 sm:p-6 shadow-xs`.
- **Touch Target Minimum**: All period filter tabs, chart mode buttons, month selector dropdowns, and pagination/expand buttons enforce `min-h-11` ($\ge 44\text{px}$) and `cursor-pointer`.
- **Interactive SVG Area Chart (`h-[280px]`)**:
  - Uses cubic Bézier smoothing (`C` control points) with a `<linearGradient>` fill fading from `rgba(245, 158, 11, 0.32)` at the top to `rgba(245, 158, 11, 0.0)` at the baseline (`#10B981` emerald gradient for Net Profit / Secondary curve).
  - Hovering any data column renders a vertical dashed crosshair line, highlighted data node circles, and a high-contrast floating tooltip (`bg-surface border border-border-subtle shadow-2xl rounded-xl p-3`) clamped within viewport bounds.
- **Data Table Cell Truncation**: Long course titles, draw titles, and emails use `max-w-[180px] sm:max-w-[220px] truncate` with `title={fullText}` tooltip attributes so tables never overflow horizontally on desktop and collapse cleanly into stacked cards on mobile (`md:hidden` / `hidden md:block`).

---

## 5. RTL/LTR CSS Logical Properties Invariant (`/rtl-logical-guard`)

1. **100% Logical Spacing & Alignment**:
   - Strictly use `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s`, `border-e`, `text-start`, and `text-end`.
   - Zero physical directional utilities (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`).
2. **Bidirectional Number & Currency Isolation**:
   - Every USD figure (`$1,250.00`), percentage delta (`+14.2%`), ticket serial (`#KNZ-...`), and date string is wrapped in `<bdi dir="ltr">` so RTL Arabic layout never reverses minus signs, currency symbols, or serial prefixes.

# 04 — Design Brief & Visual Tokens (`04-DESIGN_BRIEF.md`): Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

## 1. Design Aesthetic & Mood

- **Aesthetic Direction**: High-Trust Financial Micro-Learning & Programmatic Exchange (`Polymarket / Kalshi` Precision Obsidian Dark & Crisp Light Surfaces governed by `MASTER.md` & `DESIGN.md`).
- **Non-Negotiable `MASTER.md` Visual Laws**:
  1. **Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)**: Active filter indicators below the search bar render as pure borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0 font-bold`) with zero pill borders or decorative leading icons.
  2. **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: Zero same-hue tinted backgrounds (`bg-primary/10 text-primary`, `bg-blue-500/10 text-blue-400`, `bg-amber-500/10 text-amber-400` are strictly **BANNED**). Idle controls sit on neutral `bg-surface` / `bg-surface-secondary`; active controls use solid high-contrast `bg-primary hover:bg-primary-hover text-white font-bold`.
  3. **Zero Glassmorphism in Catalog (`CourseCategoryFiltrationInvariants.test.ts`)**: Zero `backdrop-blur` classes inside `CatalogClientView.tsx` or `CatalogFilterControl.tsx`; all surfaces use solid opaque tokens (`bg-surface`, `bg-surface-secondary`, `bg-surface-elevated`).

---

## 2. The 60-30-10 Color Rule & Semantic Tokens

| Proportion | Role | Token / Utility Class | Hex Equivalent (Dark / Light) |
| :--- | :--- | :--- | :--- |
| **60% Dominant Background** | Root page canvas & catalog section background (`bg-background` / `bg-app-bg`) | `bg-app-bg text-content-primary` | `#000000` (Dark) / `#F8FAFC` (Light) |
| **30% Structural Surface** | Search bar, idle Funnel trigger, desktop popover, mobile bottom sheet, idle category tabs (`bg-card`, `bg-muted`) | `bg-surface` / `bg-surface-secondary` / `bg-surface-elevated` + `border-border-subtle` | `#0A0D14`, `#121622`, `#161C28` (Dark) / `#FFFFFF`, `#F1F5F9` (Light) |
| **10% Accent CTA** | Active Funnel trigger button, selected Sort/Filter row, active sliding Category Pill, Reset CTA (`bg-primary`) | `bg-primary hover:bg-primary-hover text-white` | `#3B82F6` (Dark) / `#2563EB` (Light) |
| **Semantic: Success** | Free course inline label & promotional bundle value text | `text-emerald-400` | `#10B981` |
| **Semantic: Warning / Gold** | Promotional ticket count on `CourseCard` | `text-brand-gold` / `text-amber-400` | `#FBBF24` |
| **Semantic: Error** | Catalog fetch error icon | `text-danger` | `#EF4444` |

---

## 3. Typography Hierarchy & Scale

- **Primary UI Font Family**: **Tajawal** (`var(--font-tajawal), sans-serif`) across Arabic (`RTL`) and English (`LTR`).
- **Numeric & Price Font Family**: `font-mono tabular-nums` wrapped in `<bdi dir="ltr">` for USD prices, category tab counters, saved-course counters, and purchase counts.
- **Component Type Scale**:
  - **Catalog Section Heading (`h2`)**: `text-2xl font-bold text-content-primary`
  - **Search Input & Funnel Button Label**: `text-xs sm:text-sm font-bold` (`Funnel` trigger) / `font-medium` (`Search` input)
  - **Popover / Bottom Sheet Section Header (`Sort By` / `Quick Filter`)**: `text-[11px] font-extrabold uppercase tracking-wider text-content-muted`
  - **Sort & Quick-Filter Option Rows**: `text-xs sm:text-sm font-bold` (selected) / `font-semibold` (unselected)
  - **Active Filter Summary Row**: `text-xs font-semibold text-content-secondary` with `font-bold text-content-primary` active value and `text-primary hover:underline font-bold` Reset action

---

## 4. Component Tokens & Interactive Ergonomics

- **Unified Row 1 (`Search + Funnel`)**:
  - Wrapper: `max-w-2xl mx-auto w-full space-y-2.5`
  - Input + Trigger Flex Row: `flex items-center gap-2.5`
  - Search Input: `flex-1 min-w-0 h-11 ps-10 pe-10 rounded-xl bg-surface border border-border-subtle focus:border-primary`
  - Funnel Trigger (`data-testid="catalog-funnel-trigger"`): `inline-flex items-center justify-center gap-2 h-11 min-h-[44px] min-w-[44px] px-3.5 sm:px-4 rounded-xl shrink-0 transition-colors cursor-pointer`:
    - *Idle*: `bg-surface hover:bg-surface-secondary text-content-primary border border-border-subtle`
    - *Active (`sortBy !== 'featured' || savedOnly`)*: `bg-primary hover:bg-primary-hover text-white border border-transparent shadow-xs`
    - Mobile ergonomics: Shows crisp Funnel icon + compact label (or active count indicator `tabular-nums` in `bg-white/20 text-white` when active, matching `catalog-filter-tab-all` counter styling) so the search bar retains generous typing width on `375px` screens.
- **Desktop Popover (`>= 768px`)**:
  - Radix `DropdownMenuContent` (`align="end"`, `w-72 rounded-2xl bg-surface-elevated border border-border-subtle p-2 shadow-xl`).
  - Each option row enforces `min-h-[40px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 cursor-pointer`.
- **Mobile Bottom Sheet (`< 768px`)**:
  - Vaul `DrawerContent` (`bg-surface-elevated border-t border-border-subtle rounded-t-2xl px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))]`).
  - Touch targets strictly `min-h-[44px]` (`min-h-11`) per `/muaz-skill` mobile ergonomics.

---

## 5. RTL/LTR CSS Logical Properties Invariant (`/rtl-logical-guard`)

1. **100% CSS Logical Properties**:
   - All spacing, alignment, and positioning in `CatalogFilterControl.tsx` and `CatalogClientView.tsx` strictly use `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, and `text-end`.
   - Zero physical directional utilities (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`).
2. **Bidirectional Isolation & Mirroring**:
   - In Arabic (`dir="rtl"`), the Search input naturally sits on the inline-start (right) and the Funnel button sits on the inline-end (left); in English (`dir="ltr"`), Search sits on the left and the Funnel button sits on the right—automatically via flex flow with zero duplicate markup.
   - Numeric counters (`savedCount`, `tab.count`, `courses.length`) use `tabular-nums` wrapped in `<bdi dir="ltr">` where combined with symbols so RTL punctuation never inverts.

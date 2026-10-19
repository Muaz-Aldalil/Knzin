# 04 — Design Brief & Visual Tokens (`029-draws-cards-belt-theme-and-db-ticker`)

## 1. Design Aesthetic & Mood

- **Archetype**: High-Trust Financial Micro-Learning & Programmatic Live Draw Exchange (`DESIGN.md` Unified Dual-Theme Precision).
- **Theme Behavior**:
  - **Public & Admin Page Surfaces (`DrawsArena.tsx`, `DrawCard.tsx`, `AdminMovingBeltStudio.tsx` outer/inner housing, `/admin/draws/[id]`)**: Fully responsive to **Light Mode** (`#f8fafc` / `#ffffff` / `#f1f5f9`) and **Dark Mode** (`#000000` / `#0a0d14` / `#121622`).
  - **Celebratory Winner Ticket Popup (`winner-3d-flip-card`)**: Intentionally persistent **Dark Matte (`#131726`)** in both Light Mode and Dark Mode with zero outer/cup glow shadows and zero inner radial gradients.

---

## 2. The 60-30-10 Color Rule (`Light Mode` & `Dark Mode`)

| Allocation | Token / Class | Light Mode Hex | Dark Mode Hex | Functional Role |
| :--- | :--- | :--- | :--- | :--- |
| **60% Dominant Background** | `bg-app-bg` (`--bg-app`) | `#f8fafc` (Crisp Alabaster) | `#000000` (Obsidian Canvas) | Root page canvas across `/[locale]/draws` and `/[locale]/admin/draws/[id]`. |
| **30% Structural Surface (Primary)** | `bg-surface` (`--surface-primary`) | `#ffffff` (Pure White) | `#0a0d14` / `#0b0e18` (Carbon Slate) | Outer container for `DrawCard.tsx`, `AdminMovingBeltStudio.tsx`, `DrawForm.tsx`, and `WinnerMetadataForm.tsx`. |
| **30% Structural Surface (Secondary)** | `bg-surface-secondary` (`--surface-secondary`) | `#f1f5f9` (Cool Slate) | `#121622` / `#131829` (Graphite Slate) | Tier switcher bar, studio control bar, conveyor housing (`bg-slate-100 dark:bg-[#0e101c]`), and `CountdownClock` wells. |
| **Flat Conveyor Ticket Surface** | `bg-white dark:bg-[#151828]` | `#ffffff` (`border-slate-200`) | `#151828` (`border-white/10`) | Flat matte ticket cards on the moving belt (zero radial gradient, zero bottom border). |
| **Dark Winner Popup Surface** | `bg-[#131726]` | `#131726` (`border-amber-400`) | `#131726` (`border-amber-400`) | Persistent dark 3D Winner Popup card across both Light and Dark modes. |
| **10% Focal Accent — Gold** | `text-amber-500` / `bg-amber-500` | `#d97706` / `#f59e0b` | `#fbbf24` / `#f59e0b` | Monthly `$100,000 USD` tier, active studio controls, trophy icon, and `#KNZ-...` winning serial. |
| **10% Focal Accent — Emerald** | `text-emerald-600` / `bg-emerald-600` | `#059669` | `#10b981` | Weekly `$30,000 USD` tier and live activity ticker pulse dot. |
| **10% Focal Accent — Royal Blue** | `bg-primary` / `text-blue-500` | `#2563eb` | `#3b82f6` | Daily `$6,000 USD` tier and primary `Browse Courses to Get Draw Tickets` CTA button. |
| **10% Focal Accent — Hourly** | `text-violet-500` / `border-violet-500/40` | `#7c3aed` | `#a78bfa` | Hourly `$100 USD` flash tier accent. |

---

## 3. Typography Hierarchy

- **Font Stack**:
  - **Display & UI Body**: `'Tajawal'` (`var(--font-tajawal)`), weights `500`, `700`, `800`, `900`.
  - **Monospace Numerals & Serials**: `font-mono tabular-nums` (`var(--font-geist-mono)`).
- **Type Scale**:
  - **Studio Header Title (`Live Programmatic Cash Draw $X,XXX USD`)**: `clamp(1.25rem, 2.2vw, 1.5rem)`, `font-black tracking-tight text-content-primary dark:text-white`.
  - **DrawCard Hero USD Valuation Badge (`$100,000` / `$30,000` / `$6,000` / `$100`)**: `1.5rem` (`24px`), `font-black font-mono tabular-nums text-amber-400`.
  - **DrawCard Title**: `1.25rem` (`20px`), `font-bold leading-snug line-clamp-2 text-content-primary`.
  - **DrawCard Description**: `0.875rem` (`14px`), `leading-relaxed line-clamp-2 text-content-secondary`.
  - **Winner Popup Serial (`#KNZ-...`)**: `1.875rem` (`30px`) to `2.25rem` (`36px`), `font-mono font-black tracking-wider text-amber-300 tabular-nums`.
  - **Winner Popup Prize Amount (`$X,XXX USD`)**: `1.5rem` (`24px`), `font-mono font-black text-white tabular-nums`.

---

## 4. Component Tokens & Visual Specifications

1. **Restored `DrawCard.tsx`**:
   - Outer Card: `rounded-2xl border border-border-subtle bg-surface overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between`.
   - Hero Image Header: `relative aspect-[16/10] w-full bg-surface-secondary overflow-hidden` with `<Image fill className="object-cover transition-transform duration-500 group-hover:scale-105" />` and `bg-gradient-to-t from-black/80 via-black/30 to-transparent`.
   - Valuation Overlay: `inline-flex items-center gap-2 bg-black/75 backdrop-blur-md border border-amber-500/40 px-3.5 py-1.5 rounded-xl shadow-lg`.
   - Primary CTA Button: `min-h-11 w-full py-3.5 px-4 rounded-xl font-bold text-sm bg-primary hover:bg-primary-hover text-white shadow-md`.
   - Footer Accordion: `<DrawTermsAccordion drawTitle={draw.title} />` separated by `border-t border-border-subtle`.
2. **Flat Belt Ticket Cards (`AdminMovingBeltStudio.tsx`)**:
   - Dimensions: `w-[136px] h-[128px] shrink-0 rounded-2xl border p-3 flex flex-col items-center justify-between select-none`.
   - Rest State: `bg-white dark:bg-[#151828] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white` (no `backgroundImage` radial glow, no bottom border accent).
   - Settled Winner State: `bg-amber-50 dark:bg-[#1e1b18] border-2 border-amber-500 dark:border-amber-400 scale-105 z-10`.
3. **Streamlined Dark Winner Popup (`winner-3d-flip-card`)**:
   - Container: `w-full max-w-md rounded-3xl border-2 border-amber-400 bg-[#131726] p-6 sm:p-8 text-center text-white shadow-2xl` (no glowing `rgba(245,158,11,...)` outer shadow, no inner radial gradient).
   - Trophy Well: `mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/50 bg-amber-500/15` (no glowing shadow).
   - Contents: Trophy icon + Winning Serial (`#KNZ-...`) + Cash Prize (`$X,XXX USD`) + `Close & View Table` button (`min-h-11 w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black`).

---

## 5. RTL / LTR CSS Logical Properties

- All spacing, alignment, and positioning across `ActivityTicker.tsx`, `DrawCard.tsx`, `DrawsArena.tsx`, `AdminMovingBeltStudio.tsx`, `DrawForm.tsx`, and `WinnerMetadataForm.tsx` strictly use CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`).
- The moving belt track (`data-testid="moving-belt-track"`) preserves `dir="ltr"` and `flex-row-reverse` so physical Left-to-Right (`→`) conveyor kinematics remain identical across `/ar/draws` and `/en/draws`.

# Design Brief & Visual Tokens: 038-fullstack-performance-optimization

## 1. Design Aesthetic & Mood (Zero-Regression Visual Lock)
- **Archetype**: High-Trust Financial Micro-Learning & Programmatic Live Draw Exchange (`Polymarket / Kalshi` Precision Dark Aesthetic, governed by `MASTER.md` and `DESIGN.md`).
- **Performance Visual Mandate**: **100% Zero Visual Drift.** Every visual component, route layout, color token, typography weight, and interactive transition remains identical in appearance while eliminating layout shifts (`CLS <= 0.05`), solid-black image frame flashes, and full-page blank loading flashes during tab/period transitions.
- **Density & Motion**: Information-rich financial clarity (`7/10` density) paired with GPU-only `transform` and `opacity` animations (`translate3d`, `will-change-transform`) so live tickers, Moving Belt spins, and sliding Admin tabs sustain `60fps` without triggering layout reflow or paint thrashing on mid-range mobile devices.

---

## 2. The 60-30-10 Color Rule & Surface Architecture

All tokens map directly to `frontend/src/app/globals.css` with zero new color drift:

| Share & Role | CSS Variable / Tailwind Token | Dark Mode (Default) | Light Mode | Functional Usage |
| :--- | :--- | :--- | :--- | :--- |
| **60% Dominant Background** | `--bg-app` (`bg-app-bg`)<br>`--surface-primary` (`bg-surface`) | `#000000` (Canvas)<br>`#0a0d14` (Card) | `#f8fafc`<br>`#ffffff` | Root viewport canvas, primary course cards, draw track containers, admin analytics panels |
| **30% Structural Surface** | `--surface-secondary` (`bg-surface-secondary`)<br>`--surface-elevated` (`bg-surface-elevated`)<br>`--border-subtle` (`border-border-subtle`)<br>`--text-primary` / `--text-secondary` | `#121622`<br>`#161c28`<br>`#18202d`<br>`#f8fafc` / `#94a3b8` | `#f1f5f9`<br>`#ffffff`<br>`#e2e8f0`<br>`#0b1e3a` / `#475569` | Shimmer loading skeletons, lazy-loaded modal surfaces, hairline `1px` dividers, table headers, primary & muted copy |
| **10% Accent CTA & Draw Tracks** | **Primary / Daily Blue**: `bg-primary` / `text-blue-400`<br>**Weekly / Profit Emerald**: `bg-emerald-600` / `text-emerald-400`<br>**Monthly / Serial Gold**: `bg-amber-500` / `text-amber-400` | `#3b82f6`<br>`#10b981`<br>`#fbbf24` | `#2563eb`<br>`#059669`<br>`#d97706` | Solid high-contrast CTAs, 3-Track Draw Ribbons (`$6k` Blue, `$30k` Emerald, `$100k` Gold), `40%`/`60%` financial KPIs |
| **Semantic Status Tokens** | **Success**: `text-emerald-400`<br>**Warning**: `text-amber-400`<br>**Error**: `text-rose-400` | `#34d399`<br>`#fbbf24`<br>`#fb7185` | `#059669`<br>`#d97706`<br>`#e11d48` | Inline error alerts, `6px` status dots, live countdown urgency rings (`ring-amber-400/80`) |

### Non-Negotiable Visual Guardrails (`MASTER.md` Laws 1 & 2)
- **Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)**: All kickers, counters, and metadata remain pure borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0 font-bold`).
- **Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: Zero same-hue background + foreground tint pairs (`bg-primary/10 text-primary`, `bg-emerald-500/10 text-emerald-400`, `bg-amber-500/10 text-amber-400` remain strictly banned).

---

## 3. Typography Hierarchy & Font Loading Performance
- **Display & Body Font**: `'Tajawal'` (`var(--font-tajawal)`, weights `400`, `500`, `700`, `800`) loaded via `next/font/google` with `display: 'swap'` and self-hosted font preloading so text paints immediately without FOIT (Flash of Invisible Text).
- **Monospace Financial & Timer Stack**: `font-mono tabular-nums` ensuring zero horizontal digit jitter on second-by-second draw countdowns (`DD:HH:MM:SS`), USD valuations (`$100,000`, `$30,000`, `$6,000`, `$10.00`, `$2.00`), and `#KNZ-26-XXXX-YYYY` ticket serials.
- **Fluid Sizing Scale**:
  - **Hero Headline**: `clamp(1.25rem, 2.2vw, 1.875rem)` (`font-extrabold leading-snug`)
  - **Hero Subtitle**: `clamp(0.875rem, 1.4vw, 1.05rem)` (`font-medium leading-relaxed`)
  - **Draw Valuation**: `clamp(1.5rem, 2.5vw, 2.25rem)` (`font-black font-mono tabular-nums`)
  - **Section Headers**: `clamp(1.125rem, 1.8vw, 1.375rem)` (`font-extrabold tracking-tight`)
  - **Card Titles**: `0.9375rem`–`1rem` (`font-bold line-clamp-2`)

---

## 4. Component Performance Tokens & Skeleton Standards
- **Touch Ergonomics**: Every interactive button, filter pill, modality switch, and drawer trigger enforces `min-h-11` (`>= 44x44px`) and `touch-manipulation` to eliminate mobile tap delay.
- **Aspect-Ratio Reservation (Zero-CLS Imagery)**: Course covers, prize photos, and lazy-loaded drawer placeholders reserve intrinsic dimensions (`aspect-video` / fixed container heights + `bg-surface-secondary`) with `decoding="async"` so fast-cached `/storage/*` images paint cleanly without shifting surrounding cards.
- **Non-Blocking Dynamic Overlay Fallbacks**: Dynamically imported modals and drawers (`SearchCommandDialog`, `NotificationDrawer`, `TicketLedgerDrawer`, `CheckoutBottomSheet`, `MobileNavSheet`, `MobileMoreDrawer`, `MobileSettingsDrawer`, `InstallPwaModal`) mount only when triggered, keeping the initial DOM small and main-thread hydration fast (`INP <= 150ms`).
- **Radix Closed-Overlay Pointer Hygiene**: Preserve `globals.css` overlay-scoped `[data-state="closed"] { pointer-events: none; }` rules so lazy-loaded dialogs never block underlying taps when closed.

---

## 5. RTL/LTR CSS Logical Properties Contract
- **100% Logical Spacing & Positioning**: Strictly enforce `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `rounded-s-*`, and `rounded-e-*` across any touched skeleton, lazy wrapper, or UI component—physical directional utilities (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`) are forbidden.
- **Bidirectional Numeric Isolation**: Wrap every USD price, countdown timer, ISO date (`YYYY-MM-DD`), percentage, and `#KNZ-...` ticket serial inside `<bdi dir="ltr" className="font-mono tabular-nums">...</bdi>` to guarantee clean Arabic (`RTL`) and English (`LTR`) rendering.

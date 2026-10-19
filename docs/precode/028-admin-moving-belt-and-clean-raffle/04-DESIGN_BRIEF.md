# 04 — Design Brief & Visual Tokens (`028-admin-moving-belt-and-clean-raffle`)

## 1. Design Aesthetic & Mood

- **Archetype**: High-Trust Financial Micro-Learning & Broadcast Conveyor Draw Studio (`Polymarket` Precision Dark Aesthetic + `KeyDrop` / `moving belt.mp4` Conveyor Belt Physics).
- **Core Visual Mandates**:
  1. **1:1 Moving Belt Visual Parity with `moving belt.mp4`**:
     - Dark slate track bar (`#0e101c` / `bg-surface`) with edge vignette masking (`mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent)`).
     - Uniform dark matte ticket cards (`w-[136px] h-[128px] rounded-xl bg-[#151828] border border-white/10`) with **varied inner radial color glows** (`Royal Blue #3b82f6`, `Violet Purple #8b5cf6`, `Emerald #10b981`, `Crimson #f43f5e`, `Amber Gold #f59e0b`).
     - Each card on the belt contains **ONLY**:
       - **Center**: KNZiN Ticket Emblem/Icon.
       - **Bottom**: Bold monospace `#KNZ-...` Ticket Serial (`#KNZ-••••` before clicking Start).
  2. **3D Flipping Celebratory Winner Card Overlay + Confetti Sprinkles**:
     - When the belt stops dead-center on the winning ticket under the fixed needle (`▼` / `▲`), celebratory sprinkles burst across the screen and a large Celebratory Winner Card zooms from the center of the belt and **3D-flips (`rotateY(0deg -> 720deg)`)** into the center of the viewport with an intense Gold/Tier halo glow.
  3. **Zero-Clutter Public Raffle Arena**:
     - Regular users see only 3 sleek, photo-free Cash Prize Cards (`$100,000` Gold, `$30,000` Green, `$6,000` Blue) and the Last 10 Cash Draw Winners table.

---

## 2. The 60-30-10 Color Rule & Surface Tokens

| Share | Role | Token / Class | Hex (Dark / Light) | Usage in `028` |
| :--- | :--- | :--- | :--- | :--- |
| **60% Dominant** | App Canvas | `bg-app-bg` (`--bg-app`) | `#000000` / `#f8fafc` | Page backdrop behind `/[locale]/raffle` |
| **30% Structural** | Primary & Track Surfaces | `bg-surface` / `bg-surface-secondary` | `#0a0d14` & `#121622` | Moving Belt outer housing, 3 Sleek Cash Prize Cards, and Last 10 Winners table |
| **10% Accent** | Tier & Interactive Highlights | `text-amber-400`, `text-emerald-400`, `text-blue-400`, `bg-primary` | `#fbbf24`, `#10b981`, `#3b82f6`, `#1877f2` | Monthly (`$100K` Gold), Weekly (`$30K` Green), Daily (`$6K` Blue), center laser needle, and 3D Winner Card halo |

### Belt Card Inner Radial Glow Palette (`moving belt.mp4` Match)
1. **Royal Blue Glow**: `radial-gradient(circle at 50% 75%, rgba(59,130,246,0.32), transparent 70%)` + `border-b-2 border-b-blue-500/70`
2. **Violet Purple Glow**: `radial-gradient(circle at 50% 75%, rgba(139,92,246,0.32), transparent 70%)` + `border-b-2 border-b-violet-500/70`
3. **Emerald Green Glow**: `radial-gradient(circle at 50% 75%, rgba(16,185,129,0.32), transparent 70%)` + `border-b-2 border-b-emerald-500/70`
4. **Crimson Rose Glow**: `radial-gradient(circle at 50% 75%, rgba(244,63,94,0.32), transparent 70%)` + `border-b-2 border-b-rose-500/70`
5. **Luxury Gold Glow (Rare / Winning Card)**: `radial-gradient(circle at 50% 75%, rgba(245,158,11,0.42), transparent 72%)` + `border-b-2 border-b-amber-400`

---

## 3. Typography Hierarchy

- **Font Family**: `'Tajawal'` (`--font-tajawal`) for Arabic and English UI copy; `font-mono tabular-nums` for all `#KNZ-...` serials, USD prize figures, spin timeout seconds, and countdown timers.
- **Scale**:
  - **Sleek Cash Prize Valuation (`$100,000 USD` / `$30,000 USD` / `$6,000 USD`)**: `clamp(2rem, 3.5vw, 2.75rem)`, `font-black font-mono tabular-nums tracking-tight`.
  - **3D Winner Card Serial (`#KNZ-...`)**: `clamp(1.35rem, 2.5vw, 1.875rem)`, `font-black font-mono tabular-nums text-amber-300`.
  - **Moving Belt Card Serial (`#KNZ-...` / `#KNZ-••••`)**: `0.75rem` (`12px`), `font-extrabold font-mono tabular-nums text-white tracking-wider`.

---

## 4. Component Tokens & Interactive Ergonomics

- **Touch Targets**: All buttons (`Start Live Draw`, Tier Switcher tabs, Timeout presets `8s/12s/15s/20s`, Audio Mute toggle, Course Entry CTAs) enforce `min-h-11` (`>= 44x44px`).
- **Badge & Contrast Discipline (`MASTER.md`)**:
  - Strictly enforces `NO-TEXT-BADGES`, `NO-BADGE-ICONS`, and `NO-MONOCHROME-TINT-SOUP`.
  - Action buttons use solid high-contrast fills (`bg-primary text-white`, `bg-amber-500 text-slate-950`, `bg-emerald-600 text-white`).

---

## 5. RTL/LTR CSS Logical Properties

- **100% Logical Spacing**: All layout spacing uses `ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `inset-x-*`, and `text-start` / `text-end`.
- **Directional Isolation (`dir="ltr"` & `<bdi dir="ltr">`)**:
  - The horizontal Moving Belt viewport explicitly sets `dir="ltr"` so the Left-to-Right (`→`) conveyor physics and pixel offset calculations (`translate3d`) behave identically in both `/ar/raffle` (`RTL`) and `/en/raffle` (`LTR`).
  - Every `#KNZ-...` serial number, `$` USD valuation, date, and timer is wrapped in `<bdi dir="ltr">`.

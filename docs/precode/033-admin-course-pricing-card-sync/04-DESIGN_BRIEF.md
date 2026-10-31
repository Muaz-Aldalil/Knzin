# 04 — Design Brief & Visual Tokens (`04-DESIGN_BRIEF.md`): Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

## 1. Design Aesthetic & Mood

- **Aesthetic Direction**: Executive FinTech & EdTech Trust (`MASTER.md` Obsidian Dark & Clean Light Surface Hierarchy).
- **Visual Preservation Lock (`Do-Not-Remove`)**:
  - `CourseCard.tsx` retains 100% of its existing layout: top social-proof purchase count (`Purchased 2,397+ times`), gold ticket pill (`12 Ticket`), Bookmark & Share icon buttons, thumbnail + title + parts count subtitle, description, divider line, price tag row, green promotional badge, and the 2-column bottom action buttons (`Part ($X.XX)` and `Buy Bundle ($X.XX)`).

---

## 2. The 60-30-10 Color Rule & Semantic Tokens

| Proportion | Role | Token / Utility Class | Hex Equivalent (Dark / Light) |
| :--- | :--- | :--- | :--- |
| **60% Dominant Background** | Page canvas (`bg-background` / `bg-app-bg`) | `bg-app-bg text-content-primary` | `#0B0F19` (Dark) / `#F8FAFC` (Light) |
| **30% Structural Surface** | Course card, Admin form card, Part button (`bg-card`, `bg-muted`) | `bg-surface` / `bg-surface-secondary` / `bg-surface-card` | `#111827` (Dark) / `#FFFFFF` & `#F1F5F9` (Light) |
| **10% Accent CTA** | Primary `Buy Bundle ($13.00)` & Admin `Save Changes` CTA (`bg-primary`) | `bg-primary hover:bg-primary-hover text-white` | `#2563EB` (Primary Blue) / `#F59E0B` (Gold Ticket Accent) |
| **Semantic: Success / Promo Value** | Green promotional value badge on `CourseCard` | `text-emerald-400 font-semibold` | `#10B981` |
| **Semantic: Warning / Tickets** | Ticket count badge & input | `text-amber-400` / `text-brand-gold` | `#FBBF24` |
| **Semantic: Error / Validation** | Invalid Original Price input border & helper alert | `border-rose-500 text-rose-400` | `#F43F5E` |

---

## 3. Typography Hierarchy & Scale

- **UI & Heading Font**: **Tajawal** (`var(--font-tajawal), sans-serif`) for all Arabic and English labels, titles, and CTA buttons.
- **Monospace Numerical Figures**: `font-mono tabular-nums` wrapped in `<bdi dir="ltr">` for all USD prices (`$13.00`, `$17.00`, `$2.17`).
- **Sizing Scale on `CourseCard.tsx`**:
  - **Course Title (`h3`)**: `text-base font-bold text-content-primary leading-snug`
  - **Current Bundle Price**: `text-lg font-extrabold text-content-primary font-mono tabular-nums`
  - **Struck-Through Original Price**: `text-xs text-content-muted line-through font-mono tabular-nums`
  - **Green Promotional Badge**: `text-[11px] font-semibold text-emerald-400`
  - **Bottom Dual Action Buttons**: `text-xs font-bold` (`Buy Bundle`) and `text-xs font-semibold tabular-nums` (`Part ($2.17)`)

---

## 4. Component Tokens & Interactive Ergonomics

- **Card Border & Radius**: `rounded-xl` / `rounded-2xl` with `border border-border-subtle bg-surface shadow-xs`.
- **Touch Targets**: All interactive buttons (`Part ($2.17)`, `Buy Bundle ($13.00)`, Bookmark, Share, `Save Changes`) maintain comfortable tap targets (`min-h-[40px]` / `min-h-[44px]`) and `cursor-pointer`.

---

## 5. RTL/LTR CSS Logical Properties Invariant (`/rtl-logical-guard`)

1. **100% Logical Properties**:
   - Strictly enforce `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, and `text-end`.
   - Zero physical directional classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`).
2. **Bidirectional Price Isolation**:
   - All formatted USD amounts (`$13.00`, `$17.00`, `$2.17`) are rendered with `<bdi dir="ltr">` or `formatUsd()` so currency symbols never flip in RTL (`/ar`).

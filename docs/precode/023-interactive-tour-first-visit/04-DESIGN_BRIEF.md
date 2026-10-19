# 04 — Design Brief & Visual Tokens: Make the Interactive Tour First-Visit Only (`023-interactive-tour-first-visit`)

> **Companion Global Lock**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)
> **Enforced Skill Governance**: `/impeccable`, `/muaz-skill`, `/taste-design`, `/shadcn-ui`, `/rtl-logical-guard`

---

## 1. Design Aesthetic & Modal Footer Cleanup
Feature `023-interactive-tour-first-visit` preserves KNZiN's existing `HowItWorksModal.tsx` visual design (header, 3 step cards with `BookOpen`, `Ticket`, and `ShieldCheck` icons, and bilingual RTL/LTR layout) while cleanly removing the **Start Interactive Tour** button from the modal footer:
- **Modal Footer Layout (`HowItWorksModal.tsx`)**:
  - Retains the clean top-bordered footer container (`mt-6 pt-4 border-t border-border-subtle flex items-center justify-end`).
  - Keeps only the Close button (`min-h-11 rounded-xl font-bold px-6`), removing `data-testid="how-it-works-start-tour"`.

---

## 2. The 60-30-10 Color Rule

| Ratio | Architectural Role | CSS Variable / Token | Light Mode Hex | Dark Mode (AMOLED) Hex |
|---|---|---|---|---|
| **60% Dominant Canvas** | Modal Overlay Backdrop & Storefront Canvas | `--bg-app` (`bg-app-bg`) | `#f8fafc` | `#000000` |
| **30% Structural Surface** | `HowItWorksModal` Dialog Surface & 3 Step Cards (`bg-surface` / `bg-surface-secondary`) | `--surface-primary` / `--surface-secondary` | `#ffffff` / `#f1f5f9` | `#0a0d14` / `#121622` |
| **10% Primary Accent & CTA** | Step 1 Icon Accent (`text-primary`) & Step 2 Gold Accent (`text-brand-gold`) | `--color-primary` / `--color-brand-gold` | `#1877f2` / `#f5b301` | `#1877f2` / `#f5b301` |
| **Semantic Statuses** | Step 3 SHA-256 Verification Accent (`text-emerald-500`) | `--color-success` | `#10b981` | `#10b981` |

---

## 3. Typography Hierarchy
- **Primary Arabic & UI Font (`--font-sans`)**: `'Tajawal', system-ui, -apple-system, sans-serif` (weights `400`, `500`, `700`, `800`).
- **Monospace / Tabular Numerals (`font-mono tabular-nums`)**: Used for `$2`, `$10`, `12` tickets, `40%` commission, and `SHA-256` references inside the 4 explanatory steps.
- **Typographic Scale**:
  - Modal Title: `text-xl sm:text-2xl font-extrabold text-content-primary`
  - Step Card Title: `text-base font-extrabold text-content-primary`
  - Step Card Description: `text-xs sm:text-sm text-content-secondary leading-relaxed`

---

## 4. RTL/LTR CSS Logical Properties Mandate
`HowItWorksModal.tsx` must pass `/rtl-logical-guard` with **0 physical directional classes** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`).

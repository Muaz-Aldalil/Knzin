# 04 — Design Brief & Visual Tokens: Fix Notification Preference Persistence & Enforce User Consent (`024-notification-preferences-and-consent`)

> **Companion Global Lock**: [MASTER.md](file:///d:/Work%20Projects/Knzin%20Project/MASTER.md) | [DESIGN.md](file:///d:/Work%20Projects/Knzin%20Project/DESIGN.md)
> **Enforced Skill Governance**: `/impeccable`, `/muaz-skill`, `/taste-design`, `/shadcn-ui`, `/rtl-logical-guard`

---

## 1. Design Aesthetic & Preference Switch Ergonomics
Feature `024-notification-preferences-and-consent` preserves the established layout and styling of `NotificationPreferencesModal.tsx` while ensuring accurate switch states (`aria-checked="true"` vs. `aria-checked="false"`), honest save error feedback, and accurate informational copy:

- **Switch Visual States (`NotificationPreferencesModal.tsx`)**:
  - **Enabled (`checked === true`)**: `bg-primary` (`#1877f2`) track with thumb translated to the end edge (`ltr:translate-x-5 rtl:-translate-x-5`).
  - **Disabled (`checked === false`)**: `bg-border-subtle` track with thumb anchored at the start edge (`ltr:translate-x-0.5 rtl:-translate-x-0.5`).
- **Updated Mandatory Notice Copy (Option `13A` & `13C`)**:
  - Replaces the misleading statement that live draw stream alerts cannot be disabled with accurate bilingual copy stating that essential transactional notifications (order receipts, ticket issuances, winner verification, and account security alerts) remain active to protect user entitlements.

---

## 2. The 60-30-10 Color Rule

| Ratio | Architectural Role | CSS Variable / Token | Light Mode Hex | Dark Mode (AMOLED) Hex |
|---|---|---|---|---|
| **60% Dominant Canvas** | Modal Overlay Backdrop | `--bg-app` (`bg-app-bg`) | `#f8fafc` | `#000000` |
| **30% Structural Surface** | `NotificationPreferencesModal` Surface (`bg-surface`) & Category Cards (`bg-surface-secondary/50`) | `--surface-primary` / `--surface-secondary` | `#ffffff` / `#f1f5f9` | `#0a0d14` / `#121622` |
| **10% Primary Accent & CTA** | Active Switch Track (`bg-primary`) & Save Button (`bg-primary text-white`) | `--color-primary` / `--color-brand-gold` | `#1877f2` / `#f5b301` | `#1877f2` / `#f5b301` |
| **Semantic Statuses** | Save Confirmation Toast (`#10b981`) & Save Failure Toast (`#ef4444`) | `--color-success` / `--destructive` | `#10b981` / `#ef4444` | `#10b981` / `#f87171` |

---

## 3. Typography Hierarchy
- **Primary Arabic & UI Font (`--font-sans`)**: `'Tajawal', system-ui, -apple-system, sans-serif` (weights `400`, `500`, `700`, `800`).
- **Monospace / Tabular Numerals (`font-mono tabular-nums`)**: Used for numeric counts inside `NotificationDrawer.tsx`.
- **Typographic Scale**:
  - Modal Title: `text-lg font-extrabold text-content-primary`
  - Category Title: `text-sm font-bold text-content-primary`
  - Category Description & Footer Notice: `text-xs text-content-secondary leading-relaxed`

---

## 4. RTL/LTR CSS Logical Properties Mandate
`NotificationPreferencesModal.tsx` and `NotificationDrawer.tsx` must pass `/rtl-logical-guard` with **0 physical directional classes** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`).

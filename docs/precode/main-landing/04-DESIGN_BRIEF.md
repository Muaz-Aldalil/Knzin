# 04 - Design Brief & Visual Tokens (DESIGN_BRIEF.md)
**Feature / Scope:** Main Landing Page Visual System, Aesthetic Hierarchy & Bidirectional Tokens (`http://localhost:3000/ar`)  
**Design System Name:** Mesopotamian Prestige (Modern Institutional Fintech + Gulf Luxury Glassmorphism)  
**Stitch MCP Project ID:** `625893568630740729`  
**Stitch MCP Design System Asset:** `assets/0f8ba92367bf4574adced547ff1b78df`  
**Status:** APPROVED / IMPLEMENTED  
**Date:** 2026-10-11  

---

## 1. Design Aesthetic & Mood Statement

The **Mesopotamian Prestige** aesthetic resolves the fundamental design tension of the KNZiN platform: balancing the solemn authority of accredited vocational education with the celebratory thrill of lawful promotional sweepstakes, grounded in modern Iraqi digital commerce.

* **Atmosphere:** Deep Mesopotamian midnight twilight, illuminated by ambient cyan/indigo gradients and precision gold hairline accents.
* **Surface Feel:** Multi-layered glassmorphism with high optical clarity (`backdrop-blur-xl`), 1px structural hairline borders (`#1e3656`), and zero flat, uninspired solids.
* **Emotional Resonance:** High trust, financial permanence, institutional rigor, and inspiring upward mobility for ambitious Iraqi students.
* **Anti-Slop Invariants:** No generic AI purple gradients, no raw un-themed Tailwind blues (`#3b82f6`), no cramped typography, no missing empty/error states, and strictly zero physical directional classes.

---

## 2. The 60-30-10 Color Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│ 60% DOMINANT CANVAS                                                   │
│ Midnight Blue / Night Sky Void                                        │
│ #070e1b (Deep Canvas) • #0a1526 (Ambient Glow)                        │
├────────────────────────────────────────────────────────────────────────┤
│ 30% STRUCTURAL SURFACES & CONTAINERS                                  │
│ Tier 1 Card: #0d1b2e • Tier 2 Elevated: #101c33                       │
│ Hairline Borders: #1e3656 • Muted Text: #94a3b8                       │
├────────────────────────────────────────────────────────────────────────┤
│ 10% FOCAL ACCENTS & ACTION CALLOUTS                                   │
│ Primary CTA (Vocational Blue): #1877f2 (Hover: #166fe5)                │
│ Gold Accent (Sweepstakes): #f5b301 / #fbbf24                          │
│ Emerald Accent (Accredited Trust): #10b981                            │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Detailed Palette Specification

| Role | Color Name | Hex Code | HSL Equivalent | Tailwind Class | Contrast vs Canvas |
|---|---|---|---|---|---|
| **Canvas (60%)** | Midnight Void | `#070e1b` | `hsl(217, 59%, 7%)` | `bg-[#070e1b]` | Ground |
| **Canvas Alt (60%)** | Twilight Surface | `#0a1526` | `hsl(216, 58%, 9%)` | `bg-[#0a1526]` | 1.1:1 |
| **Surface 1 (30%)** | Tier-1 Glass Panel | `#0d1b2e` | `hsl(215, 56%, 12%)` | `bg-[#0d1b2e]/80` | 1.3:1 |
| **Surface 2 (30%)** | Tier-2 Elevated Stub | `#101c33` | `hsl(218, 52%, 13%)` | `bg-[#101c33]/90` | 1.5:1 |
| **Border (30%)** | Structural Hairline | `#1e3656` | `hsl(215, 48%, 23%)` | `border-[#1e3656]` | 2.5:1 |
| **Primary (10%)** | Institutional Blue | `#1877f2` | `hsl(214, 89%, 52%)` | `bg-[#1877f2]` | 4.8:1 (AA Passed) |
| **Primary Hover** | Deep Royal Blue | `#166fe5` | `hsl(214, 83%, 49%)` | `hover:bg-[#166fe5]` | 4.5:1 (AA Passed) |
| **Accent Gold (10%)** | Mesopotamian Amber | `#f5b301` | `hsl(44, 99%, 48%)` | `text-[#f5b301]` | 11.2:1 (AAA Passed) |
| **Accent Gold Sub** | Champagne Shimmer | `#fbbf24` | `hsl(43, 96%, 56%)` | `text-amber-400` | 12.8:1 (AAA Passed) |
| **Trust Emerald (10%)**| Accredit Green | `#10b981` | `hsl(161, 84%, 39%)` | `text-emerald-400` | 7.6:1 (AAA Passed) |
| **Foreground Text** | Pure Pearl White | `#f8fafc` | `hsl(210, 40%, 98%)` | `text-slate-50` | 18.2:1 (AAA Passed) |
| **Secondary Text** | Mist Slate | `#94a3b8` | `hsl(215, 16%, 65%)` | `text-slate-400` | 6.5:1 (AA Passed) |

---

## 3. Typography & Micro-Typography Hierarchy

### 3.1 Font Families
* **Primary Sans (Arabic + Latin):** `Tajawal`, `'IBM Plex Sans Arabic'`, `system-ui`, `sans-serif`
  - *Characteristics:* High legibility in Arabic digital interfaces, open counters, robust baseline alignment across screen densities.
* **Heading Display:** `Tajawal`, `'Cairo'`, `sans-serif`
  - *Weights:* Medium (500), SemiBold (600), Bold (700), ExtraBold (800).
* **Tabular / Monospace:** `JetBrains Mono`, `Consolas`, `monospace`
  - *Usage:* Strictly reserved for numerical countdown digits, currency sums (`IQD` / `USD`), percentage progress, and cryptographic SHA-256 seed hashes.

### 3.2 Typography Scale & Vertical Rhythm

Arabic script requires 10%–15% more vertical line-height than Latin scripts to prevent diacritic clipping. All leading tokens enforce relaxed vertical geometry:

| Token | Sizing (Rem / Px) | Line-Height | Weight | Applied Component Context |
|---|---|---|---|---|
| `display-hero` | `3.00rem` (48px) | `1.25` (`leading-tight`) | 800 (Extrabold) | Hero Main Proposition |
| `heading-section`| `1.875rem` (30px) | `1.30` (`leading-snug`) | 700 (Bold) | Section Heads (Draw, Ladder, FAQ) |
| `heading-card` | `1.25rem` (20px) | `1.40` (`leading-normal`) | 700 (Bold) | Voucher Stubs, Marquee Header |
| `body-lead` | `1.125rem` (18px) | `1.70` (`leading-relaxed`)| 400 (Regular) | Hero Subtext, Hook Manifesto |
| `body-default` | `0.938rem` (15px) | `1.65` (`leading-relaxed`)| 400/500 (Med) | Card descriptions, FAQ answers |
| `caption` | `0.813rem` (13px) | `1.50` (`leading-normal`) | 500 (Medium) | Trust chips, countdown labels |
| `mono-stat` | `1.75rem` (28px) | `1.00` (`leading-none`) | 700 (Bold) | Marquee numbers, Ticket counts |

---

## 4. Component Tokens & Spatial Elevation

### 4.1 Elevation & Surface Hierarchy

```
[Level 3: Sweepstakes Marquee & Modal Dialogs]
   ▲  Background: bg-[#0d1b2e]/95 backdrop-blur-2xl
   │  Border: 1px solid rgba(245, 179, 1, 0.30) (Gold Hairline Glow)
   │  Shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.70), 0 0 30px rgba(24, 119, 242, 0.15)
   │
[Level 2: Interactive Cards, Stubs & Accordions]
   ▲  Background: bg-[#0d1b2e]/80 backdrop-blur-xl
   │  Border: 1px solid #1e3656
   │  Shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.40)
   │
[Level 1: Trust Chips, Badges & Secondary Panels]
   ▲  Background: bg-slate-900/60
   │  Border: 1px solid rgba(30, 54, 86, 0.50)
   │  Shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.20)
   │
[Level 0: Deep Mesopotamian Canvas]
      Background: #070e1b with radial-gradient ambient spotlights
```

### 4.2 Radii & Spatial Invariants
* **Hero Marquee:** `rounded-3xl` (24px) for prominent focal weight.
* **Content Cards & Stubs:** `rounded-2xl` (16px) with clean, modern softness.
* **Chips & Badges:** `rounded-full` (9999px) for pill symmetry.
* **Minimum Tap Target:** Every interactive trigger enforces minimum dimensions of `44px × 44px` (`min-h-[44px]` or `py-3 px-5`) compliant with WCAG 2.2 Success Criterion 2.5.8 (Target Size).

---

## 5. Bidirectional RTL/LTR & CSS Logical Properties

Under the `rtl-logical-guard` constitution, physical directional utility classes (`pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l-`, `border-r-`) are strictly forbidden. All layout is expressed exclusively through CSS Logical Properties:

### 5.1 Enforced Mapping Matrix

| Prohibited Physical Class | Mandatory Logical Property | Rendered CSS Invariant |
|---|---|---|
| `pl-*` | `ps-*` | `padding-inline-start` |
| `pr-*` | `pe-*` | `padding-inline-end` |
| `ml-*` | `ms-*` | `margin-inline-start` |
| `mr-*` | `me-*` | `margin-inline-end` |
| `left-*` | `start-*` | `inset-inline-start` |
| `right-*` | `end-*` | `inset-inline-end` |
| `text-left` | `text-start` | `text-align: start` |
| `text-right` | `text-end` | `text-align: end` |
| `border-l-*` | `border-s-*` | `border-inline-start-width` |
| `border-r-*` | `border-e-*` | `border-inline-end-width` |
| `rounded-l-*` | `rounded-s-*` | `border-start-start & start-end` |
| `rounded-r-*` | `rounded-e-*` | `border-end-start & end-end` |

### 5.2 Numeric Data Isolation Rule
In Arabic RTL interfaces, mixed numbers, currencies, phone numbers, and countdown tickers suffer from punctuation drift (e.g., `$100` rendering as `100$`, or `+964` shifting order). 
* **Mandatory Rule:** All numerical, date, and currency expressions MUST be wrapped in:
  ```tsx
  <bdi dir="ltr" className="font-mono">{formattedValue}</bdi>
  ```

### 5.3 Icon Rotation Policy
* **Must Rotate in RTL (`rtl:rotate-180`):** Directional navigation arrows, chevron forward/back, steps indicators (`ChevronLeft`, `ChevronRight`, `ArrowRight`, `ArrowLeft`).
* **Never Rotate in RTL:** Clocks, locks, badges, credit cards, phones, shields, search magnifying glasses, and media controls (Play/Pause).

---

## 6. Design Token Deliverables (3 Canonical Formats)

### Format A: CSS Custom Properties (`tokens.css`)

```css
:root {
  /* Canvas (60%) */
  --color-canvas-bg: #070e1b;
  --color-canvas-surface: #0a1526;

  /* Surfaces (30%) */
  --color-surface-tier1: #0d1b2e;
  --color-surface-tier2: #101c33;
  --color-surface-border: #1e3656;
  --color-surface-border-subtle: rgba(30, 54, 86, 0.45);

  /* Accents & CTAs (10%) */
  --color-primary: #1877f2;
  --color-primary-hover: #166fe5;
  --color-gold-accent: #f5b301;
  --color-gold-shimmer: #fbbf24;
  --color-emerald-trust: #10b981;

  /* Typography Colors */
  --color-text-main: #f8fafc;
  --color-text-muted: #94a3b8;
  --color-text-subtle: #64748b;

  /* Typography Stacks */
  --font-sans-ar: 'Tajawal', 'IBM Plex Sans Arabic', system-ui, sans-serif;
  --font-mono-numbers: 'JetBrains Mono', 'Consolas', monospace;

  /* Elevation Shadows */
  --shadow-elevation-tier1: 0 4px 12px -2px rgba(0, 0, 0, 0.35);
  --shadow-elevation-tier2: 0 12px 28px -4px rgba(0, 0, 0, 0.50);
  --shadow-elevation-tier3: 0 25px 50px -12px rgba(0, 0, 0, 0.75);
  --shadow-glow-primary: 0 0 24px rgba(24, 119, 242, 0.35);
  --shadow-glow-gold: 0 0 28px rgba(245, 179, 1, 0.25);
}
```

### Format B: Tailwind CSS v4 `@theme` Block

```css
@theme {
  --color-brand-canvas: #070e1b;
  --color-brand-surface-1: #0d1b2e;
  --color-brand-surface-2: #101c33;
  --color-brand-border: #1e3656;
  --color-brand-primary: #1877f2;
  --color-brand-primary-hover: #166fe5;
  --color-brand-gold: #f5b301;
  --color-brand-emerald: #10b981;

  --font-sans: 'Tajawal', 'IBM Plex Sans Arabic', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  --radius-badge: 9999px;
  --radius-card: 1rem;
  --radius-marquee: 1.5rem;
}
```

### Format C: TypeScript Tokens Object (`tokens.ts`)

```typescript
export const DESIGN_TOKENS = {
  colors: {
    canvas: {
      default: '#070e1b',
      surface: '#0a1526',
    },
    surface: {
      tier1: '#0d1b2e',
      tier2: '#101c33',
      border: '#1e3656',
      borderSubtle: 'rgba(30, 54, 86, 0.45)',
    },
    brand: {
      primary: '#1877f2',
      primaryHover: '#166fe5',
      gold: '#f5b301',
      goldShimmer: '#fbbf24',
      emerald: '#10b981',
    },
    text: {
      main: '#f8fafc',
      muted: '#94a3b8',
      subtle: '#64748b',
    },
  },
  typography: {
    fontSans: "'Tajawal', 'IBM Plex Sans Arabic', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', 'Consolas', monospace",
  },
  elevation: {
    tier1: '0 4px 12px -2px rgba(0, 0, 0, 0.35)',
    tier2: '0 12px 28px -4px rgba(0, 0, 0, 0.50)',
    tier3: '0 25px 50px -12px rgba(0, 0, 0, 0.75)',
  },
} as const;
```

---

## 7. Decision Briefs (Muaz-v3 Standards)

### Decision Brief DB-01: Adoption of Mesopotamian Prestige over Generic Dark Mode
* **Advantages:** Unifies educational accreditation rigor with sweepstakes upside; establishes instant national resonance in Iraq through local payment strip integration.
* **Disadvantages:** Demands strict glassmorphism opacity control to ensure WCAG AA contrast against variable backdrop glows.
* **Alternatives:**
  1. *Doing Nothing:* Retaining basic blue/gray dark mode with low trust and generic aesthetic.
  2. *Full Gamification Casino Theme:* Disastrous for institutional vocational legitimacy and ministry accreditation.
* **Appropriate When:** Launching an Iraqi vocational education platform paired with compliant promotional incentives.
* **Inappropriate When:** Building an ultra-minimal text-only developer documentation portal.
* **Evidence Class:** `[PRODUCT]` & `[STANDARD]` (Stitch MCP Asset `0f8ba92367bf4574adced547ff1b78df`).

### Decision Brief DB-02: Strict Enforcement of CSS Logical Properties
* **Advantages:** 100% geometric symmetry between Arabic (`dir="rtl"`) and English (`dir="ltr"`) with zero layout regressions; zero code duplication for bidirectional mirroring.
* **Disadvantages:** Requires developer cognitive transition away from legacy physical utility classes (`ml-`, `pr-`, `left-`).
* **Alternatives:**
  1. *Hardcoded RTL overrides:* Writing separate `rtl:ml-4 ltr:mr-4` classes everywhere (bloats bundle, error-prone).
* **Appropriate When:** All bilingual internationalized Next.js applications.
* **Inappropriate When:** Strictly unilingual LTR-only prototypes.
* **Evidence Class:** `[STANDARD]` (`rtl-logical-guard` constitutional quality invariant).

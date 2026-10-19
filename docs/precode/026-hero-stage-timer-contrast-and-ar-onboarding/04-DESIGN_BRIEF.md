# 04 — Design Brief & Visual Tokens (`026-hero-stage-timer-contrast-and-ar-onboarding`)

## 1. Design Aesthetic & Mood

- **Archetype**: High-Trust Financial Micro-Learning & Programmatic Live Draw Exchange (`Polymarket / Kalshi` Precision Telemetry + `PRIMA` Volumetric 3D Architectural Stage).
- **Hero Stage Mood**: Symmetrical matte-obsidian and dark-marble architectural arches illuminated by warm amber-gold (`#fbbf24`) and electric royal-blue (`#1877f2`) volumetric light beams framing a calm, deep-obsidian center stage (`#0a0d14`) where the Vision typography commands `100%` focus.
- **Zero-Repetition Discipline**: The Hero section contains **zero** price badges (`$2`, `$10`, `$100,000`), **zero** ticket pills (`+12 Tickets`), **zero** countdown clocks, and **zero** floating stat cards—leaving all transactional telemetry to Sections 2 and 3 below.

---

## 2. The 60-30-10 Color Rule & Palette Allocation

| Allocation | Role | Token / Classes | Hex Code (Dark / Light) |
| :--- | :--- | :--- | :--- |
| **60% Dominant Background** | Root Viewport Canvas & Hero Stage Base | `bg-app-bg` (`--bg-app`) & Hero `bg-[#0a0d14]` | `#000000` / `#f8fafc` (Root), `#0a0d14` (Hero Stage) |
| **30% Structural Surfaces & Scrims** | Cards, Modals, Hero Vignette Scrim, Timer Glassmorphic Backing Plate | `bg-surface` (`--surface-primary`), `from-slate-950/60 via-slate-950/45 to-slate-950/90`, `bg-slate-950/80 backdrop-blur-md border-white/20` | `#0a0d14` / `#ffffff` (Cards), `rgba(2,6,23,0.80)` (Timer Plate) |
| **10% High-Contrast Accents** | Primary CTA, Hero Eyebrow Kicker, Timer Seconds Highlight & Pure White Telemetry | `bg-primary`, `text-amber-400`, `text-amber-300 border-amber-400/70`, `text-white` | `#1877f2` (Primary Blue), `#fbbf24` / `#fcd34d` (Amber Gold), `#ffffff` (Pure White) |

### Mandatory Anti-Bloat & Contrast Rules (`DESIGN.md`)
1. **`NO-TEXT-BADGES` & `NO-BADGE-ICONS`**: The Hero eyebrow kicker (`sanitizedHeroBadge`) is rendered as pure inline typography (`inline-flex items-center bg-transparent border-0 p-0 text-xs sm:text-sm font-bold text-amber-400`) with zero icons and zero pill borders/backgrounds.
2. **`NO-MONOCHROME-TINT-SOUP`**: Never place colored text on a tinted background of the same hue.

---

## 3. Typography Hierarchy & High-Contrast Timer Anatomy

- **Primary Font Family**: `'Tajawal'` (`--font-tajawal`) across Arabic (`RTL`) and English (`LTR`).
- **Numeric & Timer Font**: `font-mono` with `fontVariantNumeric: 'tabular-nums'` wrapped in `<bdi dir="ltr">`.
- **Element Scale**:
  - **Hero Eyebrow Kicker**: `text-xs sm:text-sm font-bold text-amber-400 tracking-wide`
  - **Hero Headline (`h1`)**: `text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.25] sm:leading-[1.18] text-balance drop-shadow-sm`
  - **Hero Vision Subheading (`p`)**: `text-sm sm:text-base lg:text-lg text-slate-200/95 max-w-2xl mx-auto leading-relaxed text-balance`
  - **In-Image Countdown Digits (`CountdownClock` `variant="overlay"`)**:
    - Digit Wells (`Days`, `Hours`, `Minutes`): `rounded-md bg-slate-950/95 border border-white/25 font-mono font-black tracking-tight text-white shadow-md`
    - Seconds Digit Well (`Seconds`): `rounded-md bg-slate-950/95 border border-amber-400/70 font-mono font-black tracking-tight text-amber-300 shadow-md`
  - **In-Image Countdown Unit Labels (`يوم / ساعة / دقيقة / ثانية` | `Days / Hours / Minutes / Seconds`)**:
    - `mt-1 font-extrabold text-white uppercase text-[11px] tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]`
  - **In-Image Countdown Colons (`:`)**:
    - `text-white font-black text-lg mb-4 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]`

---

## 4. Responsive Viewport Adaptation (`Maestro / muaz-skill`)

| Viewport Tier | Breakpoint | Hero Stage Adaptation | Bottom Bar & Draw Timer Adaptation |
| :--- | :--- | :--- | :--- |
| **Mobile** | `375px – 639px` | `min-h-[100vh] min-h-[100dvh]`, `rounded-2xl`, `px-4 pt-10 pb-[calc(4.5rem+env(safe-area-inset-bottom))]`. `object-cover object-center` keeps the dark central safe zone behind the text. | Bottom bar anchored at `bottom-16 z-40` with `justify-center`. In-image timer plate uses compact `px-3 py-2` padding inside `min-h-[215px]` card. |
| **Tablet** | `640px – 1023px` | `sm:px-8 sm:py-16 sm:rounded-3xl`, wider outer arch reveal while keeping text constrained to `max-w-3xl`. | Bottom bar anchored at `bottom-16 z-40` (`justify-center`); draw timer plate scales to `sm:px-3.5 sm:py-2.5` inside `sm:min-h-[235px]` card. |
| **Desktop** | `1024px+` (`lg` / `xl`) | Full `max-w-6xl mx-auto` `16:9` architectural stage showing both sculpted marble/obsidian side arches and volumetric light beams. | Bottom bar anchored at `lg:bottom-0 z-40` (`justify-center`); `HowItWorksModal` renders centered `sm:max-w-[420px]` dialog. |

---

## 5. RTL / LTR CSS Logical Properties

- All directional spacing and alignment strictly use CSS Logical Properties:
  - `text-start` / `text-center` (never `text-left` / `text-right`)
  - `ms-auto`, `ps-*`, `pe-*`, `start-*`, `end-*` (e.g., `top-3 end-3` on modal close button)
  - Directional icons flip automatically via `rtl:rotate-180` or locale-aware component selection (`const Arrow = isAr ? ArrowLeft : ArrowRight`).
- Onboarding illustrations switch deterministically by locale (`isAr ? '/images/how-it-works/step-*-ar.jpg' : '/images/how-it-works/step-*.jpg'`), where the Arabic assets contain native right-to-left Arabic typography (`Tajawal` style) and `<bdi dir="ltr">` USD numerals (`$2`, `$10`, `$100,000`, `+$4.00`).

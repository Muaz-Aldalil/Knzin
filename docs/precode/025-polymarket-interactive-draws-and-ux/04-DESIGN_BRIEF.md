# 04 — Design Brief & Visual Tokens (`025-polymarket-interactive-draws-and-ux`)

> **Enforced Skill Governance**: `/impeccable`, `/muaz-skill`, `/shadcn-ui`, `/rtl-logical-guard`

---

## 1. Design Aesthetic, `/enhance-prompt` Specification & UI Blueprint across All 4 Surfaces

### `/enhance-prompt` Output (Stitch-Optimized Prompt for Split Draw Card + Winners Showcase)
```markdown
An interactive promotional draw and verified winners split showcase modeled on Polymarket's flagship hero bento grid.

**PLATFORM:** Web, Responsive Desktop-first (`lg:grid-cols-12`) with Mobile/Tablet priority reordering (`order-1` / `order-2`)

**PAGE STRUCTURE:**
1. **Left Column on Desktop (`lg:col-span-8 lg:order-1`) / Second on Resized (`order-2`):**
   - **Interactive 3-Card Hero Draw Carousel (`HeroGrandPrizeCountdown`):** Large elevated surface card switching between Monthly Draw ($100,000), Weekly Draw ($30,000), and Daily Draw ($6,000) with live synchronized countdown timer, prize preview image, and cryptographic seed verification badge.
   - **Bottom Carousel Control Bar:** Positioned directly underneath the left draw card — 3 progress indicator pills (`[━━━━] • •`) on the start side and 2 rounded directional draw-name buttons (`< [Previous Draw]` and `[Next Draw] >`) on the end side.
   - **Dynamic Active Draw Heading (`"All markets"` slot):** Displays the active draw's localized name (`السحب الشهري` / `Monthly Draw`) directly below the control bar.
2. **Right Column on Desktop (`lg:col-span-4 lg:order-2`) / First on Resized (`order-1`):**
   - **Last 3 Draw Winners Rail (`LatestThreeWinnersRow`):** 3 winner cards stacked vertically on Desktop (`lg:grid-cols-1`) and arranged as the first top row (`grid-cols-1 sm:grid-cols-3`) when resized (`< lg`).
   - **Winner Card Anatomy:** Winner's chosen profile avatar on the start side, winner's chosen profile first name beside the avatar, and the cash prize won (`$100,000`, `$30,000`, `$6,000`) directly below the first name, followed by an `"Explore all"` / `"استكشف الكل"` pill button at the bottom of the right column.
```

### A & B. Polymarket-Style Split Layout: Left Draw Card + Right Winners (`Desktop`) & Winners First (`Resized`)
- **Desktop (`lg:` `>= 1024px` — matches `media_1792347098361_25894bde.png`)**:
  ```text
  ┌──────────────────────────────────────────────────────┐  ┌─────────────────────────────┐
  │  [Interactive Draw Card: Monthly $100k / $30k / $6k] │  │  ┌──────┐  سامر             │
  │                                                      │  │  │ IMG  │  $100,000 كاش     │
  │  $100,000 Cash • Live Countdown • Seed Verified      │  │  └──────┘                   │
  │                                                      │  ├─────────────────────────────┤
  │  [Watch Live Draws]   [Browse Courses]               │  │  ┌──────┐  نور              │
  └──────────────────────────────────────────────────────┘  │  │ IMG  │  $30,000 كاش      │
   [━━━━] • •            [ < السحب اليومي ] [ السحب الأسبوعي > ]  │  └──────┘                   │
                                                            ├─────────────────────────────┤
   السحب الشهري (Dynamic Active Draw Heading)                │  ┌──────┐  أحمد             │
                                                            │  │ IMG  │  $6,000 كاش       │
                                                            │  └──────┘                   │
                                                            │  [      استكشف الكل      ]  │
                                                            └─────────────────────────────┘
  ```
- **When Resized (`< 1024px` — Tablet & Mobile)**:
  - **1st (`order-1`)**: `LatestThreeWinnersRow` renders **FIRST** at the top (`grid-cols-1 sm:grid-cols-3 gap-3.5`).
  - **2nd (`order-2`)**: `HeroGrandPrizeCountdown` renders **SECOND** directly below the winners!

### C. Search Results Dropdown (`SearchCommandDialog.tsx` — +15% on Desktop & Tablet, Unchanged on Mobile)
- **Mobile (`< 640px`)**: Unchanged (`w-full`, results `max-h-[320px]`).
- **Tablet (`sm:` `640px–1023px`)**: Results max-height increased by **+15%** from `320px` to `sm:max-h-[368px]`.
- **Desktop (`>= 1024px`)**:
  - Panel width increased by **+15%** from `w-[340px] sm:w-[380px] xl:w-[420px]` to `w-[340px] sm:w-[437px] xl:w-[483px]`.
  - Results scroll container max-height increased by **+15%** from `max-h-[380px]` to `sm:max-h-[437px]`.

### D. `"How KNZiN Works"` Cleanup & `13% / 87%` Stepper Buttons (`HowItWorksModal.tsx` & `HowItWorksBottomBar.tsx`)
- **Old Section Removal**:
  - Strip the old 4-step inline text strip (`1. اختر مهارتك... • 2. استلم تذاكر السحب... • 3. ادخل السحب... • 4. شارك واكسب 40%...`) from `HowItWorksBottomBar.tsx`.
  - Pass `hideCloseButton` to `ResponsiveModalContent` / `DialogContent` so only the single clean close `X` inside `HowItWorksModal` is rendered.
- **`13%` Previous + `87%` Next Button Split**:
  ```text
  ┌──────────────────────────────────────────────────────────┐
  │  [Top Artwork Banner: step-1..4.jpg + 4 Progress Dots]   │
  ├──────────────────────────────────────────────────────────┤
  │  1. اختر دورتك التدريبية                                  │
  │  تصفح الدورات المهنية التطبيقية...                        │
  │                                                          │
  │  ┌────────┐ ┌─────────────────────────────────────────┐  │
  │  │  < 13% │ │                Next (87%)               │  │
  │  └────────┘ └─────────────────────────────────────────┘  │
  └──────────────────────────────────────────────────────────┘
  ```
  - **Previous Button (`w-[13%]`)**: `h-11 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary font-bold text-xs flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none`
  - **Next / Get Started Button (`w-[87%]`)**: `h-11 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors cursor-pointer`

---

## 2. The 60-30-10 Color Rule

| Ratio | Architectural Role | Token / Class | Light Mode Hex | Dark Mode Hex |
|---|---|---|---|---|
| **60% Dominant Background** | Page Canvas (`bg-app-bg`, `bg-background`) | `--bg-app` | `#f8fafc` | `#000000` |
| **30% Structural Surface** | Winner Cards, Draw Carousel Card, Search Dropdown, Stepper Modal (`bg-surface`, `bg-card`, `bg-muted`) | `--surface-primary` / `--surface-secondary` | `#ffffff` / `#f1f5f9` | `#0a0d14` / `#121622` |
| **10% Accent CTA** | Primary Action Buttons, Active Progress Fill, Prize Highlights (`bg-primary`, `text-brand-gold`) | `--color-primary` / `--color-brand-gold` | `#1877f2` / `#f5b301` | `#1877f2` / `#f5b301` |
| **Semantic Statuses** | Verified Winner Badge, Countdown Urgency, Validation Errors | `--color-success` / `--color-warning` / `--destructive` | `#10b981` / `#f59e0b` / `#ef4444` | `#10b981` / `#fbbf24` / `#f87171` |

---

## 3. Typography Hierarchy
- **Display & UI Font**: `'Tajawal', system-ui, -apple-system, sans-serif` (`400`, `500`, `700`, `800`).
- **Numeric & Countdown Font**: `font-mono tabular-nums` with `<bdi dir="ltr">` for `$100,000`, `$30,000`, `$6,000` prize valuations and live timers.
- **Scale**:
  - Active Draw Section Heading: `text-xl sm:text-2xl font-extrabold tracking-tight`
  - Hero Draw Card Headline: `text-2xl sm:text-3xl font-extrabold tracking-tight`
  - Winner Card First Name: `text-sm font-extrabold text-content-primary`
  - Winner Card Prize Label: `text-xs font-bold text-brand-gold tabular-nums`

---

## 4. Component Tokens & Tap Targets
- Card Radius: `rounded-xl` (`12px`) for winner cards and buttons; `rounded-2xl` (`16px`) for main hero draw card and onboarding modal.
- Interactive Tap Targets: Minimum `44x44px` (`h-11`) on primary stepper buttons and mobile interactive controls.

---

## 5. RTL/LTR CSS Logical Properties
All components strictly enforce CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) so Arabic (`RTL`) and English (`LTR`) mirror automatically with zero physical `left-*`/`right-*` directional bugs.

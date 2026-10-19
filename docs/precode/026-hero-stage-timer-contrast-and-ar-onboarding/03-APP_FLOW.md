# 03 — Application Flow & 5-State UI Matrix (`026-hero-stage-timer-contrast-and-ar-onboarding`)

## 1. Route Map

| Route Pattern | Access Level | Primary Components / Services Touched |
| :--- | :--- | :--- |
| `/[locale]` (`/ar`, `/en`) | Public & Authenticated | `CatalogClientView.tsx`, `HeroGrandPrizeCountdown.tsx`, `CountdownClock.tsx`, `HowItWorksBottomBar.tsx`, `HowItWorksModal.tsx` |
| `/[locale]/admin/draws` | Admin (`manage_platform_settings`) | `DrawForm.tsx`, `StoreDrawRequest.php`, `UpdateDrawRequest.php` |
| `/api/v1/content/landing` | Public GET API | `PublicLandingCmsController.php`, `LandingCmsService.php` (`landing.hero`) |
| `/api/v1/content/site-wide` | Public GET API | `PublicLandingCmsController.php`, `LandingCmsService.php` (`landing.site_shell`) |
| `/api/v1/admin/cms/landing/{section}` | Admin GET / PUT API | `AdminLandingCmsController.php`, `LandingCmsService.php` |
| `/api/v1/admin/draws` | Admin GET / POST / PATCH API | `AdminDrawController.php`, `StoreDrawRequest.php`, `UpdateDrawRequest.php` |

---

## 2. Mermaid Flowchart — Hero Stage, In-Image Timer & Undismissable Onboarding Flow

```mermaid
flowchart TD
    Start["Visitor Loads /[locale] (/ar or /en)"] --> HeroStage["1. Hero Section (min-h-100dvh, bg-[#0a0d14] + Volumetric 3D Backdrop + Dark Vignette Scrim)"]
    HeroStage --> HeroCopy["Non-Repetitive Vision Headline + Subheading + Single Primary CTA (#catalog)"]
    HeroStage --> Showcase["2. Draws & Winners Split Showcase"]
    Showcase --> DrawImageCard["Prize Image Overlay Card (from-black/95 via-black/75 to-black/55)"]
    DrawImageCard --> TimerCheck{"Is Active Draw Expired / Locked?"}
    TimerCheck -- "No (Active Countdown)" --> HighContrastTimer["Dark Glassmorphic Backing Plate + CountdownClock (variant='overlay'): White/Gold Digits on Slate-950 Wells + Bold White Unit Labels"]
    TimerCheck -- "Yes (Locked)" --> LockBadge["Render PulsatingLockBadge"]

    Start --> BottomBar["Persistent Undismissable Bottom Bar (justify-center, No Close X)"]
    BottomBar --> TriggerClick["User Clicks 'كيف يعمل كَنزين؟ / How KNZiN Works?'"]
    TriggerClick --> LocaleCheck{"Active Locale?"}
    LocaleCheck -- "Arabic (ar)" --> ArImages["Load Arabic Step Artworks: step-1-course-ar.jpg .. step-4-partner-ar.jpg"]
    LocaleCheck -- "English (en)" --> EnImages["Load English Step Artworks: step-1-course.jpg .. step-4-partner.jpg"]
    ArImages --> StepperNav["Navigate Steps 1..4 via Previous (13%) & Next (87%) Buttons"]
    EnImages --> StepperNav
    StepperNav --> Step4Action{"Clicked Get Started on Step 4?"}
    Step4Action -- "Authenticated" --> CloseModal["Close Modal (Bottom Bar Remains Centered & Visible)"]
    Step4Action -- "Guest" --> AuthStage["Render Inline Google / Email OTP Auth Stage"]
```

---

## 3. The 5-State UI Matrix (`Idle`, `Loading`, `Success`, `Error`, `Empty`)

| Component / Surface | `Idle` State | `Loading` State | `Success` State | `Error` State | `Empty` State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Volumetric Hero Stage (`CatalogClientView.tsx`)** | Renders full-viewport (`min-h-[100dvh]`) `#0a0d14` dark stage with `/images/hero/hero-direction-1-architectural-stage.jpg`, calibrated dark scrim, amber-gold eyebrow kicker, white `h1` headline, slate-200 Vision subheading, and Primary CTA button. | While `useSiteWideCms()` hydrates in the background, immediately displays canonical Vision copy and `/images/hero/hero-direction-1-architectural-stage.jpg` with zero layout shift (`CLS = 0`). | Applies any custom CMS overrides (`heading_ar/en`, `subheading_ar/en`, `hero_image_url`) seamlessly or notifies via `ContentUpdateNotification`. | If CMS fetch fails or `hero_image_url` is unreachable, the `#0a0d14` dark stage background and canonical fallback copy keep the Hero `100%` legible and functional. | If `heroCms.hero_image_url` is an empty string `""`, automatically falls back to `'/images/hero/hero-direction-1-architectural-stage.jpg'`. |
| **2. In-Image High-Contrast Draw Timer (`HeroGrandPrizeCountdown.tsx` & `CountdownClock.tsx`)** | Displays synchronized `DD:HH:MM:SS` countdown inside a `bg-slate-950/80` glassmorphic backing plate over the prize banknote image with `text-white font-extrabold` unit labels (`يوم / ساعة / دقيقة / ثانية`). | Before client hydration (`!mounted`), renders initial server/fallback time breakdown with `suppressHydrationWarning` and `tabular-nums` so box widths never jitter. | Ticks every `1000ms` compensating for `serverTimeUtc` drift; seconds slot highlights in `text-amber-300 border-amber-400/70`. | If `/api/v1/draws/active` fails, falls back to `MOCK_ACTIVE_DRAWS` (`Monthly $100,000`, `Weekly $30,000`, `Daily $6,000`) with high-contrast timer intact. | When remaining seconds reach `0` (`isLocked === true`), `CountdownClock` returns `null` and `HeroGrandPrizeCountdown` renders `PulsatingLockBadge`. |
| **3. Centered Undismissable Bottom Bar (`HowItWorksBottomBar.tsx`)** | Permanently mounted at `bottom-16 lg:bottom-0 z-40` with `justify-center`, displaying `"كيف يعمل كَنزين؟"` (`ar`) or `"How KNZiN Works?"` (`en`) with zero close `X` button. | Instant client render (`0ms` delay; no async dependency or `sessionStorage` gate). | Clicking `data-testid="how-it-works-bar-trigger"` opens `HowItWorksModal` at Step 1 (`activeStep = 0`). | Immune to `sessionStorage` / `localStorage` quota or privacy-mode exceptions because all storage calls are removed. | Never enters an empty or dismissed state; remains permanently available across all public routes. |
| **4. Bilingual Onboarding Stepper Modal (`HowItWorksModal.tsx`)** | Closed until triggered; on open, resets to `activeStep = 0` (Step 1) and loads `step-1-course-ar.jpg` (`ar`) or `step-1-course.jpg` (`en`). | During Step 4 guest OTP verification (`authLoading === true`), disables the submit button and renders a `Loader2` spinner. | Stepping `1 → 2 → 3 → 4` swaps the localized illustration and copy; clicking `Get Started` closes the modal (if logged in) or opens the inline auth stage (if guest). | Invalid email or OTP displays localized inline alert (`text-red-500`) inside `data-testid="how-it-works-auth-stage"`. | On Step 1 (`activeStep === 0`), the `13%`-width `Previous` button is disabled (`disabled:opacity-40`) while preserving the `13% / 87%` row geometry. |
| **5. Admin Draw Tier Form (`DrawForm.tsx` & Backend Requests)** | Defaults to `tier = 'monthly'` with options `hourly`, `daily`, `weekly`, and `monthly` visible in `data-testid="select-draw-tier"`. | Disables form submit button while `POST /api/v1/admin/draws` or `PATCH /api/v1/admin/draws/{id}` is in flight. | Persists the `weekly` draw in MySQL `draws` with cryptographic seed commitment and refreshes the Admin Draws table. | Returns structured `422` validation messages if `ends_at <= starts_at` or required titles are missing. | When editing an existing draw (`isEditing === true`), hides the tier/execution selector row per lifecycle immutability rules. |

---

## 4. Session & Auth Sequence

- **Public Storefront Guests & Authenticated Learners**: Both personas see the volumetric Hero stage, high-contrast Draw timer, and centered undismissable `"How KNZiN Works?"` bottom bar. Inside `HowItWorksModal`, Step 4 (`Get Started`) checks `isUserAuthenticated` (`isLoggedIn || Boolean(user)`): authenticated users close the modal immediately, whereas guests transition to `data-testid="how-it-works-auth-stage"`.
- **Admin CMS & Draw Endpoints**: Require a valid Sanctum bearer token belonging to an active admin user with `AdminCapabilities::MANAGE_PLATFORM_SETTINGS`.

---

## 5. Edge & Resilience Protocols

1. **Light Mode vs. Dark Mode Contrast Isolation**:
   - In Light Mode (`--bg-app: #f8fafc`, `--surface-primary: #ffffff`), `CountdownClock`'s default `bg-surface text-content-primary` + `text-content-muted` labels become low-contrast against a dark photograph. Using `variant="overlay"` pins the timer wells and labels to explicit dark-studio tokens (`bg-slate-950/95`, `text-white`, `text-amber-300`) so switching the site theme between Light and Dark never degrades timer legibility.
   - Similarly, `<section data-testid="hero-section">` pins `bg-[#0a0d14]` and `text-white` / `text-slate-200` / `text-amber-400` over the architectural stage image so the Hero looks cohesive and `AAA`-legible in both Light and Dark modes.
2. **Mobile Bottom Navigation Clearance**:
   - On viewports `< 1024px`, `HeaderHUD` renders the fixed mobile bottom navigation bar (`h-16`, `z-[45]`). `HowItWorksBottomBar` sits cleanly above it at `bottom-16 lg:bottom-0 z-40` with `justify-center`.

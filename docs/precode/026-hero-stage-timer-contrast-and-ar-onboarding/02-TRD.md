# 02 — Technical Requirements Document (TRD): Volumetric 3D Hero Stage, Arabic "How KNZiN Works" Visuals, Centered Undismissable Bottom Bar, High-Contrast In-Image Timer & Backend/DB Sync (`026-hero-stage-timer-contrast-and-ar-onboarding`)

## 1. System Topology & Rendering Strategy

KNZiN operates a decoupled full-stack topology:
- **Frontend (`frontend/`)**: Next.js `16.3.6` App Router with React `19`, `next-intl` (`ar` RTL default and `en` LTR), and TanStack Query (`useSiteWideCms`, `useActiveDraws`) for non-blocking live CMS and draw telemetry hydration.
- **Backend (`backend/`)**: Laravel `11` stateless REST API (`/api/v1/*`) backed by `LandingCmsService`, `DrawController`, and `AdminDrawController`.
- **Database (`MySQL 8` / `SQLite`)**: Authoritative relational storage in `platform_settings` (`key = 'landing.hero'` and `'landing.site_shell'`) and `draws` (`tier IN ('hourly', 'daily', 'weekly', 'monthly')`).

---

## 2. Tech Stack Matrix

| Layer | Technology & Version | Role in Feature `026` |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js `16.3.6` (App Router), React `19`, TypeScript `5.x` | Renders `CatalogClientView`, `HowItWorksBottomBar`, `HowItWorksModal`, `HeroGrandPrizeCountdown`, `CountdownClock`, and `DrawForm` |
| **Styling & Tokens** | Tailwind CSS `v4`, CSS Custom Properties (`globals.css`), `Tajawal` (`--font-tajawal`) | Enforces `min-h-[100dvh]`, logical properties (`ms-*`, `pe-*`, `start-*`, `end-*`), dark stage scrims, and high-contrast `variant="overlay"` timer tokens |
| **Backend API** | PHP `8.3+`, Laravel `11` | Serves `/api/v1/content/landing`, `/api/v1/content/site-wide`, `/api/v1/admin/cms/landing/{section}`, and `/api/v1/admin/draws` |
| **Database** | MySQL `8.0` (`InnoDB`, `utf8mb4_unicode_ci`) / SQLite | Persists `platform_settings` JSON documents and `draws` records |
| **Automated Testing** | Node native TypeScript runner (`npx tsx --test`) + PHPUnit / Pest (`php artisan test`) | Verifies UI/UX invariants and Backend CMS / Admin Draw API contracts |

---

## 3. Static & CMS Media Assets

All 5 visual assets required for Feature `026` are generated, verified, and stored in `frontend/public/images/`:

| Asset Path (`frontend/public/`) | Dimensions / Ratio | Size (Bytes) | Consumer Component | Locale Binding |
| :--- | :--- | :--- | :--- | :--- |
| `/images/hero/hero-direction-1-architectural-stage.jpg` | `16:9` Widescreen Stage | `539,508` | `CatalogClientView.tsx` (`data-testid="hero-stage-backdrop"`) | Both `ar` & `en` (Zero baked-in text; symmetrical outer arches + dark center safe zone) |
| `/images/how-it-works/step-1-course-ar.jpg` | `16:11` Card Stage | `404,581` | `HowItWorksModal.tsx` (Step 1) | `ar` (`step-1-course.jpg` for `en`) |
| `/images/how-it-works/step-2-tickets-ar.jpg` | `16:11` Card Stage | `358,563` | `HowItWorksModal.tsx` (Step 2) | `ar` (`step-2-tickets.jpg` for `en`) |
| `/images/how-it-works/step-3-draws-ar.jpg` | `16:11` Card Stage | `477,500` | `HowItWorksModal.tsx` (Step 3) | `ar` (`step-3-draws.jpg` for `en`) |
| `/images/how-it-works/step-4-partner-ar.jpg` | `16:11` Card Stage | `476,633` | `HowItWorksModal.tsx` (Step 4) | `ar` (`step-4-partner.jpg` for `en`) |

---

## 4. Security Boundary Invariants (`Authentication`, `Authorization`, `Sanitization`, `Anti-IDOR`)

1. **Server-Side CMS Input Sanitization (`LandingCmsService.php`)**:
   - Every string saved through `PUT /api/v1/admin/cms/landing/{section}` passes through `sanitizeSectionData()` and `sanitizeRecursive()`, which execute `trim(strip_tags($v))` recursively before persisting to `platform_settings`, preventing stored XSS in `hero_image_url`, `heading_ar/en`, or `how_it_works_steps`.
2. **Frontend CTA & Media URL Sanitization (`CatalogClientView.tsx`)**:
   - Primary CTA `href` continues to pass through `sanitizeCtaUrl(heroCms?.primary_cta_url, '#catalog')`, blocking `javascript:` or `data:` URI injection.
3. **RBAC & Admin Principal Capability Enforcement (`routes/api.php`)**:
   - All CMS mutations (`PUT /api/v1/admin/cms/landing/{section}`) and Admin Draw mutations (`POST /api/v1/admin/draws`, `PATCH /api/v1/admin/draws/{id}`) are guarded by `['auth:sanctum', 'admin.principal', 'admin.capability:manage_platform_settings']`. Unauthenticated callers receive HTTP `401` and authenticated non-privileged users receive HTTP `403`.
4. **Cryptographic Draw Field Protection (`UpdateDrawRequest.php`)**:
   - `UpdateDrawRequest::PROTECTED_FIELDS` (`server_seed_hash`, `server_seed_encrypted`, `server_seed_revealed`, `status`, `is_published`, etc.) remains strictly enforced via `ProtectedFieldException`, ensuring that allowing `'weekly'` in `tier` validation never weakens draw lifecycle or seed integrity.

---

## 5. Performance & Accessibility Budgets

- **Largest Contentful Paint (`LCP`)**: `<= 2.5s`. The Hero backdrop (`hero-direction-1-architectural-stage.jpg`, `526 KB`) loads with eager priority inside `data-testid="hero-section"`, while `<section>` immediately paints a `#0a0d14` dark obsidian surface so Hero text is readable at `0ms` before image decode completes.
- **Cumulative Layout Shift (`CLS`)**: `0.00`. `hero-section` locks `min-h-[100vh] min-h-[100dvh]`, `HowItWorksModal` locks `aspect-[16/11]`, and `hero-draw-image-timer-overlay` locks `aspect-16/10 min-h-[215px] sm:min-h-[235px]`.
- **Contrast Ratio (`WCAG AAA`)**:
  - Hero Headline (`#ffffff` over `#0a0d14` + `slate-950/60..90` scrim): `>= 15:1`.
  - In-Image Timer Digits (`#ffffff` and `#fcd34d` over `bg-slate-950/95` wells inside `bg-slate-950/80` glassmorphic backing plate): `>= 14:1` in both Dark Mode and Light Mode.
  - In-Image Timer Unit Labels (`يوم / ساعة / دقيقة / ثانية` | `Days / Hours / Minutes / Seconds` in `#ffffff` `font-extrabold` over `bg-slate-950/80` plate): `>= 12:1`.

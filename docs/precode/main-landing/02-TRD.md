# 02 - Technical Requirements Document (TRD)
**Feature / Scope:** Main Landing Page Architecture & Rendering Strategy  
**Stack:** Next.js 16 (Turbopack) • React 19 • Tailwind CSS v4 • TypeScript 5.5+  
**Design Tokens:** Mesopotamian Prestige (Stitch MCP Asset `0f8ba92367bf4574adced547ff1b78df`)  
**Status:** APPROVED / IMPLEMENTED  
**Date:** 2026-10-11  

---

## 1. System Topology & Rendering Strategy

### 1.1 Architecture & Page Rendering Flow
The landing page operates on a hybrid Server Component / Client Component paradigm designed for instantaneous First Contentful Paint (FCP) and optimal SEO:

```
[Browser / Client: GET /ar]
            │
            ▼
[Next.js App Router (RSC)]
    ├── src/app/[locale]/layout.tsx (Server Component, Tajawal Font, HTML dir="rtl")
    └── src/app/[locale]/page.tsx (Server Component, setRequestLocale, initialCourses prefetch)
            │
            ▼
[Client Boundary: CatalogClientView.tsx] ('use client')
    ├── ContentUpdateNotification (Real-time live CMS update notifications)
    ├── Hero Section (Mesopotamian Prestige Header + Iraqi Payment Strip)
    ├── Promotional Grand Prize Banner (CMS-driven, conditional)
    ├── HeroGrandPrizeCountdown (Live synchronized WebSockets/Polling countdown)
    ├── ResumeHeroCard (Returning learner continuation bar)
    ├── TheHookSection (Skill Capital institutional manifesto)
    ├── Promotional Ticket Ladder (Parts vs Bundle rate voucher stubs)
    ├── Promotional Referral & Free Cards (Partner & referral incentives)
    ├── [EXCLUDED: Certified Curricula & Courses Grid] (CourseCard.tsx)
    ├── FaqAccordion (Accordion categories + Winner KYC slot)
    └── CheckoutBottomSheet (Modal portal for 1-click purchases)
```

### 1.2 Component Boundary Discipline (RSC vs RCC)
- `src/app/[locale]/page.tsx`: Pure Server Component. Executes `getCatalogCoursesServer()` at request time to populate courses data into static HTML before hydration.
- `CatalogClientView.tsx`: Client boundary wrapper managing interactive drawer states (`isCheckoutOpen`), dynamic CMS hooks (`usePublicLandingCms`), and countdown synchronization.
- **Leaf-Node Strategy**: Interactive sub-components (`CheckoutBottomSheet`, `CountdownClock`, `FaqAccordion`) manage their internal state without forcing full page re-renders.

---

## 2. Tech Stack Matrix

| Layer | Technology | Specification / Role |
|---|---|---|
| **Framework** | Next.js 16.0+ | App Router with Turbopack, Fast Refresh, and SSR |
| **Language** | TypeScript 5.5+ | Strict type checking (`noImplicitAny`, `strictNullChecks`) |
| **UI Library** | React 19 | Modern hooks, Actions compatibility, Concurrent rendering |
| **Styling** | Tailwind CSS v4 | CSS-first `@theme` configuration, zero build-time config file |
| **Internationalization** | `next-intl` v3 | Server and client translation bundles, automatic `dir="rtl"` |
| **Icons** | `lucide-react` | Standard SVG iconography with directional rotation support |
| **State & Cache** | TanStack Query v5 | Server state caching, optimistic updates, and background refetching |
| **Backend API** | Laravel 11 (PHP 8.3+) | Headless REST API hosted on Render via Docker |
| **Database** | MySQL 8+ | Hosted on Aiven Cloud with SSL TLS CA verification |

---

## 3. Third-Party Integrations & API Contracts

### 3.1 Backend Endpoints Consumed by Landing Page
- `GET /api/v1/cms/landing/public`: Authoritative published CMS section payload (`hero`, `promotional_banner`, `ticket_ladder`, `skill_capital`, `promotional_referral`, `free_referral_card`, `referral_faq`).
- `GET /api/v1/draws/grand-prize`: Active promotional draw state, valuation, seed commitment hash, and end timestamp.
- `GET /api/v1/courses/catalog`: Public catalog of active courses, syllabus parts, and pricing tiers.
- `GET /api/v1/user/learning-progress/active`: Active continuation state for authenticated students.

### 3.2 Supported Payment Channels (Visual & Gateway Representation)
- **ZainCash (زين كاش):** Local mobile wallet payment gateway (IQD).
- **AsiaHawala (آسيا حوالة):** Telecommunications wallet gateway (IQD).
- **Qi Card (كي كارد):** National electronic payment card (IQD).
- **FastPay (فاست باي):** Digital payment network (IQD).
- **Stripe Checkout:** International credit/debit cards and Apple Pay/Google Pay in integer USD cents ($2.00 / $10.00).

---

## 4. Security Boundary Invariants

1. **CTA URL Sanitization (`sanitizeCtaUrl`)**:
   - Every external or internal URL rendered from the CMS payload must pass through `sanitizeCtaUrl(rawUrl, fallback)`.
   - Disallow `javascript:`, `data:`, or unescaped protocol injections to prevent Cross-Site Scripting (XSS).
2. **Server-Side Authorization Derivation**:
   - Client requests never supply `user_id` or `role`. Authorization headers (`Bearer SanctumToken`) are parsed server-side.
3. **Content Security Policy (CSP) & Frame Protection**:
   - Next.js response headers enforce `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, and restricted CSP directives.
4. **Idempotency on Checkout**:
   - All state-mutating payment initiation calls generate an `Idempotency-Key` preventing double charges.

---

## 5. Performance Budgets & Core Web Vitals (CWV)

```
┌────────────────────────────────────────────────────────┐
│               PERFORMANCE BUDGET TARGETS               │
├────────────────────┬───────────────┬───────────────────┤
│ Metric             │ Budget Target │ Enforcement Seam  │
├────────────────────┼───────────────┼───────────────────┤
│ First Contentful P.│ FCP < 1.2s    │ SSR Pre-render    │
│ Largest Contentful │ LCP < 2.2s    │ Font Preloading   │
│ Interaction to Next│ INP < 150ms   │ Lightweight React │
│ Cumulative Layout S│ CLS < 0.05    │ Aspect Ratios     │
│ Client JS Bundle   │ < 100kB gzip  │ Tree-shaking      │
└────────────────────┴───────────────┴───────────────────┘
```

- **Tajawal Font Preloading:** Loaded with `display: 'swap'` via `next/font/google` directly in `layout.tsx` to eliminate layout shift during Arabic font hydration.
- **Image Optimization:** Grand prize imagery uses `sizes="(max-width: 768px) 100vw, 400px"` and Next.js built-in image compression.

# Phase 1 Technical Contracts: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/plan.md)  
**Date**: 2026-10-18

---

## 1. Global Radix `[data-state="closed"]` CSS Contract (`frontend/src/app/globals.css`)

```css
/* Closing overlay/modal/dropdown content layers do not block underlying clicks during exit animations */
[data-slot$="-overlay"][data-state="closed"],
[data-slot$="-content"][data-state="closed"]:not([data-slot="accordion-content"]),
[role="dialog"][data-state="closed"] {
  pointer-events: none;
}

/* Closed Radix triggers and accordion items MUST remain clickable at all times */
button[data-state="closed"],
[role="button"][data-state="closed"],
a[data-state="closed"],
summary[data-state="closed"],
[data-slot$="-trigger"][data-state="closed"],
[data-slot="accordion-item"][data-state="closed"],
[data-slot="accordion-header"][data-state="closed"] {
  pointer-events: auto;
}
```

---

## 2. Header Navigation DOM & Test-ID Contract (`frontend/src/components/layout/HeaderHUD.tsx`)

- **Unauthenticated Visitor State (`!isAuthenticated`)**:
  - Primary Sign-In link: `<Link href="/auth/login" data-testid="header-signin-cta">`
  - Compact Preferences Dropdown Trigger: `<button id="preferences-menu-trigger" data-testid="preferences-menu-trigger">`
  - Forbidden in Visitor State: `زائر`, `Guest`, or guest login card inside dropdown content.
- **Authenticated User State (`isAuthenticated`)**:
  - Account Dropdown Trigger: `<button id="user-menu-trigger" data-testid="user-menu-trigger">`
  - Role-specific links: `/admin` when `user.role === 'admin'`; `/dashboard`, `/draws`, `/affiliate`, `/profile`, and logout.
- **Mobile Bottom Navigation Notification Trigger**:
  - `<button type="button" data-testid="mobile-bottom-nav-notifications" onClick={() => openNotificationDrawer()} className="... touch-manipulation">`
  - Inner icon/badge wrappers: `pointer-events-none`.

---

## 3. Homepage & Footer DOM Order Contracts (`CatalogClientView.tsx`, `HeroGrandPrizeCountdown.tsx`, `Footer.tsx`)

- **Homepage Primary Sequence (`CatalogClientView.tsx`)**:
  1. Hero section (`data-testid="hero-section"`) — headline, subtitle, primary CTA (`استكشف الدورات المتاحة`) only; zero bottom bullet bar, zero payment methods list, zero secondary scroll link.
  2. Main prize/draw card (`<HeroGrandPrizeCountdown />`) — single main draw card only; zero lower 3-card row (`HeroGrandPrizeCountdown.tsx`), zero lower Ticket Ladder (`ladderCms`), zero `<TheHookSection />`.
  3. Courses catalog section (`#catalog-grid`) — starts with `<ResumeHeroCard />` for signed-in learners, followed by course cards.
  4. FAQ section (`<FaqAccordion />`).
- **Footer 4-Part Sequence (`Footer.tsx`)**:
  1. `data-testid="footer-section-knzin"` (KNZiN brand + navigation/legal links; zero description paragraph, zero `ابدأ الآن` column)
  2. `data-testid="footer-section-social"` (Social media links)
  3. `data-testid="footer-section-copyright"` (Copyright notice)
  4. `data-testid="footer-section-company"` (Company name: `DigAge Solutions` / `ديجتال أيج`)

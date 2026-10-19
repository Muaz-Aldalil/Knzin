# 02 — Technical Requirements Document (TRD): UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

## 1. System Topology & Architectural Root-Cause Fixes
KNZiN runs on **Next.js 16.3.6 (App Router)** with `next-intl` localized routing (`/[locale]/*`, default locale `ar`), **Radix UI (`@radix-ui/react-dropdown-menu`, `@radix-ui/react-dialog`, `@radix-ui/react-accordion`)**, and **Tailwind CSS v4**. Feature `021-ui-navigation-and-landing-cleanup` resolves 8 architectural and UI defects identified during root-cause tracing:

1. **Global Radix `[data-state="closed"]` Pointer-Events Defect (`frontend/src/app/globals.css`)**:
   - **Root Cause**: Lines 476–478 of `frontend/src/app/globals.css` declare `[data-state="closed"] { pointer-events: none; }`. Because Radix UI attaches `data-state="closed"` directly onto closed trigger buttons (`DropdownMenuTrigger`, `AccordionItem`, `AccordionTrigger`, `DialogTrigger`, `SheetTrigger`, `DrawerTrigger`), the browser suppresses all pointer events on closed triggers.
   - **Engineering Fix**: Scope the `[data-state="closed"]` pointer-event lock strictly to closing overlay/modal content layers (`[data-slot$="-overlay"][data-state="closed"]`, `[data-slot$="-content"][data-state="closed"]:not([data-slot="accordion-content"])`, `[role="dialog"][data-state="closed"]`) while explicitly keeping interactive triggers (`button[data-state="closed"]`, `[role="button"][data-state="closed"]`, `[data-slot$="-trigger"][data-state="closed"]`, `[data-slot="accordion-item"][data-state="closed"]`) at `pointer-events: auto`.
2. **Visitor Header Separation (`frontend/src/components/layout/HeaderHUD.tsx`)**:
   - Splits the header control for unauthenticated visitors vs. authenticated users:
     - When `!isAuthenticated`: displays the primary Sign-In CTA (`/auth/login`) plus a compact icon-only Preferences trigger (`data-testid="preferences-menu-trigger"`) opening a clean preferences menu with **Theme**, **Language**, and **How It Works** (`openHowItWorksModal()`), with zero `زائر` (`Guest`) badge or duplicate sign-in block inside the dropdown.
     - When `isAuthenticated`: preserves `#user-menu-trigger` with the user's avatar/initial, name, email, role-specific navigation (`لوحة التحكم` / `/admin` for admins, `/dashboard` & `/affiliate` for learners), preferences, and logout.
3. **Mobile Bottom-Nav Notification Trigger (`HeaderHUD.tsx` & `NotificationDrawer.tsx`)**:
   - Elevates the mobile bottom navigation bar from `z-40` to `z-[45]` so sticky page elements (`z-30` / `z-40`) cannot intercept touch events.
   - Adds `touch-manipulation` to the mobile notification button (`data-testid="mobile-bottom-nav-notifications"`) and `pointer-events-none` to all inner icon/badge children so taps hit the `<button>` directly and call `openNotificationDrawer()`.
4. **Homepage Storefront Streamlining (`CatalogClientView.tsx` & `HeroGrandPrizeCountdown.tsx`)**:
   - Removes the Hero bottom promotional bar (`CatalogClientView.tsx` lines 159–201).
   - Removes `<TheHookSection />` from `CatalogClientView.tsx` (retaining `TheHookSection.tsx` on disk).
   - Removes the lower 3-card draw-track row in `HeroGrandPrizeCountdown.tsx` (lines 200–240) and removes the lower Ticket Ladder + 2 promo cards in `CatalogClientView.tsx` (lines 214–360).
   - Reorders `CatalogClientView.tsx` so the main sections render strictly as: `1. Hero` $\rightarrow$ `2. Main prize/draw card (<HeroGrandPrizeCountdown />)` $\rightarrow$ `3. Courses/catalog` (with `<ResumeHeroCard />` placed at the top of the Courses section for signed-in learners) $\rightarrow$ `<FaqAccordion />`.
5. **Footer 4-Part Architecture (`frontend/src/components/layout/Footer.tsx`)**:
   - Removes the `ابدأ الآن` (`Start Now`) column and the brand description paragraph (`brand_desc_ar` / `brand_desc_en`).
   - Renders the footer in a clean 4-part vertical structure (`data-testid="footer-section-knzin"`, `data-testid="footer-section-social"`, `data-testid="footer-section-copyright"`, `data-testid="footer-section-company"`):
     1. **KNZiN Section**: Brand logo/name + primary navigation & legal modal triggers.
     2. **Social Media Links**: Verified social platform links.
     3. **Copyright Notice**: Dynamic year + rights reserved text.
     4. **Company Name**: `DigAge Solutions` / `ديجتال أيج` (`https://digagesolutions.com/`, `"Dig"` in `#00bcd4` + `"Age"` in `#e91e63`).
6. **Course Detail Navigation & Sticky Progress Bar Clearance (`CourseProgressBar.tsx` & `CourseDetailClientView.tsx`)**:
   - Positions `CourseProgressBar.tsx` at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` so it docks directly above the `h-16` (`4rem`) mobile/tablet bottom navigation bar on `< 1024px` viewports and at `bottom-0` on desktop (`>= 1024px`).
   - Updates `CourseDetailClientView.tsx` container bottom padding to `pb-40 lg:pb-28`.

---

## 2. Tech Stack Matrix

| Layer | Technology | Role in `021-ui-navigation-and-landing-cleanup` |
|---|---|---|
| **Frontend Framework** | Next.js 16.3.6 (App Router) + React 19 + TypeScript | Storefront views (`CatalogClientView`, `CourseDetailClientView`) and layout chrome (`HeaderHUD`, `Footer`, `CourseProgressBar`) |
| **UI Primitives** | `shadcn/ui` + `@radix-ui/react-dropdown-menu` + `@radix-ui/react-dialog` | Accessible dropdown menus, preferences menu, and notification drawer |
| **Localization** | `next-intl` (`/[locale]/*`, `ar` & `en`) | Bilingual RTL/LTR labels across header, homepage, course detail, and footer |
| **Styling & Safe Areas** | Tailwind CSS v4 + CSS Logical Properties (`globals.css`) | Scoped `[data-state="closed"]` rules, `bottom-[calc(4rem+env(safe-area-inset-bottom))]`, and 100% logical properties |
| **Automated Verification** | Node native TypeScript test runner (`node --import tsx --test`) | Source and behavioral invariant suites in `frontend/src/tests/` |

---

## 3. Security & Authorization Boundary Invariants
1. **Role-Aware Navigation Isolation**:
   - Admin links (`/admin`) inside `HeaderHUD.tsx` remain strictly gated behind `isAuthenticated && user?.role === 'admin'`, while backend API authorization remains enforced by Laravel Sanctum and admin middleware.
2. **External Link Safety**:
   - All external social media links and the `DigAge Solutions` attribution link in `Footer.tsx` enforce `target="_blank" rel="noopener noreferrer"`.
3. **Zero Unauthenticated Account Spoofing**:
   - Unauthenticated visitors never see a fake account profile badge (`زائر`) that could imply an active session.

---

## 4. Performance Budgets
- **LCP (Largest Contentful Paint)**: $\le 1.8\text{s}$ on 4G mobile (improved by removing redundant DOM nodes from the Hero bottom bar, `<TheHookSection />`, duplicate draw cards, and duplicate Ticket Ladder).
- **INP (Interaction to Next Paint)**: $\le 100\text{ms}$ on `#user-menu-trigger`, `preferences-menu-trigger`, and `mobile-bottom-nav-notifications`.
- **CLS (Cumulative Layout Shift)**: $\le 0.02$ across `/[locale]` and `/[locale]/courses/[slug]`.

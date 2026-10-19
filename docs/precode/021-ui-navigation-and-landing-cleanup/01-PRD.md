# 01 — Product Requirements Document (PRD): UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

## 1. Executive Summary & Core Value Proposition
KNZiN (`كَنزين`) requires a targeted, evidence-driven cleanup of its storefront navigation, homepage hierarchy, mobile bottom navigation bar, course detail layout, and global footer (covering **Requirements 1, 2, 3, 4, 5, 6, 7, and 9** of the approved Ambiguity & Edge-Case Audit):

1. **Requirement 1 — Visitor Account Dropdown Removal (Option A)**: Unauthenticated visitors see a clear Sign-In CTA (`/auth/login`) and a compact Preferences/Settings trigger (`SlidersHorizontal` / `Settings2`) containing **Theme**, **Language**, and **How It Works**. The misleading `زائر` (`Guest`) profile badge and guest login block inside the dropdown are removed, while authenticated learners and administrators retain their full role-aware account dropdown.
2. **Requirement 2 — Nonfunctional Navbar Dropdown & Closed Radix Trigger Fix**: Resolves the global CSS rule `[data-state="closed"] { pointer-events: none; }` in `frontend/src/app/globals.css` that disabled clicks on closed Radix triggers (`DropdownMenuTrigger`, `AccordionItem`, `AccordionTrigger`, `DialogTrigger`, `SheetTrigger`, `DrawerTrigger`) while preserving closing overlay/content exit smoothness.
3. **Requirement 3 — Homepage Hero Promotional Bar Removal (Option A)**: Removes the entire Hero bottom promotional bar in `CatalogClientView.tsx` (lines 159–201), including the 3 promotional bullets (`حقائب تطبيقية (PDF + ملخصات صوتية)`, `تذاكر سحب مرفقة ($2 للجزء • $10 للباقة مع 12 تذكرة)`, `سحوبات موثقة بتشفير SHA-256`), the payment methods list (`Visa / Mastercard`, `Apple Pay / Google Pay`, `USDT`), and the duplicate secondary catalog-scroll link (`تصفح الدورات المتاحة ↓`), while preserving the primary Hero CTA (`استكشف الدورات المتاحة`).
4. **Requirement 4 — Duplicate Draw Sections Removal (Option A)**: Retains only the primary grand-prize/draw card immediately below the Hero (`HeroGrandPrizeCountdown.tsx` lines 79–198) and removes the duplicate lower 3-card draw-track row (`HeroGrandPrizeCountdown.tsx` lines 200–240) as well as the duplicate lower Ticket Ladder (`ladderCms`) and its 2 associated promo cards (`referralCms` & `freeCardCms`) in `CatalogClientView.tsx` (lines 214–360).
5. **Requirement 5 — Homepage Sequence Reorganization & `TheHookSection` Removal (Option A)**: Removes `<TheHookSection />` from `CatalogClientView.tsx` (preserving `TheHookSection.tsx` on disk for unit test compatibility), enforces the primary storefront sequence (`1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog`), moves `<ResumeHeroCard />` to the start of the Courses section for signed-in learners, and keeps `<FaqAccordion />` below Courses.
6. **Requirement 6 — Footer Redesign (Option A)**: Removes the "Start Now" (`ابدأ الآن`) column and the brief KNZiN description paragraph from `Footer.tsx`, arranging the retained elements in the strict 4-part sequence: `1. KNZiN section (brand identity + navigation/legal links)` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name (DigAge Solutions / ديجتال أيج)`.
7. **Requirement 7 — Mobile Notifications Button Fix**: Fixes mobile bottom-navigation (`HeaderHUD.tsx`) stacking (`z-[45]`), touch handling (`touch-manipulation`, `pointer-events-none` on inner icon/badge spans), and drawer trigger wiring so tapping the mobile notification icon reliably opens `NotificationDrawer.tsx` for both guests (sign-in prompt) and authenticated users (notifications list).
8. **Requirement 9 — Navigation & Sticky Progress Bar Clearance on Course Detail Pages (Option A)**: Keeps top and mobile/tablet bottom navigation visible on `/[locale]/courses/[slug]` while positioning `CourseProgressBar.tsx` cleanly above the `h-16` (`4rem`) mobile/tablet bottom navigation bar (`bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30`) and increasing `CourseDetailClientView.tsx` bottom padding so no CTAs or content are obscured.

---

## 2. Target Personas & User Stories

- **US-01 (Unauthenticated Visitor — Reqs 1 & 2)**: As a guest visiting KNZiN, I want a direct Sign-In CTA and a working compact preferences menu (Theme, Language, How It Works) without a confusing "Guest Account" profile badge, and I want every navbar dropdown and accordion to open on click.
- **US-02 (Authenticated Learner & Admin — Reqs 1, 2 & 7)**: As a signed-in learner or administrator, I want my navbar account dropdown and mobile bottom-bar notification bell to open reliably on the first tap across desktop and mobile viewports.
- **US-03 (Storefront Shopper — Reqs 3, 4, 5 & 6)**: As a visitor exploring the homepage, I want a focused, high-clarity vertical flow (`1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog` $\rightarrow$ `FAQ` $\rightarrow$ `Streamlined 4-part Footer`) free of duplicate draw sections, redundant Hero promo bars, or "Why $2?" hook clutter.
- **US-04 (Course Detail Learner — Req 9)**: As a learner viewing `/[locale]/courses/[slug]` on mobile or tablet, I want the sticky course progress bar and the mobile bottom navigation bar to remain simultaneously visible and clickable without overlapping each other.

---

## 3. Functional Requirements (`FR-001` – `FR-008`)

- **FR-001 (Visitor Account Dropdown & Preferences Control — Req 1, Option A)**: When `!isAuthenticated`, `HeaderHUD.tsx` MUST render the Sign-In CTA (`/auth/login`) and a compact icon-only Preferences/Settings trigger (`data-testid="preferences-menu-trigger"`) containing only Theme, Language, and How It Works (`كيف يعمل؟`). The `زائر` (`Guest`) profile badge and guest login block inside the dropdown MUST be removed. When `isAuthenticated`, the role-aware account dropdown (Learner / Admin links + Logout) MUST be preserved.
- **FR-002 (Radix `[data-state="closed"]` Pointer-Events Fix — Req 2)**: `frontend/src/app/globals.css` MUST NOT apply `pointer-events: none` to interactive trigger elements (`button`, `[role="button"]`, `a`, `summary`, `[data-slot$="-trigger"]`, `[data-slot="accordion-item"]`) when `[data-state="closed"]`, while still disabling pointer events on closing non-trigger overlay/content layers (`[data-slot$="-overlay"][data-state="closed"]`, `[data-slot$="-content"][data-state="closed"]:not([data-slot="accordion-content"])`).
- **FR-003 (Homepage Hero Bottom Bar Removal — Req 3, Option A)**: `CatalogClientView.tsx` MUST remove the entire Hero bottom promotional bar (the 3 promotional bullets, the `Visa / Mastercard`, `Apple Pay / Google Pay`, `USDT` payment methods list, and the secondary `تصفح الدورات المتاحة ↓` link) while preserving the primary Hero CTA (`استكشف الدورات المتاحة`).
- **FR-004 (Duplicate Draw Sections Removal — Req 4, Option A)**: `HeroGrandPrizeCountdown.tsx` MUST retain the main grand-prize/draw card immediately below the Hero and remove the lower 3-card Monthly/Weekly/Daily row. `CatalogClientView.tsx` MUST remove the lower Ticket Ladder (`ladderCms`) and its 2 associated promotional cards (`referralCms` and `freeCardCms`).
- **FR-005 (Homepage Sequence & `TheHookSection` Removal — Req 5, Option A)**: `CatalogClientView.tsx` MUST stop rendering `<TheHookSection />` (leaving `TheHookSection.tsx` intact on disk) and MUST enforce the top-to-bottom sequence: `1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog` (with `<ResumeHeroCard />` placed inside the top of the Courses section for signed-in learners) $\rightarrow$ `<FaqAccordion />`.
- **FR-006 (Footer 4-Part Redesign — Req 6, Option A)**: `Footer.tsx` MUST remove the "Start Now" (`ابدأ الآن`) column and the brief KNZiN description paragraph (`footerCms.brand_desc_ar` / `brand_desc_en`), ordering retained content strictly as: `1. KNZiN section (brand identity + navigation/legal links)` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name (DigAge Solutions / ديجتال أيج)`.
- **FR-007 (Mobile Notification Trigger Reliability — Req 7)**: The mobile bottom navigation bar in `HeaderHUD.tsx` (`z-[45]`) and `NotificationDrawer.tsx` MUST ensure the mobile notification button (`data-testid="mobile-bottom-nav-notifications"`) has `touch-manipulation`, `pointer-events-none` on inner icon/badge children, and reliable state toggling so tapping it opens the notification drawer on mobile viewports (`< 1024px`).
- **FR-008 (Course Detail Navigation & Sticky Progress Bar Clearance — Req 9, Option A)**: On `/[locale]/courses/[slug]`, `CourseProgressBar.tsx` MUST anchor at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` and `CourseDetailClientView.tsx` MUST apply `pb-40 lg:pb-28` so both the sticky progress bar and the `h-16` (`4rem`) mobile/tablet bottom navigation bar remain visible and usable without overlap.

---

## 4. Formal User Stories with Acceptance Criteria

### User Story 1 — Visitor Header & Compact Preferences Menu (Priority: P0)
- **Given** an unauthenticated visitor on `/ar` or `/en`,
- **When** the top header renders and the visitor clicks the compact Preferences trigger (`data-testid="preferences-menu-trigger"`),
- **Then** no `زائر` / `Guest` badge is shown in the header, the Sign-In CTA links to `/auth/login`, and the dropdown opens immediately showing Theme, Language, and How It Works without any duplicate login block inside the menu.

### User Story 2 — Authenticated Learner & Admin Dropdowns (Priority: P0)
- **Given** an authenticated learner or administrator on any page,
- **When** they click `#user-menu-trigger`,
- **Then** the Radix dropdown transitions from `data-state="closed"` to `data-state="open"` and displays their profile identity, role-specific navigation links, preferences, and logout action.

### User Story 3 — Homepage Sequence & Promotional Cleanup (Priority: P0)
- **Given** a visitor loading `/ar` or `/en`,
- **When** the homepage renders,
- **Then** the Hero displays only its headline, subtitle, and primary CTA (with zero bottom bullet bar, payment method labels, or secondary scroll link), followed immediately by the single main grand-prize/draw card, followed immediately by the Courses catalog section (with `<ResumeHeroCard />` at the start of Courses for signed-in learners), with zero `<TheHookSection />`, zero lower 3-card draw row, and zero lower Ticket Ladder section.

### User Story 4 — Streamlined 4-Part Footer & Mobile Course Detail Clearance (Priority: P0)
- **Given** a user scrolling to the global footer or viewing `/[locale]/courses/[slug]` on a mobile/tablet viewport (`< 1024px`),
- **When** `Footer.tsx`, `HeaderHUD.tsx`, and `CourseProgressBar.tsx` render,
- **Then** the `ابدأ الآن` (`Start Now`) column and KNZiN description paragraph are absent from the footer, the retained footer elements appear in strict order (`1. KNZiN section` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name`), tapping `data-testid="mobile-bottom-nav-notifications"` opens `NotificationDrawer`, and `CourseProgressBar` sits cleanly at `bottom-[calc(4rem+env(safe-area-inset-bottom))]` above the `h-16` mobile bottom navigation bar without overlap.

---

## 5. Explicitly Out of Scope
- **Excluded from `021`**:
  - 400-day referral cookie persistence and course-part checkout dialog redesign (covered in Feature `022-referral-cookie-and-part-checkout`).
  - Interactive tour button removal inside `HowItWorksModal.tsx` (covered in Feature `023-interactive-tour-first-visit`).
  - Notification preference JSend persistence and backend queue/delivery consent enforcement (covered in Feature `024-notification-preferences-and-consent`).
  - Deleting `frontend/src/components/landing/TheHookSection.tsx` from disk (file is intentionally retained for existing isolated component tests).
  - Immersive lesson player (`/courses/[slug]/learn`) navigation behavior (`SiteFrame.tsx` intentionally hides global chrome inside `/learn`).

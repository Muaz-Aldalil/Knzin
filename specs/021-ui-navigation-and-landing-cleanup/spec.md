# Feature Specification: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign

**Feature Branch**: `021-ui-navigation-and-landing-cleanup`

**Created**: 2026-10-18 | **Updated**: 2026-10-18

**Status**: Approved for Implementation (Locked Requirements 1, 2, 3, 4, 5, 6, 7, and 9)

**Input**: Locked Ambiguity & Edge-Case Audit decisions for Requirements 1 (Option A), 2, 3 (Option A), 4 (Option A), 5 (Option A), 6 (Option A), 7, and 9 (Option A).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor Header Sign-In CTA, Compact Preferences Menu & Working Radix Dropdowns (Priority: P1)

An unauthenticated visitor browsing KNZiN sees a clear Sign-In call to action (`/auth/login`) alongside a compact Preferences/Settings trigger (`Theme`, `Language`, `How It Works`) with no misleading `زائر` (`Guest`) profile badge or duplicate guest login block inside the dropdown, while authenticated learners and administrators retain their full role-aware account dropdown (`#user-menu-trigger`) and every Radix dropdown/accordion opens reliably on click.

**Why this priority**: The global `[data-state="closed"] { pointer-events: none; }` CSS rule blocked all closed Radix triggers across the application, preventing both visitors and authenticated users from opening navbar dropdowns or course syllabus accordions.

**Independent Test**: Load `/ar` and `/en` as an unauthenticated visitor to verify the Sign-In CTA and compact `data-testid="preferences-menu-trigger"` open on click with no `زائر` badge, then sign in as a learner and an administrator to verify `#user-menu-trigger` opens and shows role-specific links.

**Acceptance Scenarios**:

1. **Given** an unauthenticated visitor on `/ar` or `/en`, **When** the top header renders and the visitor clicks `data-testid="preferences-menu-trigger"`, **Then** no `زائر` / `Guest` badge is shown in the header, the Sign-In CTA links to `/auth/login`, and the dropdown opens showing only Theme, Language, and How It Works.
2. **Given** an authenticated learner or administrator on any page, **When** they click `#user-menu-trigger`, **Then** the Radix dropdown transitions from `data-state="closed"` to `data-state="open"` and displays their profile identity, role-specific navigation links, preferences, and logout action.

---

### User Story 2 - Streamlined Homepage Sequence, Hero Bar Removal & Duplicate Draw Sections Removal (Priority: P1)

A visitor landing on `/[locale]` experiences a clean 3-stage storefront hierarchy (`1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog`) where the Hero bottom promotional bar (3 bullets, payment methods list, and duplicate scroll link), `<TheHookSection />`, the lower 3-card draw-track row, and the lower Ticket Ladder + 2 promo cards are removed, `<ResumeHeroCard />` appears inside the top of the Courses section for signed-in learners, and `<FaqAccordion />` remains below Courses.

**Why this priority**: Eliminates duplicate draw/promotional blocks between the Hero and the Course Catalog so visitors reach the main draw card and course catalog immediately.

**Independent Test**: Render `CatalogClientView.tsx` and `HeroGrandPrizeCountdown.tsx` and verify the Hero contains only its headline, subtitle, and primary CTA, followed immediately by the single main grand-prize/draw card, followed immediately by the Courses section (`#catalog-grid`) and `<FaqAccordion />`.

**Acceptance Scenarios**:

1. **Given** a visitor loading `/ar` or `/en`, **When** the Hero section renders, **Then** the 3 promotional bullets (`حقائب تطبيقية`, `تذاكر سحب مرفقة`, `سحوبات موثقة بتشفير SHA-256`), the payment methods list (`Visa / Mastercard`, `Apple Pay / Google Pay`, `USDT`), and the secondary scroll link (`تصفح الدورات المتاحة ↓`) are absent while the primary CTA (`استكشف الدورات المتاحة`) remains functional.
2. **Given** a visitor scrolling below the Hero, **When** the homepage sections render, **Then** only the single main grand-prize/draw card appears above the Courses section, `<TheHookSection />`, the lower 3-card draw row, and the lower Ticket Ladder section are absent, and `<ResumeHeroCard />` renders at the start of the Courses section for signed-in learners.

---

### User Story 3 - Streamlined 4-Part Global Footer (Priority: P2)

A visitor scrolling to the global footer sees a clean 4-part layout (`1. KNZiN section` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name: DigAge Solutions / ديجتال أيج`) with the "Start Now" (`ابدأ الآن`) column and the brief KNZiN description paragraph removed.

**Why this priority**: Removes redundant marketing text and duplicate CTA columns from the footer while preserving essential navigation, legal policies, social links, copyright, and company attribution.

**Independent Test**: Render `Footer.tsx` and verify the `ابدأ الآن` column and brand description paragraph are absent and the 4 retained sections appear in the exact required DOM order.

**Acceptance Scenarios**:

1. **Given** any public page with the global footer, **When** `Footer.tsx` renders, **Then** the "Start Now" (`ابدأ الآن`) column and brief KNZiN description paragraph are absent, and the retained content appears in strict order: `1. KNZiN section` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name`.

---

### User Story 4 - Mobile Notification Drawer Reliability & Course Detail Sticky Bar Clearance (Priority: P1)

A mobile or tablet user (`< 1024px`) tapping the notification bell in the bottom navigation bar reliably opens `NotificationDrawer.tsx`, and when viewing a course detail page (`/[locale]/courses/[slug]`), both the mobile bottom navigation bar (`h-16`) and the sticky `CourseProgressBar.tsx` remain visible and clickable without overlapping each other.

**Why this priority**: Fixes the non-responsive mobile notification button and prevents the fixed `bottom-0` `CourseProgressBar` from colliding with the `bottom-0` mobile bottom navigation bar on course detail pages.

**Independent Test**: On `< 1024px` viewports, tap `data-testid="mobile-bottom-nav-notifications"` to verify `NotificationDrawer` opens for both guests and signed-in users, and open `/[locale]/courses/[slug]` to verify `CourseProgressBar` sits at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` above the `z-[45]` mobile bottom bar.

**Acceptance Scenarios**:

1. **Given** a guest or authenticated user on a mobile viewport (`< 1024px`), **When** they tap `data-testid="mobile-bottom-nav-notifications"`, **Then** `NotificationDrawer` opens immediately showing the guest sign-in prompt or the authenticated user's notifications.
2. **Given** a user viewing `/[locale]/courses/[slug]` on mobile or tablet (`< 1024px`), **When** the page and sticky bars render, **Then** the top header and mobile bottom navigation bar remain visible and `CourseProgressBar` docks above the `4rem` mobile bottom navigation bar without obscuring any buttons or page content.

---

### Edge Cases

- **Closing Modal/Drawer Overlay Animation Smoothness**: Scoping `[data-state="closed"] { pointer-events: none; }` in `globals.css` must keep closing modal/sheet/drawer overlays non-interactive during exit animations (`[data-slot$="-overlay"][data-state="closed"]`) while never blocking closed trigger buttons.
- **`TheHookSection.tsx` File Retention**: `frontend/src/components/landing/TheHookSection.tsx` must remain on disk so existing isolated component tests continue to pass even though `CatalogClientView.tsx` no longer renders `<TheHookSection />`.
- **Immersive Lesson Player (`/courses/[slug]/learn`) Preservation**: Keeping navigation visible on course detail pages (`/[locale]/courses/[slug]`) must not alter `SiteFrame.tsx`'s intentional hiding of global navigation inside the immersive lesson player (`/[locale]/courses/[slug]/learn`).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST remove the visitor `زائر` (`Guest`) profile badge and guest login block from `HeaderHUD.tsx`, showing unauthenticated visitors a clear Sign-In CTA (`/auth/login`) and a compact Preferences trigger (`Theme`, `Language`, `How It Works`) while preserving the full role-aware account dropdown for authenticated learners and admins (Req 1, Option A).
- **FR-002**: System MUST fix `[data-state="closed"]` pointer-events rules in `frontend/src/app/globals.css` so closed Radix triggers (`DropdownMenuTrigger`, `AccordionItem`, `AccordionTrigger`, `DialogTrigger`, `SheetTrigger`, `DrawerTrigger`) remain interactive (`pointer-events: auto`) across all user states (Req 2).
- **FR-003**: System MUST remove the entire Hero bottom promotional bar (3 bullets, payment methods list, and duplicate secondary scroll link) from `CatalogClientView.tsx` while keeping the primary Hero CTA (Req 3, Option A).
- **FR-004**: System MUST keep the main grand-prize/draw card immediately below the Hero in `HeroGrandPrizeCountdown.tsx` and remove both the lower 3-card Monthly/Weekly/Daily draw row and the lower Ticket Ladder + 2 promo cards in `CatalogClientView.tsx` (Req 4, Option A).
- **FR-005**: System MUST remove `<TheHookSection />` from `CatalogClientView.tsx`, order the primary homepage sections as `1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog`, place `<ResumeHeroCard />` at the start of the Courses section for signed-in learners, and keep `<FaqAccordion />` below Courses (Req 5, Option A).
- **FR-006**: System MUST remove the "Start Now" (`ابدأ الآن`) column and brief KNZiN description paragraph from `Footer.tsx` and order the retained content strictly as `1. KNZiN section` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name` (Req 6, Option A).
- **FR-007**: System MUST fix the mobile bottom-navigation notification button (`HeaderHUD.tsx` & `NotificationDrawer.tsx`) with `z-[45]`, `touch-manipulation`, and `pointer-events-none` on inner icon/badge children so tapping it reliably opens `NotificationDrawer` on mobile viewports (Req 7).
- **FR-008**: System MUST keep top and mobile/tablet bottom navigation visible on `/[locale]/courses/[slug]`, dock `CourseProgressBar.tsx` at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30`, and set `CourseDetailClientView.tsx` bottom padding to `pb-40 lg:pb-28` so no navigation or CTA is obscured (Req 9, Option A).

### Key Entities

- **Header Navigation State (`HeaderHUD.tsx`)**: Differentiates unauthenticated visitor controls (Sign-In CTA + compact `preferences-menu-trigger`) from authenticated user controls (`#user-menu-trigger` + role-specific links) and manages the `z-[45]` mobile bottom navigation bar.
- **Homepage Section Sequence (`CatalogClientView.tsx` & `HeroGrandPrizeCountdown.tsx`)**: Enforces the 3-stage vertical flow (`1. Hero` $\rightarrow$ `2. Main prize/draw card` $\rightarrow$ `3. Courses/catalog` + `<FaqAccordion />`).
- **Footer 4-Part Structure (`Footer.tsx`)**: Renders `footer-section-knzin`, `footer-section-social`, `footer-section-copyright`, and `footer-section-company` in strict sequence.
- **Course Detail Sticky Bar (`CourseProgressBar.tsx`)**: Fixed bottom progress and bundle-purchase bar positioned above the mobile bottom navigation bar on `< 1024px` viewports.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of closed Radix triggers (`#user-menu-trigger`, `preferences-menu-trigger`, syllabus accordions, dialog triggers) open on the first click across guest, learner, and admin sessions.
- **SC-002**: 0% of unauthenticated visitors see a `زائر` (`Guest`) profile badge or duplicate sign-in block inside the preferences dropdown.
- **SC-003**: 100% of homepage renders follow the strict sequence `1. Hero (primary CTA only)` $\rightarrow$ `2. Single main prize/draw card` $\rightarrow$ `3. Courses/catalog` with zero duplicate draw rows, zero Ticket Ladder section, and zero `<TheHookSection />`.
- **SC-004**: 100% of global footer renders display the exact 4-part sequence (`1. KNZiN section` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name`) with zero `ابدأ الآن` column or brand description paragraph.
- **SC-005**: 100% of mobile taps on `data-testid="mobile-bottom-nav-notifications"` open `NotificationDrawer`, and 0px of overlap occurs between `CourseProgressBar` and the mobile bottom navigation bar on `/[locale]/courses/[slug]`.

## Assumptions

- Existing `/auth/login` route and authentication flows remain unchanged.
- `TheHookSection.tsx` remains on disk for existing isolated unit tests even though it is no longer mounted on the homepage.

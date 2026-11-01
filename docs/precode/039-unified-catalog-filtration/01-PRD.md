# 01 — Product Requirements Document (PRD): Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

## 1. Executive Summary & Value Proposition

KNZiN (`كنزين`) is a bilingual (Arabic/English) vocational micro-learning, promotional cash-draw, and 40% partner-commission platform. Currently, the main landing page course catalog (`/[locale]` — `CatalogClientView.tsx`) provides an inline search input and horizontal Apple-style sliding **Topic Category Tabs** (`All Courses`, `Mobile Repair`, `Auto Detailing`, etc.), while hardcoding course ordering (Free courses pinned first, followed by manual Admin `sort_order`) and displaying a static `sales_base_count` (`2,397`) that does not reflect real completed checkouts.

Feature `039-unified-catalog-filtration` unifies **Concept 1 (Existing Topic Category Tabs — *WHAT* subject to learn)** and **Concept 2 (New Funnel Ordering & Quick-Filter — *HOW* matching courses are ranked and narrowed)** into **one composable 2-axis filtration toolbar**:
1. **Row 1 — Inline Search + Funnel Control (`CatalogFilterControl.tsx`)**: Places a responsive Funnel trigger button directly beside the catalog search input. On Desktop (`>= 768px`), tapping the Funnel opens an anchored dropdown popover; on Mobile (`< 768px`), tapping the Funnel opens a swipeable bottom sheet (`Drawer`).
2. **6 Deterministic Ordering Modes (`Sort By`)**:
   - `featured` (**Featured / Default**): Pins free courses (`bundle_price_cents === 0`) first, followed by custom Admin `sort_order`.
   - `most_purchased` (**Most Purchased**): Ranks courses purely from highest to lowest authoritative purchase count (`sales_base_count + completed_purchases_count`).
   - `newest` (**Newest Added**): Ranks courses purely from most recently published (`created_at DESC`) to oldest.
   - `most_tickets` (**Most Draw Tickets Included**): Ranks courses purely from highest `bundle_promotional_tickets` to lowest.
   - `price_asc` (**Lowest Price First**): Ranks courses from Free (`$0.00`) to lowest USD bundle price to highest.
   - `price_desc` (**Highest Price First**): Ranks courses purely from highest USD bundle price to lowest.
3. **1-Tap Quick Filter (`Saved / Bookmarked`)**: Lets learners toggle `Saved / Bookmarked` inside the Funnel to narrow the catalog (and any active Category Tab or Search query) to courses bookmarked on their device (`useSavedCourses`).
4. **Row 2 — Existing Sliding Category Tabs (`100% Preserved`)**: Remains directly underneath Search + Funnel so users can combine **any Category Tab $\times$ Saved Quick-Filter $\times$ Sort Option $\times$ Search Query** simultaneously without losing their selected category.
5. **Authoritative Live Purchase Count (`sales_base_count + completed_purchases_count`)**: Combines each course's Admin starting social-proof count (`sales_base_count`) with real completed orders (`orders.status = 'completed'`) in `CatalogController` and `CourseResource`, flushing catalog cache automatically upon order fulfillment in `OrderService::fulfillOrder()`.

---

## 2. Target Personas & User Journeys

- **Persona 1 — Goal-Driven Vocational Learner (`Visitor / Student`)**:
  - Lands on `/ar` or `/en`, selects a topic tab (e.g., `صيانة الهواتف` / `Mobile Repair`), taps the Funnel button beside the search bar, and selects **Newest Added** or **Most Purchased** (or **Most Draw Tickets Included**) to immediately rank courses within that category—or toggles **Saved / Bookmarked** to review courses they previously bookmarked.
- **Persona 2 — Value & Ticket Maximizer (`Promotional Draw Participant`)**:
  - Wants to compare courses by included promotional draw tickets or budget (`Lowest Price First` / `Highest Price First`) across all categories or within a single category on a mobile viewport (`375px–430px`) using thumb-friendly `44px` bottom-sheet controls.
- **Persona 3 — Platform Administrator (`Admin`)**:
  - Retains full control over default `Featured` course ordering (`sort_order` + free-course pinning), custom category filter tabs (`Manage Filter Tabs` / `courses_display` CMS), and starting social-proof `sales_base_count`, while real completed checkouts automatically increment public `purchase_count` and boost `Most Purchased` ranking.

---

## 3. Functional Requirements (`FR-391` – `FR-397`)

- **FR-391 (P0 — Unified Search + Funnel Control Toolbar & Responsive Container)**:
  - Render a Funnel trigger button (`data-testid="catalog-funnel-trigger"`, `min-h-11`) directly inline beside `data-testid="catalog-inline-search-input"` inside `CatalogClientView.tsx` via a dedicated reusable `CatalogFilterControl.tsx` component.
  - Render an anchored Radix `DropdownMenu` popover on Desktop (`>= 768px`) and a swipeable Vaul `Drawer` bottom sheet on Mobile (`< 768px`) exposing the 6 Sort options, the `Saved / Bookmarked` quick-filter toggle (with live saved count), and a 1-click Reset action.
- **FR-392 (P0 — 6 Deterministic Sort Modes & Free-Course Pinning Rule)**:
  - Support `featured` (default), `most_purchased`, `newest`, `most_tickets`, `price_asc`, and `price_desc`.
  - Enforce Free-Course Pinning (`bundle_price_cents === 0` first) **strictly on `featured` (Default)**; when the user actively selects `most_purchased`, `newest`, `most_tickets`, `price_asc`, or `price_desc`, sort all matching courses purely by the selected criterion with deterministic tie-breakers (`sort_order ASC`, `slug ASC`).
- **FR-393 (P0 — Orthogonal Composition Across Category Tabs, Saved Filter, Search & Pagination)**:
  - Compose filtration deterministically in order: `Saved Quick-Filter -> Active Category Tab -> Inline Search Query -> Active Sort Mode -> Progressive Pagination`.
  - Preserve 100% of existing sliding Category Tabs (`catalog-category-filter-bar`, `catalog-category-slider-track`, `catalog-category-slider-pill`, `catalog-filter-tab-all`, `catalog-category-tab-panel`).
  - Update Category Tab counts (`All` and per-category badges) dynamically against the `Saved / Bookmarked` base pool when `savedOnly` is active while keeping all category tabs visible, and reset pagination (`visibleCoursesCount`) to `INITIAL_VISIBLE_COURSES` whenever `sortBy` or `savedOnly` changes.
- **FR-394 (P0 — Active Filter Status Indicator & Context-Aware Empty States)**:
  - Highlight `catalog-funnel-trigger` with solid high-contrast `bg-primary text-white` (`MASTER.md` Law 2 compliant; zero monochrome tint soup) whenever `sortBy !== 'featured' || savedOnly` is active, and display a compact active-filter summary bar (`data-testid="catalog-active-filters-bar"`) with a 1-click `Reset` action (`data-testid="catalog-reset-all-filters"`).
  - When `savedOnly` yields zero matching courses (globally or inside a selected category), render `data-testid="catalog-category-empty-state"` with localized saved-empty messaging and a button that clears `savedOnly` (and resets category to `'all'` when applicable).
- **FR-395 (P0 — Authoritative Combined Purchase Count & Cache Invalidation)**:
  - Update `CatalogController` (`index` and `show`) and `AdminCourseController` (`index` and `show`) to eager-count completed order items (`orders.status = 'completed'`) via `withCount(['orderItems as completed_purchases_count' => ...])` with zero N+1 queries.
  - Update `CourseResource.php` so `sales_base_count` remains the raw Admin starting integer while `purchase_count` and `sales_count` return `sales_base_count + completed_purchases_count` (and expose `completed_purchases_count`).
  - Support `?sort=featured|most_purchased|bestselling|newest|most_tickets|price_asc|price_desc` on `GET /api/v1/catalog/courses` and flush catalog cache immediately inside `OrderService::fulfillOrder()` and `AdminCourseService::clearCatalogCache()`.
- **FR-396 (P1 — Bilingual `ar` / `en` Localization & RTL/LTR Logical Layout)**:
  - Add complete Arabic and English translations under `catalog.*` in `frontend/messages/ar.json` and `frontend/messages/en.json` and enforce 100% CSS Logical Properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `text-start`) with `<bdi dir="ltr">` numeric isolation.
- **FR-397 (P0 — Strict `Do-Not-Remove` & Visual Law Preservation)**:
  - Keep `LatestThreeWinnersRow`, `HeroGrandPrizeCountdown`, `ResumeHeroCard`, CMS section titles, inline search + predictions + zero-dead-end related courses, sliding category tabs, `CourseCard` layout/buttons, progressive `More`/`Collapse` pagination, `PartnerPromoDarkCard`, `FaqAccordion`, and `CheckoutBottomSheet` 100% intact. Enforce zero `backdrop-blur` in `CatalogClientView.tsx` and zero external animation libraries.

---

## 4. Formal User Stories with Acceptance Criteria (`Given / When / Then`)

### User Story 1: Combining Category Tabs with Funnel Sorting (US-1 — Priority: P0)
- **Given** a visitor is viewing `/ar` or `/en` and selects a specific Category Tab (e.g., `Mobile Repair`),
- **When** the visitor opens the Funnel control beside the Search input and selects `Newest Added` (`newest`) or `Most Purchased` (`most_purchased`),
- **Then** the `Mobile Repair` Category Tab remains active, the Funnel button highlights in solid `bg-primary text-white`, the active sort summary appears with a 1-click Reset option, and the courses inside `Mobile Repair` immediately reorder purely by `created_at DESC` or `purchase_count DESC` (without forcing older/lower-count free courses above newer/more-purchased paid courses).

### User Story 2: Filtering by Saved / Bookmarked Courses Across Categories & Mobile Sheet (US-2 — Priority: P0)
- **Given** a learner on a mobile (`390px`) or desktop (`1280px`) viewport has bookmarked 2 courses using the `<Bookmark />` icon on `CourseCard.tsx`,
- **When** the learner taps the Funnel button (opening the bottom sheet on mobile or dropdown popover on desktop) and enables `Saved / Bookmarked`,
- **Then** only the 2 bookmarked courses are displayed (respecting the active Category Tab and Sort mode), Category Tab count badges reflect the bookmarked counts, and if the learner switches to a category with `0` bookmarked courses (or unbookmarks all courses), an empty state appears with a 1-click Reset button that restores the catalog cleanly.

### User Story 3: Live Combined Purchase Count (`sales_base_count + completed_purchases_count`) (US-3 — Priority: P0)
- **Given** Course A has `sales_base_count = 2400` with `0` completed orders and Course B has `sales_base_count = 2399` with `3` completed orders (`orders.status = 'completed'`, plus `2` unpaid `pending` orders),
- **When** `GET /api/v1/catalog/courses` is requested or a learner selects `Most Purchased` on the homepage,
- **Then** pending/unpaid orders are ignored, Course B exposes `purchase_count = 2402` (`2399 + 3`) and ranks above Course A (`purchase_count = 2400`), `AdminCourseController` continues to expose `sales_base_count = 2399` for editing, and completing a new order via `OrderService::fulfillOrder()` flushes the catalog cache immediately.

---

## 5. Explicitly Out of Scope

- Adding a fake `"Highest Rated"` sort option (rejected because `CourseResource` currently hardcodes `rating_score = 4.9` with no database reviews table).
- Removing, replacing, or merging Topic Category Tabs into the Funnel menu (the horizontal sliding Category Tabs remain visible on Row 2).
- Adding multi-select price range sliders, country filters (`MASTER.md` Law 4 bans country names), or unrequested quick-filter toggles beyond `Saved / Bookmarked`.
- Modifying checkout, payment gateway drivers, draw mechanics, or unrelated working-tree files (`InAppPdfReader.tsx`, `038-fullstack-performance-optimization`).

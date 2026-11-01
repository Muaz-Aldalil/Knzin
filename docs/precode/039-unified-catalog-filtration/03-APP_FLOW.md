# 03 — App Flow & UX State Machine (`03-APP_FLOW.md`): Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

## 1. Route & Endpoint Map

| Surface / Layer | Route / Endpoint | Access Guard | Purpose |
| :--- | :--- | :--- | :--- |
| **Public Storefront Catalog** | `/[locale]` (`#catalog`, `#catalog-grid`) | Public | Renders Inline Search + Funnel Control (`Row 1`), Sliding Category Tabs (`Row 2`), Active Filter Summary, and Filtered/Sorted Course Grid with progressive pagination. |
| **Public Course Detail** | `/[locale]/courses/[slug]` | Public | Displays single course details including authoritative combined `purchase_count` (`sales_base_count + completed_purchases_count`). |
| **Public Catalog List API** | `GET /api/v1/catalog/courses` | Public (`throttle:120,1`) | Returns active `CourseResource` collection with `purchase_count`, `completed_purchases_count`, `created_at`, `bundle_price_cents`, `bundle_promotional_tickets`, and optional `?sort=` allowlist ordering. |
| **Public Course Detail API** | `GET /api/v1/catalog/courses/{slug}` | Public (`throttle:120,1`) | Returns single `CourseResource` with `completed_purchases_count` included in `purchase_count`. |
| **Admin Courses List & Detail API** | `GET /api/v1/admin/courses` & `GET /api/v1/admin/courses/{id}` | `auth:sanctum`, `admin` | Preserves raw editable `sales_base_count` while exposing accurate combined `purchase_count` and `completed_purchases_count`. |
| **Order Fulfillment Service** | `OrderService::fulfillOrder()` (Webhook / Simulator) | Server-Internal Transaction | Transitions `orders.status` to `'completed'` and flushes catalog cache via `CatalogController::flushCatalogCache()`. |

---

## 2. Mermaid UX & System State Machine

```mermaid
flowchart TD
    A["Visitor / Learner Lands on /[locale]#catalog"] --> B["SSR Hydrates Initial Courses (Default: sortBy = 'featured', savedOnly = false, category = 'all')"]
    B --> C{"User Interacts With Catalog Controls"}
    C -->|"Taps Funnel Button (>= 768px Desktop)"| D["Opens Anchored Radix DropdownMenu Popover"]
    C -->|"Taps Funnel Button (< 768px Mobile)"| E["Opens Swipeable Vaul Bottom Sheet Drawer"]
    C -->|"Taps Sliding Category Tab"| F["Updates selectedCategory & Animates translate3d Pill"]
    C -->|"Types in Search Input"| G["Runs 3-Tier Relevance Search Engine"]
    D --> H["Selects Sort (6 Modes) and/or Toggles 'Saved / Bookmarked'"]
    E --> H
    H --> I["Base Pool Filter: savedOnly ? courses.filter(isSaved) : courses"]
    F --> I
    G --> I
    I --> J["Update Category Tab Badges from Base Pool & Filter by effectiveCategory"]
    J --> K{"Is Search Query Non-Empty?"}
    K -->|"No"| L["Apply sortCatalogCourses(categoryFiltered, sortBy)"]
    K -->|"Yes"| M["Rank Direct Matches; if sortBy != 'featured', Apply sortCatalogCourses(directMatches, sortBy)"]
    L --> N{"Matching Courses > 0?"}
    M --> N
    N -->|"Yes"| O["Reset visibleCount to INITIAL_VISIBLE_COURSES & Render CourseCard Grid + Active Filter Summary"]
    N -->|"No (Search Query Active)"| P["Render Zero-Dead-End Related Courses Fallback"]
    N -->|"No (savedOnly or Category Empty)"| Q["Render Context-Aware Empty State with 1-Click Reset Button"]
```

---

## 3. The 5-State UI Matrix

Every state of the unified catalog filtration workflow (`CatalogClientView.tsx` + `CatalogFilterControl.tsx`) is explicitly defined across `Idle`, `Loading`, `Success`, `Error`, and `Empty`:

| UI State | Visual & Behavioral Specification |
| :--- | :--- |
| **1. Idle** | **Search + Funnel Row**: Search input rests at `h-11` (`bg-surface border-border-subtle`); Funnel trigger button rests beside it (`h-11 px-3.5 rounded-xl bg-surface hover:bg-surface-secondary text-content-primary border border-border-subtle`) displaying the Funnel icon and localized `"فلترة وترتيب"` / `"Sort & Filter"` label. `sortBy` is `'featured'`, `savedOnly` is `false`, `selectedCategory` is `'all'`, and no active-filter reset strip is shown. |
| **2. Loading / Pending** | **Initial / Refetch Loading**: When `isLoading` is true (no SSR `initialCourses`), renders the centered `<Loader2 className="w-8 h-8 animate-spin text-primary" />` indicator and 3 pulsing card skeletons (`h-80 rounded-2xl bg-surface border-border-subtle animate-pulse`). Switching sorts, toggling `Saved / Bookmarked`, or tapping Category Tabs executes synchronously in `< 16ms` without skeleton flashes. |
| **3. Success** | **Filtered & Sorted Grid**: Funnel button switches to solid `bg-primary text-white font-bold` whenever `sortBy !== 'featured' || savedOnly` is active; `data-testid="catalog-active-filters-bar"` displays the active sort/saved criteria + 1-click Reset; Category Tab counts reflect the active base pool; `CourseCard` grid renders the reordered courses with accurate combined `purchase_count`, resetting progressive pagination cleanly. |
| **4. Error / Rejection** | **Catalog API Failure / Malformed Query**: If `/api/v1/catalog/courses` fails on client refetch, renders the centered error card (`AlertCircle`, localized message, `min-h-[44px]` `Retry` button calling `refetch()`). If an invalid `?sort=unknown` query reaches `CatalogController::index`, the backend safely normalizes it to `'featured'` (`HTTP 200`) rather than throwing a `500` SQL error. If `localStorage` is blocked/corrupted, `useSavedCourses` safely degrades to an empty array without crashing. |
| **5. Empty** | **3 Distinct Zero-Result Recoveries**: (a) **Platform Empty (`courses.length === 0`)**: Renders `BookOpen` illustration + `Refresh List` CTA. (b) **Saved / Category Empty (`filteredCourses.length === 0` without search)**: Renders `data-testid="catalog-category-empty-state"` with context-specific copy (`noSavedCourses`, `noSavedCoursesInCategory`, or `noCoursesInCategory`) and a primary `min-h-[40px]` Reset button clearing `savedOnly` and/or `selectedCategory`. (c) **Search Empty**: Preserves the existing Zero-Dead-End Related Courses fallback (`catalog-search-fallback-suggestions`). |

---

## 4. Session & Auth Sequence

- **Public & Guest Access (`100% Unauthenticated Compatible`)**:
  - Sorting (`6` modes), Category Tabs, Inline Search, and `Saved / Bookmarked` (`localStorage` `knzin_saved_courses_v1`) work identically for unauthenticated visitors and authenticated learners without requiring login or redirects.
- **Authenticated Learner Overlay**:
  - When an authenticated learner (`knzin_auth_token`) browses `/[locale]`, `useLearnerDashboard()` hydrates `enrolledMap` so owned courses continue displaying `Full Bundle Owned` / `Continue Learning` progress bars regardless of active sort or filter.

---

## 5. Edge & Resilience Protocols

- **Live Bookmark Unsave While `Saved / Bookmarked` Filter Is Active**:
  - Because `useSavedCourses()` dispatches and listens to `knzin_saved_courses_changed` on `window`, tapping the `<Bookmark />` icon on a `CourseCard` to unsave it while `savedOnly === true` immediately updates `filteredCourses` and Category Tab counts—transitioning smoothly to the `Saved Empty State` with a 1-click `Reset` button if the last saved course is removed.
- **Free Course Ordering Consistency (`A5` Owner Decision)**:
  - On `featured` (Default), free courses (`bundle_price_cents === 0`) remain pinned at index `0` ahead of paid courses.
  - On `newest`, `most_purchased`, `most_tickets`, `price_asc`, and `price_desc`, free courses participate purely by their actual `created_at`, `purchase_count`, `bundle_promotional_tickets`, or `$0.00` `bundle_price_cents` so explicit user sorting is 100% honest and predictable.
- **Viewport Resize Mid-Open (`Desktop <-> Mobile`)**:
  - `CatalogFilterControl.tsx` binds a shared `open` state across Desktop `DropdownMenu` and Mobile `Drawer` switched via `useMediaQuery('(min-width: 768px)')`, ensuring clean overlay dismissal and zero stuck Radix `[data-state="closed"]` pointer-event locks.

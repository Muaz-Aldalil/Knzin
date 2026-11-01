# Quality Checklist: Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

**Feature ID**: `039-unified-catalog-filtration`  
**Checklist Version**: 1.1.0  
**Status**: Verified & Converged (`16/16` Quality Gates Passed)

---

## 1. Unified Single Cone `<Select>` Dropdown Filtration UX (`Categories + Sort + Saved`)
- [x] Funnel Cone `<SelectTrigger>` (`data-testid="catalog-funnel-trigger"`) renders inline beside `data-testid="catalog-inline-search-input"` at `44px` (`h-11`) height on both Arabic (`RTL`) and English (`LTR`) routes.
- [x] Clicking the Cone/Funnel trigger opens a non-modal (`modal={false}`) anchored `<SelectPopover>` / `<SelectListBox>` dropdown across all viewports (Desktop & Mobile) where clicking any item immediately filters/reorders the courses and auto-closes the dropdown in 1 click (zero modal popup / zero Vaul `Drawer`).
- [x] The previous horizontal category pills bar (`catalog-category-filter-bar` + sliding-pill DOM/state/ResizeObserver code) is 100% deleted from `CatalogClientView.tsx`, and all dynamic Course Categories (`All Courses` + Admin CMS `custom_categories` + multi-category `course.categories` / `category_ar` / `category_en`, honoring `coursesCms.show_category_filter`) are rendered inside the Cone `<Select>` dropdown with identical multi-category matching behavior.
- [x] All connected Admin Dashboard category management files (`CourseFiltersSelector.tsx`, `ManageCourseFiltersModal.tsx`, `/admin/courses*`, `/admin/landing/courses-display`, `CmsFormLayout.tsx`, `types/cms.ts`) remain 100% untouched and fully functional.
- [x] All 6 Sort modes work deterministically: `Featured / Default`, `Most Purchased`, `Newest Added`, `Most Draw Tickets Included`, `Lowest Price First`, and `Highest Price First`.
- [x] Free courses (`bundle_price_cents === 0`) are pinned first **only** on `Featured / Default`, and follow pure chosen ordering on all other 5 sort modes.
- [x] Toggling `Saved / Bookmarked` filters courses via `useSavedCourses()`, composes simultaneously with any active Category option, Search query, and Sort mode, and dynamically updates Category badge counts inside the dropdown while keeping all category options visible.
- [x] Active non-default Category, Sort, or `Saved / Bookmarked` highlights the Funnel button in solid `bg-primary text-white`, displays `data-testid="catalog-active-filters-bar"`, and provides a 1-click `Reset` button (`data-testid="catalog-reset-all-filters"`).
- [x] Selecting a Category or `Saved / Bookmarked` state with `0` matching courses displays `data-testid="catalog-category-empty-state"` with context-appropriate copy and a Reset button that restores courses cleanly.

## 2. Backend Purchase Count Integrity, Cache-Bypass DoS Shield & Cache Invalidation
- [x] `CourseResource` computes `purchase_count = sales_base_count + completed_purchases_count` while keeping `sales_base_count` as the raw Admin-editable baseline integer.
- [x] Only orders with `orders.status = 'completed'` are counted in `completed_purchases_count` (`pending`, `expired`, and `failed` orders contribute `0`).
- [x] `GET /api/v1/catalog/courses?sort=...` uses a single-key versioned active-courses cache (`catalog_courses_active_v{N}`), supports all allowlisted sort keys, caps `$category` to 120 chars, and safely normalizes unrecognized sort values to `'featured'` with zero SQL errors and zero Cache-Bypass DoS queries.
- [x] Completing an order in `OrderService::fulfillOrder()` and updating a course in `AdminCourseService` both invoke `CatalogController::flushCatalogCache()` immediately.

## 3. `MASTER.md` Visual Laws, RTL Logical CSS & `Do-Not-Remove` Preservation
- [x] Zero monochrome same-color background tinting (`bg-primary/10 text-primary`, etc.) and zero pill-bordered/icon-prefixed text badges (`MASTER.md` Laws 1 & 2).
- [x] Zero `backdrop-blur` classes and zero external animation libraries in `select-dropdown.tsx`, `CatalogClientView.tsx`, and `CatalogFilterControl.tsx`.
- [x] 100% CSS Logical Properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `text-start`) and `<bdi dir="ltr">` numeric isolation, with all locked sibling sections (`LatestThreeWinnersRow`, `HeroGrandPrizeCountdown`, `ResumeHeroCard`, CMS headings, search predictions & related courses fallback, `CourseCard` layout/buttons, progressive `More`/`Collapse` pagination, `PartnerPromoDarkCard`, `FaqAccordion`, and `CheckoutBottomSheet`) 100% intact.

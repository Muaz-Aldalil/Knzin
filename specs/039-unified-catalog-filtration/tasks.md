# Tasks: Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

**Feature ID**: `039-unified-catalog-filtration`  
**Tasks Version**: 1.1.0  
**Status**: Completed & Verified (`T001`–`T011` Passed)

---

## Phase 1: Backend Authoritative Purchase Count, Sort Allowlist & Versioned Cache Shield
- [x] T001 [US3] Update `backend/app/Models/Course.php` and `backend/app/Http/Resources/CourseResource.php` to centralize `scopeWithCompletedPurchasesCount()`, `loadCompletedPurchasesCount()`, and `effectivePurchaseCount()`, exposing `completed_purchases_count` and setting `purchase_count` & `sales_count` to `sales_base_count + completed_purchases_count` while preserving raw `sales_base_count` (`FR-395`).
- [x] T002 [US1] [US3] Update `backend/app/Http/Controllers/CatalogController.php` with `CACHE_VERSION_KEY`, `ALLOWED_SORTS`, single-key versioned active-catalog caching (`catalog_courses_active_v{N}` preventing `?category=` / `?limit=` Cache-Bypass DoS), `120`-char category cap, deterministic 6-mode `sortCoursesCollection()`, and `flushCatalogCache()` (`FR-393`, `FR-395`).
- [x] T003 [P] [US3] Update `backend/app/Http/Controllers/Admin/AdminCourseController.php` (`index`, `show`, `update`) to reuse `Course::scopeWithCompletedPurchasesCount()` / `loadCompletedPurchasesCount()` (`FR-395`).
- [x] T004 [US3] Update `backend/app/Services/OrderService.php` (`fulfillOrder`) and `backend/app/Services/Admin/AdminCourseService.php` (`clearCatalogCache`) to invoke `CatalogController::flushCatalogCache()` (`FR-395`).

## Phase 2: Bilingual Localization (`ar` / `en`), Reusable `<Select>` Primitive & Type Contract
- [x] T005 [P] [US1] [US2] Update `frontend/messages/ar.json` and `frontend/messages/en.json` under `catalog` with bilingual labels for Categories heading, Cone trigger, 6 sort options, `Saved / Bookmarked` filter, active summary prefixes, Reset action, and saved-courses empty states (`FR-391`, `FR-396`).
- [x] T006 [P] [US1] [US3] Update `CourseData` in `frontend/src/components/catalog/CourseCard.tsx` to include optional `created_at?: string | null` and `completed_purchases_count?: number` (`FR-393`, `FR-397`).
- [x] T007 [US1] Create `frontend/src/components/ui/select-dropdown.tsx` providing reusable non-modal (`modal={false}`) `Select`, `SelectTrigger` (with `<ChevronDown />`), `SelectPopover`, `SelectListBox`, `SelectSection`, `SelectHeader`, `SelectSeparator`, `SelectItem`, and 2-tone `FunnelConeIcon` (`FR-391`, `FR-396`).

## Phase 3: Unified Cone Dropdown Control & Deletion of Previous Horizontal Category Bar
- [x] T008 [US1] [US2] Create `frontend/src/components/catalog/CatalogFilterControl.tsx` exporting `buildCatalogCategoryOptions()`, `filterCoursesByCategory()`, `isCatalogSortOption()`, O(N) Schwartzian `sortCatalogCourses()`, and memoized `<CatalogFilterControl />` rendering Dynamic Categories + 6 Sort Options + `Saved / Bookmarked` + `Reset` inside the single 1-click Cone `<Select>` dropdown (`FR-391`–`FR-394`, `FR-396`).
- [x] T009 [US1] [US2] Update `frontend/src/components/catalog/CatalogClientView.tsx` to delete the entire previous horizontal category pills bar (`catalog-category-filter-bar` + sliding-pill refs/state/ResizeObserver) and wire unified Cone `<Select>` filtration beside `catalog-inline-search-input` while leaving all Admin Dashboard files and `Do-Not-Remove` catalog sections 100% untouched (`FR-391`–`FR-394`, `FR-397`).

## Phase 4: Full-Stack Verification & Invariant Gates
- [x] T010 [P] [US3] Create `backend/tests/Feature/CatalogFiltrationAndPurchaseCountTest.php` (`11 tests, 65 assertions`) verifying combined purchase count, pending/failed order exclusion, raw `sales_base_count` preservation, all 6 `?sort=` modes, cache invalidation, and zero-query Cache-Bypass DoS protection (`FR-393`, `FR-395`).
- [x] T011 [US1] [US2] [US3] Create `frontend/src/tests/UnifiedCatalogFiltrationInvariants.test.ts` and update category UI assertions in `frontend/src/tests/CourseCategoryFiltrationInvariants.test.ts`, verifying TypeScript compilation (`tsc --noEmit`) and full invariant pass (`FR-391`–`FR-397`).

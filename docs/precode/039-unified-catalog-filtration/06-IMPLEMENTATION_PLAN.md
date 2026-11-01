# 06 — Implementation Plan (`06-IMPLEMENTATION_PLAN.md`): Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Backend Purchase Count Subquery, Sort Allowlist & Cache Flush"] --> P2["Phase 2: Bilingual i18n Messages (ar.json & en.json) & CourseData Types"]
    P2 --> P3["Phase 3: Reusable CatalogFilterControl (Desktop Popover + Mobile Drawer + Pure Sort Engine)"]
    P3 --> P4["Phase 4: CatalogClientView Integration (2-Axis Composition, Saved Counts & Empty States)"]
    P4 --> P5["Phase 5: Automated PHPUnit Feature Tests, TypeScript Check & Frontend Invariant Suite"]
```

---

## 2. Phase 1: Backend Authoritative Purchase Count, Sort Modes & Cache Invalidation

- [x] **Task 1.1**: Update `backend/app/Http/Resources/CourseResource.php`:
  - Keep `'sales_base_count' => (int) ($this->sales_base_count ?? 2397)` as the raw Admin-editable base integer.
  - Add `'completed_purchases_count' => (int) ($this->completed_purchases_count ?? 0)` and compute `'purchase_count'` and `'sales_count'` as `$salesBaseCount + $completedPurchasesCount`.
- [x] **Task 1.2**: Update `backend/app/Http/Controllers/CatalogController.php` and `backend/app/Http/Controllers/Admin/AdminCourseController.php`:
  - Define `CatalogController::ALLOWED_SORTS = ['featured', 'most_purchased', 'bestselling', 'newest', 'most_tickets', 'price_asc', 'price_desc']` (normalizing unknown values safely to `'featured'`) and add `CatalogController::flushCatalogCache()`.
  - Add `withCount(['orderItems as completed_purchases_count' => fn ($q) => $q->whereHas('order', fn ($oq) => $oq->where('status', 'completed'))])` to `CatalogController::index()`, `CatalogController::show()`, and `AdminCourseController` (`index` & `show`).
  - Apply deterministic ordering in `CatalogController::index()` matching all 6 sort modes (`featured` pins `bundle_price_cents = 0` first then `sort_order ASC`; `most_purchased`/`bestselling` orders by `(COALESCE(sales_base_count, 2397) + completed_purchases_count) DESC`; `newest` orders by `created_at DESC`; `most_tickets` orders by `bundle_promotional_tickets DESC`; `price_asc` orders by `bundle_price_cents ASC`; `price_desc` orders by `bundle_price_cents DESC`).
- [x] **Task 1.3**: Update `backend/app/Services/Admin/AdminCourseService.php` and `backend/app/Services/OrderService.php`:
  - Delegate `AdminCourseService::clearCatalogCache()` to `CatalogController::flushCatalogCache()`.
  - Call `CatalogController::flushCatalogCache()` inside `OrderService::fulfillOrder()` alongside `Cache::forget('knzin_activity_feed')` so newly completed orders immediately increment public `purchase_count`.

---

## 3. Phase 2: Bilingual Localization (`ar.json` & `en.json`) & `CourseData` Contract

- [x] **Task 2.1**: Update `frontend/messages/ar.json` and `frontend/messages/en.json` under `catalog`:
  - Add keys for Funnel trigger (`filterAndSort`), section headers (`sortByHeading`, `quickFiltersHeading`), the 6 sort labels (`sortFeatured`, `sortMostPurchased`, `sortNewest`, `sortMostTickets`, `sortPriceAsc`, `sortPriceDesc`), `savedCoursesFilter`, `resetAllFilters`, `activeFilterSummary`, `noSavedCourses`, and `noSavedCoursesInCategory`.
- [x] **Task 2.2**: Update `CourseData` interface in `frontend/src/components/catalog/CourseCard.tsx`:
  - Add optional `created_at?: string | null;` and `completed_purchases_count?: number;` fields without altering any JSX or styling in `CourseCard.tsx`.

---

## 4. Phase 3: Reusable `CatalogFilterControl.tsx` & Pure Sorting Engine

- [x] **Task 3.1**: Create `frontend/src/components/catalog/CatalogFilterControl.tsx` (with 3-line header comment `Purpose | Reused In | Key Props`):
  - Export `CatalogSortOption` (`'featured' | 'most_purchased' | 'newest' | 'most_tickets' | 'price_asc' | 'price_desc'`) and pure `sortCatalogCourses(courses: CourseData[], sortBy: CatalogSortOption): CourseData[]` enforcing free-course pinning strictly on `'featured'` and pure criterion ordering on all other modes.
  - Render `data-testid="catalog-funnel-trigger"` (`h-11 min-h-[44px]`, solid `bg-primary text-white` when `sortBy !== 'featured' || savedOnly`, neutral `bg-surface border-border-subtle` when idle — zero monochrome tint soup, zero `backdrop-blur`).
  - Render anchored Radix `DropdownMenu` on Desktop (`>= 768px`) and swipeable Vaul `Drawer` bottom sheet on Mobile (`< 768px`, `min-h-11` option buttons, `safe-area-inset-bottom` padding) with the 6 Sort options, `Saved / Bookmarked` toggle + count, and 1-click Reset action.

---

## 5. Phase 4: `CatalogClientView.tsx` 2-Axis Composition & Empty-State Recovery

- [x] **Task 4.1**: Integrate `<CatalogFilterControl />` into `frontend/src/components/catalog/CatalogClientView.tsx`:
  - Place `<CatalogFilterControl />` inline beside `data-testid="catalog-inline-search-input"` (`flex items-center gap-2.5`) inside `data-testid="catalog-inline-search-bar"`.
  - Render `data-testid="catalog-active-filters-bar"` with borderless inline status typography (`MASTER.md` Law 1) and `data-testid="catalog-reset-all-filters"` whenever `sortBy !== 'featured' || savedOnly` is active.
  - Wire `useSavedCourses()` so `savedOnly` filters the base pool, updates Category Tab badge counts dynamically while keeping all category tabs visible, applies `sortCatalogCourses()` across both browse and non-default search states, resets `visibleCoursesCount` on sort/saved change, and provides context-aware Reset behavior in `data-testid="catalog-category-empty-state"`.
  - Preserve 100% of existing `Do-Not-Remove` elements and `CourseCategoryFiltrationInvariants.test.ts` assertions (including zero `backdrop-blur` and zero external animation libraries).

---

## 6. Phase 5: Quality Verification, Negative Testing & Pre-Flight Clearance

- [x] **Task 5.1**: Create `backend/tests/Feature/CatalogFiltrationAndPurchaseCountTest.php` verifying:
  - Combined `purchase_count = sales_base_count + completed_purchases_count` excludes `pending`/`failed` orders, preserves raw `sales_base_count` for Admin edits, flushes cache on `OrderService::fulfillOrder()`, and orders courses accurately across all allowlisted `?sort=` modes while falling back safely on unknown sort values.
- [x] **Task 5.2**: Create `frontend/src/tests/UnifiedCatalogFiltrationInvariants.test.ts` and run full regression gates:
  - Test `sortCatalogCourses()` across all 6 sort modes (verifying free-course pinning on `featured` vs pure ordering on `newest`, `most_purchased`, `most_tickets`, `price_asc`, `price_desc`), verify `CatalogFilterControl.tsx` & `CatalogClientView.tsx` structural/RTL/token invariants, and verify `CourseCategoryFiltrationInvariants.test.ts` + `npx tsc --noEmit` pass with `0` errors.

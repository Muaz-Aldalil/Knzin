# Implementation Plan: Unified Course Catalog Filtration & Sorting (`039-unified-catalog-filtration`)

**Feature ID**: `039-unified-catalog-filtration`  
**Plan Version**: 1.1.0  
**Status**: Implemented & Verified  
**Specification**: [`specs/039-unified-catalog-filtration/spec.md`](file:///d:/Work%20Projects/Knzin%20Project/specs/039-unified-catalog-filtration/spec.md)  
**Pre-Coding Blueprint**: [`docs/precode/039-unified-catalog-filtration/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/039-unified-catalog-filtration/)

---

## 1. Architectural Overview & Stack Alignment

- **Frontend Stack**: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + `next-intl` + `@radix-ui/react-dropdown-menu` (`@/components/ui/select-dropdown`) + `lucide-react` (`0` new npm dependencies).
- **Backend Stack**: Laravel 11/12 REST API + Eloquent ORM + MySQL 8+ / MariaDB + Laravel Versioned Cache.
- **Schema Impact**: **Zero database migrations required**. Reuses existing indexed tables (`courses`, `order_items`, `orders`).

---

## 2. Exact File Map (`CREATE + MODIFY + DELETE = TOTAL`)

```text
d:\Work Projects\Knzin Project\
├── backend/
│   ├── app/
│   │   ├── Models/
│   │   │   └── Course.php                                                 # [MODIFY] Add DEFAULT_SALES_BASE_COUNT, scopeWithCompletedPurchasesCount(), loadCompletedPurchasesCount(), effectivePurchaseCount()
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   │   ├── CatalogController.php                                  # [MODIFY] Single-key versioned active-catalog cache (Cache-Bypass DoS shield), ALLOWED_SORTS, 120-char category cap, 6 sort modes & flushCatalogCache()
│   │   │   │   └── Admin/
│   │   │   │       └── AdminCourseController.php                          # [MODIFY] Reuse withCompletedPurchasesCount() / loadCompletedPurchasesCount() on index(), show(), update()
│   │   │   └── Resources/
│   │   │       └── CourseResource.php                                     # [MODIFY] Expose completed_purchases_count; compute purchase_count = sales_base_count + completed_purchases_count
│   │   └── Services/
│   │       ├── OrderService.php                                           # [MODIFY] Call CatalogController::flushCatalogCache() inside fulfillOrder()
│   │       └── Admin/
│   │           └── AdminCourseService.php                                 # [MODIFY] Delegate clearCatalogCache() to CatalogController::flushCatalogCache()
│   └── tests/
│       └── Feature/
│           └── CatalogFiltrationAndPurchaseCountTest.php                  # [CREATE] 11 feature tests (65 assertions) verifying purchase count, 6 sort modes, cache flush & zero-query Cache-Bypass DoS resistance
│
└── frontend/
    ├── messages/
    │   ├── ar.json                                                        # [MODIFY] Add Arabic catalog Cone Select categories, 6 sort labels, saved filter, summary & empty-state strings
    │   └── en.json                                                        # [MODIFY] Add English catalog Cone Select categories, 6 sort labels, saved filter, summary & empty-state strings
    └── src/
        ├── components/
        │   ├── ui/
        │   │   └── select-dropdown.tsx                                    # [CREATE] Reusable non-modal (modal={false}) Select, SelectTrigger, SelectPopover, SelectListBox, SelectItem & FunnelConeIcon primitive
        │   └── catalog/
        │       ├── CatalogFilterControl.tsx                               # [CREATE] Unified Cone Select Dropdown (Categories + 6 Sort Options + Saved + Reset) + pure buildCatalogCategoryOptions(), filterCoursesByCategory() & O(N) sortCatalogCourses()
        │       ├── CatalogClientView.tsx                                  # [MODIFY] Delete old horizontal category tabs bar + sliding-pill code; wire unified Cone Select filtration beside Search
        │       └── CourseCard.tsx                                         # [MODIFY] Add optional created_at & completed_purchases_count to CourseData TypeScript interface
        └── tests/
            ├── UnifiedCatalogFiltrationInvariants.test.ts                 # [CREATE] Unit-test sortCatalogCourses(), buildCatalogCategoryOptions(), filterCoursesByCategory() + assert old bar deletion & Admin preservation
            └── CourseCategoryFiltrationInvariants.test.ts                 # [MODIFY] Update category UI assertions to verify Cone dropdown category filtration & untouched Admin Dashboard files
```

- **File Count Reconciliation**: `4 CREATED + 11 MODIFIED + 0 DELETED = 15 TOTAL` application/test files (plus decision/spec updates in `DECISIONS.md` and `specs/039-unified-catalog-filtration/*`).
- **Admin Dashboard Preservation**: Zero edits made to `CourseFiltersSelector.tsx`, `ManageCourseFiltersModal.tsx`, `CmsFormLayout.tsx`, `types/cms.ts`, `/admin/courses*`, or `/admin/landing/courses-display`.

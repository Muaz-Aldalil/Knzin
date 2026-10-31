# Feature Specification: Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

**Feature ID**: `033-admin-course-pricing-card-sync`  
**Specification Version**: 1.0.0  
**Created**: 2026-10-31  
**Status**: Approved & Clarified (0 Open Ambiguities)  
**Pre-Coding Blueprint**: [`docs/precode/033-admin-course-pricing-card-sync/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/033-admin-course-pricing-card-sync/)

---

## 1. Executive Summary

This feature specification formalizes the full-stack synchronization of course bundle pricing, optional original ("compare-at") pricing, and derived per-part pricing across Admin Course Management (`/[locale]/admin/courses/[id]` and `/[locale]/admin/courses/new`), the Course Card (`CourseCard.tsx`), the Checkout sheet (`CheckoutBottomSheet.tsx`), `CourseResource`, and `CourseCatalogSeeder`:

1. **Authoritative Bundle Price & Exact Per-Part Redistribution**:
   - `courses.bundle_price_cents` is the single authoritative price input.
   - Whenever the Full Bundle Price is set or updated (or parts are added/deleted), `bundle_price_cents` is divided across all $N$ parts (`intdiv(bundle_price_cents, N)`), with remainder cents (`+1¢`) assigned to the lowest `part_number`s so that $\sum \text{part\_price\_cents} = \text{bundle\_price\_cents}$ (e.g., `$13.00` across `6` parts $\rightarrow$ `$2.17` on Parts 1–4 and `$2.16` on Parts 5–6).
2. **Dynamic Green Promotional Badge on `CourseCard.tsx`**:
   - When `original_bundle_price_cents` (`compare_at_price_cents`) is set and strictly greater than `bundle_price_cents` (e.g., `$13.00` bundle with `$17.00` original price and `12` tickets), the green badge displays:
     - English: `$13.00 instead of $17.00 • 12 draw tickets`
     - Arabic: `$13.00 بدلاً من $17.00 • 12 تذاكر سحب`
   - When `original_bundle_price_cents` is unset or `0`, the green badge displays only the included tickets:
     - English: `12 included draw tickets`
     - Arabic: `12 تذاكر سحب مرفقة`
3. **Real-Time Admin Card Preview (`[id]/page.tsx` & `new/page.tsx`)**:
   - In both the Edit Course and Create New Course pages, the live `<CourseCard>` preview calculates `part_price_cents = Math.ceil(bundleCents / partsCount)` and passes `bundle_price_cents` and nullable `original_bundle_price_cents` directly from the form inputs so typing `$13.00` and `$17.00` immediately shows `Part ($2.17)`, `Buy Bundle ($13.00)`, and `$13.00 instead of $17.00 • 12 draw tickets`.
4. **Universal `CourseResource` & Seeder Consistency**:
   - `CourseResource.php` and `CatalogController.php` resolve `part_price_cents` using `MAX(part_price_cents)` (falling back to `$this->parts->max('part_price_cents')` when `parts` are loaded), ensuring `/api/v1/admin/courses/{id}` and `/api/v1/courses` always expose `$2.17` (`217¢`) for a `$13.00` 6-part course.
   - `CourseCatalogSeeder.php` sets `compare_at_price_cents = 0` by default and derives each part's `part_price_cents` from `bundle_price_cents`.

---

## 2. User Stories & Acceptance Criteria (`Given / When / Then`)

### User Story 1: Admin Live Card Preview & Saved Pricing Synchronization (US-1 — Priority: P0)
- **Given** an Admin opens `/en/admin/courses/[id]` for a 6-part course and toggles **Card Preview**,
- **When** the Admin enters `Full Bundle Price = 13.00`, `Original Price = 17.00`, and `Promotional Raffle Tickets = 12`,
- **Then** the Course Card immediately displays `$13.00`, `$17.00` struck-through, `$13.00 instead of $17.00 • 12 draw tickets`, `Part ($2.17)`, and `Buy Bundle ($13.00)`—with zero `$10`, `$12`, or `$2.00` strings.

### User Story 2: Optional Original Price Hidden When Empty (US-2 — Priority: P0)
- **Given** an Admin leaves **Original Price (USD $) - Optional** empty (or `0`) on a `$13.00` course with `12` tickets,
- **When** the Course Card renders in Admin Preview or on the public catalog,
- **Then** no struck-through price is rendered, and the green badge displays `12 included draw tickets` (`12 تذاكر سحب مرفقة`).

### User Story 3: Backend Redistribution, `CourseResource` & Seeder Consistency (US-3 — Priority: P0)
- **Given** a 6-part course is saved with `bundle_price_cents = 1300` (`$13.00`),
- **When** `AdminCourseService::updateCourse()` runs,
- **Then** Parts 1–4 have `part_price_cents = 217` (`$2.17`) and Parts 5–6 have `part_price_cents = 216` (`$2.16`) such that $\sum \text{part\_price\_cents} = 1300\text{¢}$, and `CourseResource` returns `part_price_cents: 217` on both `/api/v1/admin/courses/{id}` and `/api/v1/courses`.

---

## 3. Functional Requirements (`FR-331` – `FR-336`)

- **FR-331**: Update `CourseCard.tsx` and `frontend/messages/{en,ar}.json` to render `catalog.bundleValueWithOriginal` (`{price} instead of {originalPrice} • {tickets} draw tickets` / `{price} بدلاً من {originalPrice} • {tickets} تذاكر سحب`) when `originalBundleCents > bundle_price_cents`, and `catalog.bundleValueNote` (`{tickets} included draw tickets` / `{tickets} تذاكر سحب مرفقة`) otherwise.
- **FR-332**: Update `frontend/src/app/[locale]/admin/courses/[id]/page.tsx` and `frontend/src/app/[locale]/admin/courses/new/page.tsx` so the `<CourseCard>` preview computes `part_price_cents` using `Math.ceil(bundleCents / partsCount)` and passes live `bundle_price_cents` and nullable `original_bundle_price_cents`.
- **FR-333**: Update `backend/app/Http/Resources/CourseResource.php` and `backend/app/Http/Controllers/CatalogController.php` so `part_price_cents` resolves from `$this->part_price_cents ?? ($this->relationLoaded('parts') ? $this->parts->max('part_price_cents') : null)` and uses `MAX(part_price_cents)` in `CatalogController`.
- **FR-334**: Remove hardcoded `(6 Parts)` from `checkout.bundleLabel` in `frontend/messages/{en,ar}.json` and `|| 200` / `|| 1000` from `frontend/src/components/lesson/LessonPdfStage.tsx`.
- **FR-335**: Update `backend/database/seeders/CourseCatalogSeeder.php` and `backend/app/Services/Admin/AdminCourseService.php` (`createPart`) so seeded courses and new parts derive `part_price_cents` from `bundle_price_cents` and default `compare_at_price_cents` to `0`.

---

## 4. Success Criteria (`SC-331` – `SC-334`)

- **SC-331**: Setting `Full Bundle Price = $13.00`, `Original Price = $17.00`, `Tickets = 12` on a 6-part course displays `$13.00`, `$17.00`, `$13.00 instead of $17.00 • 12 draw tickets`, `Part ($2.17)`, and `Buy Bundle ($13.00)` on `CourseCard`.
- **SC-332**: `CourseResource` returns `part_price_cents: 217` on both `GET /api/v1/admin/courses/{id}` and `GET /api/v1/courses`.
- **SC-333**: Running `CourseCatalogSeeder` produces courses where $\sum \text{part\_price\_cents} = \text{bundle\_price\_cents}$ and `compare_at_price_cents = 0`.
- **SC-334**: All backend PHPUnit tests, TypeScript checks (`npx tsc --noEmit`), and frontend invariant tests pass with `0` errors.

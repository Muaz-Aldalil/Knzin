# 06 — Implementation Plan (`06-IMPLEMENTATION_PLAN.md`): Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

## 1. Execution Dependency Graph

```mermaid
flowchart LR
    P1["Phase 1: Backend CourseResource, CatalogController & Seeder Alignment"] --> P2["Phase 2: i18n Messages (en.json / ar.json) & CourseCard Dynamic Promo Badge"]
    P2 --> P3["Phase 3: Admin Course Edit & New Course Live Preview Synchronization"]
    P3 --> P4["Phase 4: CheckoutBottomSheet Dynamic Part Count & Legacy Cleanup"]
    P4 --> P5["Phase 5: Full-Stack Automated PHPUnit, TypeScript & Invariant Verification"]
```

---

## 2. Phase 1: Foundations, Backend Resource & Seeder Alignment

- [ ] **Task 1.1**: Update `backend/app/Http/Resources/CourseResource.php` and `backend/app/Http/Controllers/CatalogController.php`:
  - Make `CourseResource` resolve `part_price_cents` from `$this->part_price_cents` when pre-attached, or fall back to `$this->parts->max('part_price_cents')` when `parts` is loaded, and update `CatalogController` to use `MAX(part_price_cents)` so a `$13.00` 6-part course (`4 × 217¢ + 2 × 216¢`) consistently displays `$2.17` on `CourseCard` instead of `$2.16` or `null`.
- [ ] **Task 1.2**: Update `backend/database/seeders/CourseCatalogSeeder.php` and `backend/app/Services/Admin/AdminCourseService.php`:
  - In `CourseCatalogSeeder.php`, set `compare_at_price_cents` to `0` and compute each part's `part_price_cents` and `display_price_label` by dividing `bundle_price_cents` across the seeded parts.
  - In `AdminCourseService::createPart()`, initialize `part_price_cents` to `0` before `redistributeCoursePricing()` runs inside the transaction.

---

## 3. Phase 2: i18n Messages & `CourseCard.tsx` Dynamic Promotional Badge

- [ ] **Task 2.1**: Update `frontend/messages/en.json` and `frontend/messages/ar.json`:
  - Add `catalog.bundleValueWithOriginal`:
    - `en.json`: `"{price} instead of {originalPrice} • {tickets} draw tickets"`
    - `ar.json`: `"{price} بدلاً من {originalPrice} • {tickets} تذاكر سحب"`
  - Keep `catalog.bundleValueNote` for when no original price is set:
    - `en.json`: `"{tickets} included draw tickets"`
    - `ar.json`: `"{tickets} تذاكر سحب مرفقة"`
  - Parameterize `checkout.bundleLabel` (`"Complete Course Bundle"` / `"حقيبة الدورة الشاملة"`) so it never hardcodes `(6 Parts)`.
- [ ] **Task 2.2**: Update `frontend/src/components/catalog/CourseCard.tsx`:
  - When `originalBundleCents != null && originalBundleCents > course.bundle_price_cents`, render `t('bundleValueWithOriginal', { price: formatUsd(course.bundle_price_cents), originalPrice: formatUsd(originalBundleCents), tickets: course.bundle_promotional_tickets })` in the green badge.
  - Otherwise, render `t('bundleValueNote', { tickets: course.bundle_promotional_tickets })`.

---

## 4. Phase 3: Admin Course Edit & New Course Live Preview Synchronization

- [ ] **Task 3.1**: Update `frontend/src/app/[locale]/admin/courses/[id]/page.tsx`:
  - In the `<CourseCard>` preview block and the Parts tab helper badge, compute the derived per-part price using `Math.ceil(bundleCents / partsCount)` (matching Part 1's `intdiv + remainder` price, e.g., `Math.ceil(1300 / 6) = 217` $\rightarrow$ `$2.17`).
- [ ] **Task 3.2**: Update `frontend/src/app/[locale]/admin/courses/new/page.tsx`:
  - Update the `<CourseCard>` preview block to pass `bundle_price_cents: Math.max(0, Math.round((parseFloat(priceDollars) || 0) * 100))`, `part_price_cents: Math.ceil(Math.max(0, Math.round((parseFloat(priceDollars) || 0) * 100)) / 6)`, and `original_bundle_price_cents: parseFloat(originalPriceDollars) > 0 ? Math.round(parseFloat(originalPriceDollars) * 100) : null`.

---

## 5. Phase 4: Feature Integration & Legacy Component Cleanup

- [ ] **Task 4.1**: Update `frontend/src/components/lesson/LessonPdfStage.tsx` to use nullish coalescing (`?? 0`) instead of `|| 200` / `|| 1000`.

---

## 6. Phase 5: Quality Verification, Negative Testing & Pre-Flight Clearance

- [ ] **Task 5.1**: Update `backend/tests/Feature/AdminCoursePricingRedistributionTest.php` and `frontend/src/tests/LandingCourseInfluencerAffiliateLiveDrawInvariants.test.ts` to assert:
  1. `$13.00` (`1300¢`) across `6` parts yields `217¢` (`$2.17`) on Parts 1–4 and `216¢` (`$2.16`) on Parts 5–6, and `CourseResource` exposes `part_price_cents: 217`.
  2. `CourseCard.tsx` renders `bundleValueWithOriginal` when `originalBundleCents > bundle_price_cents` and `bundleValueNote` when `originalBundleCents` is unset.
  3. Both `/admin/courses/[id]/page.tsx` and `/admin/courses/new/page.tsx` pass derived `part_price_cents` and nullable `original_bundle_price_cents` into `<CourseCard>`.

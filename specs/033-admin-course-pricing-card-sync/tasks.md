# Tasks: Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

**Feature ID**: `033-admin-course-pricing-card-sync`  
**Tasks Version**: 1.0.0  
**Status**: Ready for Review

---

## Phase 1: Backend `CourseResource`, `CatalogController` & Seeder Alignment
- [x] T001 [US1] [US3] Update `backend/app/Http/Resources/CourseResource.php` and `backend/app/Http/Controllers/CatalogController.php` so `part_price_cents` resolves from `$this->part_price_cents ?? ($this->relationLoaded('parts') ? $this->parts->max('part_price_cents') : null)` and uses `MAX(part_price_cents)` in `CatalogController`.
- [x] T002 [P] [US3] Update `backend/database/seeders/CourseCatalogSeeder.php` and `backend/app/Services/Admin/AdminCourseService.php` (`createPart`) to derive `part_price_cents` from `bundle_price_cents` (`intdiv` + `+1¢` remainder) and default `compare_at_price_cents` to `0`.

## Phase 2: i18n Messages & `CourseCard.tsx` Dynamic Promotional Badge
- [x] T003 [US1] [US2] Update `frontend/messages/en.json` and `frontend/messages/ar.json` to add `catalog.bundleValueWithOriginal` (`"{price} instead of {originalPrice} • {tickets} draw tickets"` / `"{price} بدلاً من {originalPrice} • {tickets} تذاكر سحب"`) and remove hardcoded `(6 Parts)` from `checkout.bundleLabel`.
- [x] T004 [US1] [US2] Update `frontend/src/components/catalog/CourseCard.tsx` to render `t('bundleValueWithOriginal', { price, originalPrice, tickets })` when `originalBundleCents != null && originalBundleCents > course.bundle_price_cents`, and `t('bundleValueNote', { tickets })` when no original price is set.

## Phase 3: Admin Course Edit & New Course Live Preview Synchronization
- [x] T005 [US1] Update `frontend/src/app/[locale]/admin/courses/[id]/page.tsx` and `frontend/src/app/[locale]/admin/courses/new/page.tsx` so the `<CourseCard>` live preview computes `part_price_cents` via `Math.ceil(bundleCents / partsCount)` (displaying `Part ($2.17)` for `$13.00` across `6` parts) and passes nullable `original_bundle_price_cents`.
- [x] T006 [P] [US3] Update `frontend/src/components/lesson/LessonPdfStage.tsx` to replace `|| 200` and `|| 1000` with `?? 0`.

## Phase 4: Automated Full-Stack Verification
- [x] T007 [US1] [US2] [US3] Update `backend/tests/Feature/AdminCoursePricingRedistributionTest.php` and `frontend/src/tests/LandingCourseInfluencerAffiliateLiveDrawInvariants.test.ts` and run PHPUnit, TypeScript (`tsc --noEmit`), and invariant test gates.

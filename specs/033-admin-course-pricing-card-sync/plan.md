# Implementation Plan: Dynamic Course Bundle & Part Pricing Synchronization (`033-admin-course-pricing-card-sync`)

**Feature ID**: `033-admin-course-pricing-card-sync`  
**Plan Version**: 1.0.0  
**Status**: Ready for Review  
**Pre-Coding Blueprint**: [`docs/precode/033-admin-course-pricing-card-sync/`](file:///d:/Work%20Projects/Knzin%20Project/docs/precode/033-admin-course-pricing-card-sync/)

---

## 1. Architectural Blueprint & File Map

```
d:\Work Projects\Knzin Project\
├── backend/
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   │   └── CatalogController.php                                        # [MODIFIED] Use MAX(part_price_cents) so $13/6 parts displays $2.17 consistently
│   │   │   └── Resources/
│   │   │       └── CourseResource.php                                           # [MODIFIED] Fallback part_price_cents to $this->parts->max('part_price_cents') when parts are loaded
│   │   └── Services/
│   │       └── Admin/
│   │           └── AdminCourseService.php                                       # [MODIFIED] Initialize part_price_cents to 0 in createPart before redistributeCoursePricing()
│   ├── database/
│   │   └── seeders/
│   │       └── CourseCatalogSeeder.php                                          # [MODIFIED] Derive part_price_cents from bundle_price_cents and set compare_at_price_cents = 0
│   └── tests/
│       └── Feature/
│           └── AdminCoursePricingRedistributionTest.php                         # [MODIFIED] Assert $13.00 (1300c) across 6 parts -> 217c/216c and CourseResource part_price_cents = 217
│
└── frontend/
    ├── messages/
    │   ├── ar.json                                                              # [MODIFIED] Add catalog.bundleValueWithOriginal & remove (6 أجزاء) from checkout.bundleLabel
    │   └── en.json                                                              # [MODIFIED] Add catalog.bundleValueWithOriginal & remove (6 Parts) from checkout.bundleLabel
    └── src/
        ├── app/
        │   └── [locale]/
        │       └── admin/
        │           └── courses/
        │               ├── [id]/
        │               │   └── page.tsx                                         # [MODIFIED] Use Math.ceil(bundleCents / partsCount) for live preview part_price_cents ($13 / 6 = $2.17)
        │               └── new/
        │                   └── page.tsx                                         # [MODIFIED] Sync New Course live preview with derived part_price_cents and nullable original_bundle_price_cents
        ├── components/
        │   ├── catalog/
        │   │   └── CourseCard.tsx                                               # [MODIFIED] Render bundleValueWithOriginal when originalBundleCents > bundle_price_cents, else bundleValueNote
        │   └── lesson/
        │       └── LessonPdfStage.tsx                                           # [MODIFIED] Replace || 200 / || 1000 with ?? 0
        └── tests/
            └── LandingCourseInfluencerAffiliateLiveDrawInvariants.test.ts       # [MODIFIED] Verify bundleValueWithOriginal, Math.ceil preview derivation, and CourseCard pricing invariants
```

---

## 2. Verification & Testing Gates

1. **Pre-Coding Pillar Gate**: `python D:\Skills\.agents\scripts\agent_os.py precode audit docs/precode/033-admin-course-pricing-card-sync` passes 8/8 (`100%`).
2. **Backend Feature Tests**: `php backend/vendor/phpunit/phpunit/phpunit -c backend/phpunit.xml backend/tests/Feature/AdminCoursePricingRedistributionTest.php` passes with 0 failures.
3. **Frontend Type & Invariant Gates**: `npx --prefix frontend tsc --noEmit -p frontend/tsconfig.json` and `npx --prefix frontend tsx --tsconfig frontend/tsconfig.json --test frontend/src/tests/LandingCourseInfluencerAffiliateLiveDrawInvariants.test.ts` pass with 0 errors.

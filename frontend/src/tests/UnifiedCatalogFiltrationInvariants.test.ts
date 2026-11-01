import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { CourseData } from '../components/catalog/CourseCard';

const FRONTEND_DIR = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '..');

function readFrontendFile(relPath: string): string {
  return fs.readFileSync(path.join(FRONTEND_DIR, relPath), 'utf8');
}

function readSrcFile(relPath: string): string {
  return fs.readFileSync(path.join(SRC_DIR, relPath), 'utf8');
}

function makeFixtureCourse(overrides: Partial<CourseData> & { id: string; slug: string }): CourseData {
  const { id, slug, ...rest } = overrides;
  return {
    id,
    slug,
    title_ar: `دورة ${slug}`,
    title_en: `Course ${slug}`,
    description_ar: 'وصف الدورة',
    description_en: 'Course description',
    cover_image_url: 'https://example.com/cover.jpg',
    bundle_price_cents: 1000,
    bundle_promotional_tickets: 5,
    display_price_label: '13,000 IQD',
    parts_count: 5,
    sort_order: 1,
    purchase_count: 100,
    created_at: '2026-01-15T00:00:00Z',
    ...rest,
  };
}

describe('Feature 039: Unified Course Catalog Filtration & Single Cone Select Dropdown Invariants', () => {
  it('sorts courses deterministically across all 6 approved modes, enforces closed allowlist security, and pins free courses strictly on featured', async () => {
    const {
      CATALOG_SORT_OPTIONS,
      SORT_TRANSLATION_KEY_MAP,
      isCatalogSortOption,
      sortCatalogCourses,
    } = await import('../components/catalog/CatalogFilterControl');

    assert.deepEqual(CATALOG_SORT_OPTIONS, [
      'featured',
      'most_purchased',
      'newest',
      'most_tickets',
      'price_asc',
      'price_desc',
    ]);
    assert.equal(isCatalogSortOption('most_purchased'), true);
    assert.equal(isCatalogSortOption('highest_rated'), false);
    assert.equal(isCatalogSortOption('__proto__'), false);
    assert.equal(isCatalogSortOption(null), false);

    for (const key of CATALOG_SORT_OPTIONS) {
      assert.ok(SORT_TRANSLATION_KEY_MAP[key], `Missing translation key mapping for ${key}`);
    }

    const courses: CourseData[] = [
      makeFixtureCourse({
        id: '1',
        slug: 'free-legacy',
        bundle_price_cents: 0,
        bundle_promotional_tickets: 1,
        purchase_count: 150,
        sort_order: 5,
        created_at: '2026-01-01T00:00:00Z',
      }),
      makeFixtureCourse({
        id: '2',
        slug: 'bestseller-mid',
        bundle_price_cents: 1000,
        bundle_promotional_tickets: 5,
        purchase_count: 503,
        sort_order: 2,
        created_at: '2026-02-01T00:00:00Z',
      }),
      makeFixtureCourse({
        id: '3',
        slug: 'newest-budget',
        bundle_price_cents: 500,
        bundle_promotional_tickets: 3,
        purchase_count: 40,
        sort_order: 3,
        created_at: '2026-05-01T00:00:00Z',
      }),
      makeFixtureCourse({
        id: '4',
        slug: 'vip-jackpot',
        bundle_price_cents: 2500,
        bundle_promotional_tickets: 20,
        purchase_count: 201,
        sort_order: 1,
        created_at: '2026-03-01T00:00:00Z',
      }),
    ];

    const snapshotBefore = courses.map((c) => c.slug);

    assert.deepEqual(
      sortCatalogCourses(courses, 'featured').map((c) => c.slug),
      ['free-legacy', 'vip-jackpot', 'bestseller-mid', 'newest-budget'],
      'featured must pin free courses first, then Admin sort_order ASC'
    );

    // Untrusted/malformed runtime sort values must safely normalize to featured
    assert.deepEqual(
      sortCatalogCourses(courses, 'malicious_untrusted_sort' as any).map((c) => c.slug),
      ['free-legacy', 'vip-jackpot', 'bestseller-mid', 'newest-budget']
    );

    assert.deepEqual(
      sortCatalogCourses(courses, 'most_purchased').map((c) => c.slug),
      ['bestseller-mid', 'vip-jackpot', 'free-legacy', 'newest-budget'],
      'most_purchased must order purely by purchase_count DESC without pinning free courses'
    );

    assert.deepEqual(
      sortCatalogCourses(courses, 'newest').map((c) => c.slug),
      ['newest-budget', 'vip-jackpot', 'bestseller-mid', 'free-legacy'],
      'newest must order purely by created_at DESC without pinning free courses'
    );

    assert.deepEqual(
      sortCatalogCourses(courses, 'most_tickets').map((c) => c.slug),
      ['vip-jackpot', 'bestseller-mid', 'newest-budget', 'free-legacy'],
      'most_tickets must order purely by bundle_promotional_tickets DESC'
    );

    assert.deepEqual(
      sortCatalogCourses(courses, 'price_asc').map((c) => c.slug),
      ['free-legacy', 'newest-budget', 'bestseller-mid', 'vip-jackpot'],
      'price_asc must order purely by bundle_price_cents ASC'
    );

    assert.deepEqual(
      sortCatalogCourses(courses, 'price_desc').map((c) => c.slug),
      ['vip-jackpot', 'bestseller-mid', 'newest-budget', 'free-legacy'],
      'price_desc must order purely by bundle_price_cents DESC'
    );

    assert.deepEqual(
      courses.map((c) => c.slug),
      snapshotBefore,
      'sortCatalogCourses must be pure and never mutate the input array'
    );

    // Deterministic tie-breaker verification (equal purchase_count -> sort_order ASC -> slug ASC)
    const tied = [
      makeFixtureCourse({ id: 't1', slug: 'zeta', purchase_count: 300, sort_order: 2 }),
      makeFixtureCourse({ id: 't2', slug: 'alpha', purchase_count: 300, sort_order: 2 }),
      makeFixtureCourse({ id: 't3', slug: 'omega', purchase_count: 300, sort_order: 1 }),
    ];
    assert.deepEqual(
      sortCatalogCourses(tied, 'most_purchased').map((c) => c.slug),
      ['omega', 'alpha', 'zeta']
    );
  });

  it('merges Admin CMS custom_categories + multi-category courses inside the Cone dropdown with identical filtration behavior to the old tabs', async () => {
    const { buildCatalogCategoryOptions, filterCoursesByCategory } = await import(
      '../components/catalog/CatalogFilterControl'
    );

    const allCourses: CourseData[] = [
      makeFixtureCourse({
        id: 'c1',
        slug: 'barista-pro',
        categories: [
          { name_ar: 'المشاريع الخدمية والضيافة', name_en: 'Service & Hospitality' },
        ],
      }),
      makeFixtureCourse({
        id: 'c2',
        slug: 'smart-auto-diagnostics',
        categories: [
          { name_ar: 'الإلكترونيات والأنظمة الذكية', name_en: 'Electronics & Smart Systems' },
          { name_ar: 'الطاقة والتبريد والسيارات', name_en: 'Energy, HVAC & Automotive' },
        ],
      }),
      makeFixtureCourse({
        id: 'c3',
        slug: 'freelance-design',
        category_ar: 'التصميم والعمل الحر',
        category_en: 'Design & Freelancing',
      }),
    ];

    const cmsCustomCategories = [
      { id: 'cat-1', name_ar: 'المشاريع الخدمية والضيافة', name_en: 'Service & Hospitality' },
      { id: 'cat-2', name_ar: 'قسم قادم قريباً', name_en: 'Coming Soon Category' },
    ];

    const fullOptions = buildCatalogCategoryOptions(allCourses, allCourses, cmsCustomCategories);
    assert.deepEqual(
      fullOptions.map((o) => ({ key: o.key, count: o.count })),
      [
        { key: 'service & hospitality', count: 1 },
        { key: 'coming soon category', count: 0 },
        { key: 'electronics & smart systems', count: 1 },
        { key: 'energy, hvac & automotive', count: 1 },
        { key: 'design & freelancing', count: 1 },
      ],
      'Must preserve CMS custom category order, deduplicate shared names, and count multi-category courses under each linked category'
    );

    // Multi-category course ('smart-auto-diagnostics') must appear under BOTH linked categories
    assert.deepEqual(
      filterCoursesByCategory(allCourses, 'electronics & smart systems', fullOptions).map(
        (c) => c.slug
      ),
      ['smart-auto-diagnostics']
    );
    assert.deepEqual(
      filterCoursesByCategory(allCourses, 'energy, hvac & automotive', fullOptions).map(
        (c) => c.slug
      ),
      ['smart-auto-diagnostics']
    );

    // Legacy single category_ar / category_en fallback must match identically
    assert.deepEqual(
      filterCoursesByCategory(allCourses, 'design & freelancing', fullOptions).map(
        (c) => c.slug
      ),
      ['freelance-design']
    );

    // Empty CMS category returns empty list cleanly (triggering catalog-category-empty-state)
    assert.deepEqual(
      filterCoursesByCategory(allCourses, 'coming soon category', fullOptions),
      []
    );

    // 'all' or unknown category key safely returns all courses without mutation
    assert.equal(filterCoursesByCategory(allCourses, 'all', fullOptions).length, 3);
    assert.equal(filterCoursesByCategory(allCourses, 'non-existent', fullOptions).length, 3);

    // When savedOnly narrows countableCourses, category badges reflect live saved counts while keeping all options visible
    const savedSubset = [allCourses[1]];
    const narrowedOptions = buildCatalogCategoryOptions(
      allCourses,
      savedSubset,
      cmsCustomCategories
    );
    assert.deepEqual(
      narrowedOptions.map((o) => ({ key: o.key, count: o.count })),
      [
        { key: 'service & hospitality', count: 0 },
        { key: 'coming soon category', count: 0 },
        { key: 'electronics & smart systems', count: 1 },
        { key: 'energy, hvac & automotive', count: 1 },
        { key: 'design & freelancing', count: 0 },
      ]
    );
  });

  it('implements a reusable non-modal Select Dropdown primitive + Cone/Funnel icon trigger with Categories, Sort, and Saved options (zero Drawer popups)', () => {
    const primitiveSrc = readSrcFile('components/ui/select-dropdown.tsx');
    const controlSrc = readSrcFile('components/catalog/CatalogFilterControl.tsx');

    // Reusable Select primitive anatomy (Select, SelectTrigger, SelectPopover, SelectListBox, SelectItem, FunnelConeIcon)
    assert.match(primitiveSrc, /modal = false/);
    assert.match(primitiveSrc, /export function FunnelConeIcon/);
    assert.match(primitiveSrc, /<ChevronDown/);
    assert.match(primitiveSrc, /SelectTrigger/);
    assert.match(primitiveSrc, /SelectPopover/);
    assert.match(primitiveSrc, /SelectListBox/);
    assert.match(primitiveSrc, /SelectItem/);

    // Direct 1-click Cone/Funnel Select dropdown in CatalogFilterControl (Categories + Sort + Saved + Reset)
    assert.match(controlSrc, /data-testid="catalog-funnel-trigger"/);
    assert.match(controlSrc, /<FunnelConeIcon/);
    assert.match(controlSrc, /data-testid="catalog-funnel-dropdown-menu"/);
    assert.match(controlSrc, /data-testid="catalog-filter-category-all"/);
    assert.match(controlSrc, /data-testid=\{`catalog-filter-category-\$\{cat\.key\}`\}/);
    assert.match(controlSrc, /data-testid="catalog-quick-filter-saved"/);
    assert.match(controlSrc, /data-testid="catalog-funnel-panel-reset"/);
    assert.match(controlSrc, /memo\(CatalogFilterControlComponent\)/);
    assert.match(controlSrc, /<bdi[\s\S]*?dir="ltr"/, 'Numeric counters must isolate directionality with <bdi dir="ltr">');

    assert.doesNotMatch(
      controlSrc,
      /Drawer|useMediaQuery|doneAction/,
      'CatalogFilterControl must open a direct 1-click anchored dropdown across all viewports without forcing users into a Drawer popup menu'
    );

    // Enforce 100% CSS Logical Properties, solid surfaces, and Law 2 across both files
    for (const [name, src] of [
      ['select-dropdown.tsx', primitiveSrc],
      ['CatalogFilterControl.tsx', controlSrc],
    ] as const) {
      assert.doesNotMatch(
        src,
        /\b(ml-|mr-|pl-|pr-|left-|right-|text-left|text-right)\b/,
        `${name} must strictly use CSS logical properties for RTL/LTR parity`
      );
      assert.doesNotMatch(src, /backdrop-blur/, `${name} must not use glassmorphism`);
      assert.doesNotMatch(
        src,
        /bg-(?:primary|blue-500|emerald-500|amber-500)\/(?:10|15|20)[^"']*text-(?:primary|blue-|emerald-|amber-)/,
        `${name} must never use Law 2 monochrome tint soup`
      );
    }
  });

  it('deletes the old horizontal category filter bar from CatalogClientView while preserving 100% of Do-Not-Remove sections and Admin Dashboard files', () => {
    const src = readSrcFile('components/catalog/CatalogClientView.tsx');
    const cardSrc = readSrcFile('components/catalog/CourseCard.tsx');

    assert.match(cardSrc, /created_at\?:\s*string\s*\|\s*null/);
    assert.match(cardSrc, /completed_purchases_count\?:\s*number/);

    // Unified Cone Select filtration wiring
    assert.match(src, /<CatalogFilterControl/);
    assert.match(src, /buildCatalogCategoryOptions\(/);
    assert.match(src, /filterCoursesByCategory\(/);
    assert.match(src, /useSavedCourses\(\)/);
    assert.match(src, /sortCatalogCourses\(baseCourses,\s*sortBy\)/);
    assert.match(src, /data-testid="catalog-active-filters-bar"/);
    assert.match(src, /data-testid="catalog-reset-all-filters"/);
    assert.match(src, /data-testid="catalog-filtered-results-panel"/);
    assert.match(
      src,
      /\[effectiveCategory,\s*catalogSearchQuery,\s*sortBy,\s*savedOnly\]/,
      'Pagination visible count must reset when category, search, sort, or savedOnly changes'
    );

    // Proof that the previous horizontal category pills bar and all its sliding-pill DOM code are 100% deleted
    assert.doesNotMatch(
      src,
      /catalog-category-filter-bar|catalog-category-slider-track|catalog-category-slider-pill|catalog-filter-tab-all|catalog-category-tab-panel|tabTrackRef|sliderMetrics|handleSelectCategory|categoryTabs/,
      'The old horizontal category filter bar and all its sliding-pill state/DOM code must be completely deleted from CatalogClientView'
    );

    const lockedElements = [
      '<LatestThreeWinnersRow',
      '<HeroGrandPrizeCountdown',
      '<ResumeHeroCard',
      'data-testid="catalog-inline-search-input"',
      'data-testid="catalog-search-predictions"',
      'data-testid="catalog-courses-more-toggle"',
      'data-testid="catalog-related-courses-grid"',
      'data-testid="catalog-search-fallback-suggestions"',
      'data-testid="catalog-category-empty-state"',
      '<PartnerPromoDarkCard',
      '<FaqAccordion',
      '<CheckoutBottomSheet',
    ];

    for (const marker of lockedElements) {
      assert.ok(
        src.includes(marker),
        `CatalogClientView must preserve locked sibling element: ${marker}`
      );
    }

    assert.doesNotMatch(src, /backdrop-blur/);
    assert.doesNotMatch(src, /framer-motion|gsap|react-spring|motion\/react/);

    // Proof that connected Admin Dashboard category files remain 100% intact and untouched
    const selectorSrc = readSrcFile('components/admin/courses/CourseFiltersSelector.tsx');
    const modalSrc = readSrcFile('components/admin/courses/ManageCourseFiltersModal.tsx');
    const adminCoursesListSrc = readSrcFile('app/[locale]/admin/courses/page.tsx');
    const adminCmsCoursesDisplaySrc = readSrcFile('app/[locale]/admin/landing/courses-display/page.tsx');

    assert.match(selectorSrc, /data-testid="existing-course-filters-pool"/);
    assert.match(modalSrc, /data-testid="manage-course-filters-modal"/);
    assert.match(adminCoursesListSrc, /data-testid="admin-courses-category-filter"/);
    assert.match(adminCmsCoursesDisplaySrc, /custom_categories/);
  });

  it('defines complete bilingual Arabic and English catalog filtration translation keys without cross-locale leakage', () => {
    const ar = JSON.parse(readFrontendFile('messages/ar.json'));
    const en = JSON.parse(readFrontendFile('messages/en.json'));

    const requiredCatalogKeys = [
      'categoriesHeading',
      'activeCategoryPrefix',
      'filterAndSort',
      'sortByHeading',
      'quickFiltersHeading',
      'sortFeatured',
      'sortMostPurchased',
      'sortNewest',
      'sortMostTickets',
      'sortPriceAsc',
      'sortPriceDesc',
      'savedCoursesFilter',
      'resetAllFilters',
      'activeSortPrefix',
      'noSavedCourses',
      'noSavedCoursesInCategory',
    ];

    for (const key of requiredCatalogKeys) {
      assert.equal(typeof ar.catalog?.[key], 'string', `Missing ar.json catalog.${key}`);
      assert.ok(ar.catalog[key].trim().length > 0, `Empty ar.json catalog.${key}`);
      assert.equal(typeof en.catalog?.[key], 'string', `Missing en.json catalog.${key}`);
      assert.ok(en.catalog[key].trim().length > 0, `Empty en.json catalog.${key}`);
      assert.doesNotMatch(
        en.catalog[key],
        /[\u0600-\u06FF]/,
        `en.json catalog.${key} must not leak Arabic script`
      );
    }
  });
});

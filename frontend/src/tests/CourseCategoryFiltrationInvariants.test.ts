import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve(__dirname, '..');

function readSrcFile(relPath: string): string {
  return fs.readFileSync(path.join(SRC_DIR, relPath), 'utf8');
}

describe('Certified Curricula & Courses Multi-Category Filtration Invariants', () => {
  it('renders interactive category filtration inside the unified Cone Select dropdown, multi-filter course matching, and empty-filter reset in CatalogClientView', () => {
    const src = readSrcFile('components/catalog/CatalogClientView.tsx');
    const controlSrc = readSrcFile('components/catalog/CatalogFilterControl.tsx');

    assert.match(
      controlSrc,
      /data-testid="catalog-funnel-dropdown-menu"/,
      'CatalogFilterControl must render the unified Cone Select dropdown menu'
    );
    assert.match(
      controlSrc,
      /data-testid="catalog-filter-category-all"/,
      'Cone Select dropdown must include the All Courses category option'
    );
    assert.match(
      controlSrc,
      /Array\.isArray\(course\.categories\)/,
      'CatalogFilterControl must inspect course.categories array so a course linked to multiple filters appears under every linked category option'
    );
    assert.match(
      src,
      /filterCoursesByCategory\(/,
      'CatalogClientView must filter courses by the active category selected inside the Cone dropdown'
    );
    assert.match(
      src,
      /filteredCourses\.slice\(0,\s*paginationState\.visibleCount\)\.map\(\(course\)/,
      'Catalog grid must render filteredCourses sliced by paginationState.visibleCount based on the active category'
    );
    assert.match(
      src,
      /data-testid="catalog-category-empty-state"/,
      'CatalogClientView must provide a clean empty state when a selected category has zero courses'
    );
  });

  it('enforces progressive >20 courses pagination: shows 20 initially, reveals 5 at a time with "More" ("عرض المزيد"), and switches to "Collapse" ("عرض أقل") when finished', async () => {
    const src = readSrcFile('components/catalog/CatalogClientView.tsx');

    assert.match(src, /export const INITIAL_VISIBLE_COURSES = 20;/);
    assert.match(src, /export const COURSES_MORE_STEP = 5;/);
    assert.match(src, /data-testid="catalog-courses-more-toggle"/);

    const {
      INITIAL_VISIBLE_COURSES,
      COURSES_MORE_STEP,
      getCatalogPaginationState,
    } = await import('../components/catalog/CatalogClientView');

    assert.equal(INITIAL_VISIBLE_COURSES, 20);
    assert.equal(COURSES_MORE_STEP, 5);

    // Case 1: <= 20 courses -> no button rendered
    const state11 = getCatalogPaginationState(11, 20, false);
    assert.equal(state11.showButton, false);
    assert.equal(state11.visibleCount, 11);

    const state20 = getCatalogPaginationState(20, 20, true);
    assert.equal(state20.showButton, false);
    assert.equal(state20.visibleCount, 20);

    // Case 2: 32 courses -> 20 -> 25 ("More") -> 30 ("More") -> 32 ("Collapse") -> 20 ("More")
    const step0En = getCatalogPaginationState(32, 20, false);
    assert.equal(step0En.showButton, true);
    assert.equal(step0En.hasMore, true);
    assert.equal(step0En.visibleCount, 20);
    assert.equal(step0En.buttonLabel, 'More');
    assert.equal(step0En.nextVisibleCount, 25);

    const step0Ar = getCatalogPaginationState(32, 20, true);
    assert.equal(step0Ar.buttonLabel, 'عرض المزيد');

    // After 1st "More" click (25 visible out of 32)
    const step1En = getCatalogPaginationState(32, step0En.nextVisibleCount, false);
    assert.equal(step1En.visibleCount, 25);
    assert.equal(step1En.hasMore, true);
    assert.equal(step1En.buttonLabel, 'More');
    assert.equal(step1En.nextVisibleCount, 30);

    // After 2nd "More" click (30 visible out of 32)
    const step2En = getCatalogPaginationState(32, step1En.nextVisibleCount, false);
    assert.equal(step2En.visibleCount, 30);
    assert.equal(step2En.hasMore, true);
    assert.equal(step2En.buttonLabel, 'More');
    assert.equal(step2En.nextVisibleCount, 32);

    // After 3rd "More" click (all 32 visible -> switches to "Collapse" / "عرض أقل")
    const step3En = getCatalogPaginationState(32, step2En.nextVisibleCount, false);
    assert.equal(step3En.visibleCount, 32);
    assert.equal(step3En.hasMore, false);
    assert.equal(step3En.isFullyExpanded, true);
    assert.equal(step3En.buttonLabel, 'Collapse');
    assert.equal(step3En.nextVisibleCount, 20);

    const step3Ar = getCatalogPaginationState(32, step2En.nextVisibleCount, true);
    assert.equal(step3Ar.buttonLabel, 'عرض أقل');
    assert.equal(step3Ar.nextVisibleCount, 20);
  });

  it('removes the old horizontal category slider bar and consolidates category options into the solid Cone Select dropdown without external libraries or glassmorphism', () => {
    const src = readSrcFile('components/catalog/CatalogClientView.tsx');
    const controlSrc = readSrcFile('components/catalog/CatalogFilterControl.tsx');

    assert.doesNotMatch(
      src,
      /catalog-category-filter-bar|catalog-category-slider-track|catalog-category-slider-pill/,
      'Old horizontal category filter bar and sliding pill DOM code must be completely removed from CatalogClientView'
    );
    assert.match(
      src,
      /data-testid="catalog-filtered-results-panel"/,
      'CatalogClientView must wrap the filtered courses view in catalog-filtered-results-panel'
    );
    assert.match(
      controlSrc,
      /data-testid=\{`catalog-filter-category-\$\{cat\.key\}`\}/,
      'CatalogFilterControl must render dynamic category options inside the Cone Select dropdown'
    );
    assert.doesNotMatch(
      src,
      /framer-motion|gsap|react-spring|motion\/react/,
      'CatalogClientView must not import any external animation library'
    );
    assert.doesNotMatch(
      src,
      /backdrop-blur/,
      'CatalogClientView must preserve solid colors and backgrounds without glassmorphism'
    );
  });

  it('exposes categories array on CourseData while keeping filter names hidden on the CourseCard itself', () => {
    const src = readSrcFile('components/catalog/CourseCard.tsx');

    assert.match(src, /category_ar\?:\s*string\s*\|\s*null/);
    assert.match(src, /category_en\?:\s*string\s*\|\s*null/);
    assert.match(src, /categories\?:\s*Array<\{\s*name_ar:\s*string;\s*name_en:\s*string\s*\}>\s*\|\s*null/);
    assert.doesNotMatch(
      src,
      /data-testid="course-card-category"/,
      'CourseCard must hide filter names on the card itself and only use them for top filter tabs'
    );
  });

  it('supports multi-filter selection, inline new filter creation, and bulk course-filter management across Admin Courses', () => {
    const selectorSrc = readSrcFile('components/admin/courses/CourseFiltersSelector.tsx');
    const modalSrc = readSrcFile('components/admin/courses/ManageCourseFiltersModal.tsx');
    const newCourseSrc = readSrcFile('app/[locale]/admin/courses/new/page.tsx');
    const editCourseSrc = readSrcFile('app/[locale]/admin/courses/[id]/page.tsx');
    const listCoursesSrc = readSrcFile('app/[locale]/admin/courses/page.tsx');
    const cmsCoursesDisplaySrc = readSrcFile('app/[locale]/admin/landing/courses-display/page.tsx');

    assert.match(selectorSrc, /data-testid="existing-course-filters-pool"/);
    assert.match(selectorSrc, /data-testid="course-category-ar-input"/);
    assert.match(selectorSrc, /data-testid="course-category-en-input"/);
    assert.match(selectorSrc, /data-testid="add-course-filter-btn"/);

    assert.match(modalSrc, /data-testid="manage-course-filters-modal"/);
    assert.match(modalSrc, /data-testid="modal-filter-courses-checklist"/);

    assert.match(newCourseSrc, /<CourseFiltersSelector/);
    assert.match(editCourseSrc, /<CourseFiltersSelector/);

    assert.match(listCoursesSrc, /data-testid="manage-course-filters-btn"/);
    assert.match(listCoursesSrc, /data-testid="admin-courses-category-filter"/);
    assert.match(listCoursesSrc, /<ManageCourseFiltersModal/);

    assert.match(cmsCoursesDisplaySrc, /show_category_filter/);
    assert.match(cmsCoursesDisplaySrc, /custom_categories/);
  });
});

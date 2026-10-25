import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve(__dirname, '..');

function readSrcFile(relPath: string): string {
  return fs.readFileSync(path.join(SRC_DIR, relPath), 'utf8');
}

describe('Certified Curricula & Courses Multi-Category Filtration Invariants', () => {
  it('renders interactive category filtration tabs, multi-filter course matching, and empty-filter reset in CatalogClientView', () => {
    const src = readSrcFile('components/catalog/CatalogClientView.tsx');

    assert.match(
      src,
      /data-testid="catalog-category-filter-bar"/,
      'CatalogClientView must render the category filtration bar with data-testid="catalog-category-filter-bar"'
    );
    assert.match(
      src,
      /role="tablist"/,
      'Category filtration bar must use role="tablist" for accessibility'
    );
    assert.match(
      src,
      /data-testid="catalog-filter-tab-all"/,
      'Category filtration bar must include the All Courses tab'
    );
    assert.match(
      src,
      /Array\.isArray\(course\.categories\)/,
      'CatalogClientView must inspect course.categories array so a course linked to multiple filters appears under every linked filter tab'
    );
    assert.match(
      src,
      /filteredCourses\.map\(\(course\)/,
      'Catalog grid must render filteredCourses based on the active category tab'
    );
    assert.match(
      src,
      /data-testid="catalog-category-empty-state"/,
      'CatalogClientView must provide a clean empty state when a selected category has zero courses'
    );
  });

  it('implements a pure DOM/CSS sliding active tab indicator and directional tab panel transition without external libraries or glassmorphism', () => {
    const src = readSrcFile('components/catalog/CatalogClientView.tsx');

    assert.match(
      src,
      /data-testid="catalog-category-slider-track"/,
      'CatalogClientView must render the inner relative slider track for deterministic RTL/LTR measurement'
    );
    assert.match(
      src,
      /data-testid="catalog-category-slider-pill"/,
      'CatalogClientView must render the sliding active pill element inside the category filter bar'
    );
    assert.match(
      src,
      /translate3d\(\$\{sliderMetrics\.x\}px,\s*\$\{sliderMetrics\.y\}px,\s*0\)/,
      'Sliding pill must use hardware-accelerated translate3d positioning'
    );
    assert.match(
      src,
      /cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\)/,
      'Sliding pill must animate transform and width smoothly across intermediate tabs using a smooth cubic-bezier curve'
    );
    assert.match(
      src,
      /data-testid="catalog-category-tab-panel"/,
      'CatalogClientView must wrap the filtered courses view in a directional slide/fade tab panel'
    );
    assert.doesNotMatch(
      src,
      /framer-motion|gsap|react-spring|motion\/react/,
      'CatalogClientView must not import any external animation library'
    );
    assert.doesNotMatch(
      src,
      /backdrop-blur/,
      'CatalogClientView category tabs slider must preserve solid colors and backgrounds without glassmorphism'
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

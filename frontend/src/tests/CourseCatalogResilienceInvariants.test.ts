/**
 * Purpose: Regression invariants protecting public courses from vanishing into error/404 screens
 *          on page enter/refresh, guarding `/[locale]/courses`, encoded slugs, SSR fallbacks,
 *          and resilient owner detection in AdminUsersPage.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isCourseDetailBlockingError,
  normalizeCourseSlug,
  resolveCatalogQueryState,
  type DetailedCourse,
} from '../hooks/useCatalog';

const srcRoot = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(srcRoot, relPath), 'utf8');
}

describe('Course Catalog Refresh Resilience & 404 Prevention Invariants', () => {
  it('1. Preserves SSR/cached courses when a background client refresh fails, while surfacing honest errors when zero courses exist', () => {
    const ssrCourses = [{ id: 'c1', slug: 'auto-detailing' }];

    // Background refresh fails (500 / 404 / network) AFTER SSR courses were rendered
    const failedRefreshWithSeed = resolveCatalogQueryState({
      data: ssrCourses,
      initialCourses: ssrCourses,
      isLoading: false,
      isError: true,
    });
    assert.deepEqual(failedRefreshWithSeed.courses, ssrCourses);
    assert.equal(failedRefreshWithSeed.isLoading, false);
    assert.equal(
      failedRefreshWithSeed.isError,
      false,
      'Valid SSR courses must NOT be wiped out into a blocking error card on background refetch error'
    );
    assert.equal(failedRefreshWithSeed.isRefreshError, true);

    // No SSR seed and client fetch failed -> honest blocking error state (no mock fallback)
    const failedEmptyFetch = resolveCatalogQueryState({
      data: undefined,
      initialCourses: [],
      isLoading: false,
      isError: true,
    });
    assert.deepEqual(failedEmptyFetch.courses, []);
    assert.equal(failedEmptyFetch.isError, true);
    assert.equal(failedEmptyFetch.isRefreshError, false);

    // Genuinely empty catalog with successful fetch -> honest empty state
    const genuineEmpty = resolveCatalogQueryState({
      data: [],
      initialCourses: [],
      isLoading: false,
      isError: false,
    });
    assert.deepEqual(genuineEmpty.courses, []);
    assert.equal(genuineEmpty.isError, false);
    assert.equal(genuineEmpty.isLoading, false);
  });

  it('2. Normalizes encoded and Arabic course slugs without false Course Not Found throws', () => {
    assert.equal(normalizeCourseSlug('auto-detailing'), 'auto-detailing');
    assert.equal(normalizeCourseSlug('  phone-repair  '), 'phone-repair');
    assert.equal(
      normalizeCourseSlug('%D8%AF%D9%88%D8%B1%D8%A9-%D8%A7%D9%84%D8%AA%D8%B5%D9%85%D9%8A%D9%85'),
      'دورة-التصميم'
    );
    assert.equal(normalizeCourseSlug('%E0%A4%A'), '%E0%A4%A');
    assert.equal(normalizeCourseSlug(null), '');
  });

  it('3. Keeps SSR-loaded course detail visible on transient 5xx/network refresh failures while respecting genuine 404 ERR_COURSE_NOT_FOUND', () => {
    const sampleCourse = {
      id: 'c1',
      slug: 'auto-detailing',
      title_ar: 'دورة',
      title_en: 'Course',
      description_ar: '',
      description_en: '',
      cover_image_url: '',
      bundle_price_cents: 1000,
      bundle_promotional_tickets: 10,
      display_price_label: '$10.00',
      parts_count: 6,
      parts: [],
    } as DetailedCourse;

    // Transient 500 error while course is already loaded -> keep course visible
    assert.equal(
      isCourseDetailBlockingError({
        course: sampleCourse,
        isError: true,
        error: { httpStatus: 500, code: 'ERR_HTTP' },
      }),
      false
    );

    // Transient upstream 404 HTML without ERR_COURSE_NOT_FOUND while course is loaded -> keep course visible
    assert.equal(
      isCourseDetailBlockingError({
        course: sampleCourse,
        isError: true,
        error: { httpStatus: 404, code: 'ERR_HTTP' },
      }),
      false
    );

    // Authoritative backend deletion/unpublish (404 + ERR_COURSE_NOT_FOUND) -> show Not Found
    assert.equal(
      isCourseDetailBlockingError({
        course: sampleCourse,
        isError: true,
        error: { httpStatus: 404, code: 'ERR_COURSE_NOT_FOUND' },
      }),
      true
    );

    // Missing course altogether -> show Not Found
    assert.equal(
      isCourseDetailBlockingError({
        course: null,
        isError: false,
        error: null,
      }),
      true
    );
  });

  it('4. CatalogClientView, CourseDetailClientView, and LessonPlayerClientView never hide loaded courses on transient refetch errors', () => {
    const catalogSrc = readSrc('components/catalog/CatalogClientView.tsx');
    assert.ok(
      catalogSrc.includes('{isError && (!courses || courses.length === 0) && ('),
      'CatalogClientView must only show blocking error card when courses list is empty'
    );
    assert.ok(
      catalogSrc.includes('{!isLoading && courses && courses.length > 0 && (') &&
        !catalogSrc.includes('{!isLoading && !isError && courses && courses.length > 0 && ('),
      'CatalogClientView must not wipe populated courses grid when a background refetch fails'
    );

    const detailSrc = readSrc('components/course/CourseDetailClientView.tsx');
    const lessonSrc = readSrc('components/lesson/LessonPlayerClientView.tsx');
    assert.ok(
      detailSrc.includes('isCourseDetailBlockingError({ course, isError, error })'),
      'CourseDetailClientView must delegate blocking error checks to isCourseDetailBlockingError'
    );
    assert.ok(
      lessonSrc.includes('isCourseDetailBlockingError({ course, isError, error })'),
      'LessonPlayerClientView must delegate blocking error checks to isCourseDetailBlockingError'
    );
  });

  it('5. Provides /[locale]/courses/page.tsx redirect route, upgrades server-catalog fallback coverage, and hardens owner detection in AdminUsersPage', () => {
    const coursesIndexPath = path.join(srcRoot, 'app/[locale]/courses/page.tsx');
    assert.ok(fs.existsSync(coursesIndexPath), 'app/[locale]/courses/page.tsx must exist to prevent /ar/courses 404');
    const coursesIndexSrc = fs.readFileSync(coursesIndexPath, 'utf8');
    assert.ok(coursesIndexSrc.includes("redirect({ href: '/', locale })"));

    const serverCatalogSrc = readSrc('lib/server-catalog.ts');
    assert.ok(
      serverCatalogSrc.includes("fetchBackendWithFallback(`/catalog/courses/${encodedSlug}`") &&
        serverCatalogSrc.includes("'/draws/concluded'") &&
        serverCatalogSrc.includes('primaryRes.status >= 500'),
      'server-catalog.ts must route course detail & concluded draws through fetchBackendWithFallback and retry on upstream 5xx'
    );

    const usersPageSrc = readSrc('app/[locale]/admin/users/page.tsx');
    assert.ok(
      usersPageSrc.includes('const isCurrentUserOwner = isProtectedOwnerUser(currentAdmin);'),
      'AdminUsersPage must resolve Founding Protected Owner status via isProtectedOwnerUser(currentAdmin)'
    );
  });
});

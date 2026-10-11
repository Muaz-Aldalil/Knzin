/**
 * Course Catalog Archive & Admin Authoring Guide Invariants Test Suite
 *
 * Verifies:
 * 1. Preserved mock course reference archive completeness (8 courses, 45 parts) in docs/reference/.
 * 2. Total elimination of mock courses from frontend runtime, hooks, server loaders, and static params.
 * 3. Removal of hardcoded mock defaults from admin course authoring forms.
 * 4. Presence and integrity of the bilingual Admin Course Authoring Guide.
 * 5. Lifecycle and deletion recovery invariants.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = path.resolve(__dirname, '../../..');
const frontendSrc = path.resolve(__dirname, '..');
const referenceJsonPath = path.resolve(projectRoot, 'docs/reference/course-curriculum-examples.json');
const referenceReadmePath = path.resolve(projectRoot, 'docs/reference/README.md');

describe('Preserved Reference Catalog Invariants', () => {
  it('reference archive exists at docs/reference/course-curriculum-examples.json with durable metadata', () => {
    assert.ok(fs.existsSync(referenceJsonPath), 'Reference JSON file must exist in docs/reference/');
    assert.ok(fs.existsSync(referenceReadmePath), 'Reference README file must exist in docs/reference/');

    const content = fs.readFileSync(referenceJsonPath, 'utf8');
    const json = JSON.parse(content);

    assert.ok(json.metadata, 'Archive must include metadata header');
    assert.equal(json.metadata.reference_only, true);
    assert.equal(json.metadata.is_live_catalog, false);
    assert.equal(json.metadata.is_production_seed, false);
    assert.equal(json.metadata.total_courses, 8);
    assert.equal(json.metadata.total_parts, 45);
  });

  it('reference archive faithfully preserves all 8 vocational courses and 45 modular parts', () => {
    const content = fs.readFileSync(referenceJsonPath, 'utf8');
    const json = JSON.parse(content);
    const courses = json.courses;

    assert.equal(courses.length, 8, 'Archive must contain exactly 8 original curriculum courses');

    let totalParts = 0;
    const expectedSlugs = [
      'auto-detailing',
      'barber-styling',
      'cctv-smart-security',
      'freelance-design',
      'hvac-refrigeration',
      'phone-repair',
      'solar-installation',
      'specialty-coffee-barista',
    ];

    for (const course of courses) {
      assert.ok(course.id, `Course ${course.slug} must have an ID`);
      assert.ok(course.slug, `Course must have a slug`);
      assert.ok(course.title_ar, `Course ${course.slug} must have Arabic title`);
      assert.ok(course.title_en, `Course ${course.slug} must have English title`);
      assert.ok(course.description_ar, `Course ${course.slug} must have Arabic description`);
      assert.ok(course.description_en, `Course ${course.slug} must have English description`);
      assert.ok(course.bundle_price_cents > 0, `Course ${course.slug} must have bundle price in cents`);
      assert.ok(course.bundle_promotional_tickets > 0, `Course ${course.slug} must have promotional tickets`);
      assert.ok(Array.isArray(course.parts), `Course ${course.slug} must have parts array`);
      assert.ok(course.parts.length > 0, `Course ${course.slug} must have at least one part`);

      totalParts += course.parts.length;

      for (const part of course.parts) {
        assert.ok(part.id, 'Part must have an ID');
        assert.ok(typeof part.part_number === 'number', 'Part must have a part_number');
        assert.ok(part.title_ar, 'Part must have Arabic title');
        assert.ok(part.title_en, 'Part must have English title');
        assert.ok(part.part_price_cents > 0, 'Part must have price in cents');
        assert.ok(typeof part.duration_minutes === 'number', 'Part must have duration');
      }
    }

    assert.equal(totalParts, 45, 'Total parts across all archived courses must be exactly 45');
    const actualSlugs = courses.map((c: any) => c.slug);
    assert.deepEqual(actualSlugs.sort(), expectedSlugs.sort());
  });
});

describe('Runtime Mock Removal & Isolation Invariants', () => {
  it('mock-courses.ts is completely removed from frontend/src/data/', () => {
    const mockFilePath = path.resolve(frontendSrc, 'data/mock-courses.ts');
    assert.equal(fs.existsSync(mockFilePath), false, 'frontend/src/data/mock-courses.ts must not exist');
  });

  it('no file in frontend/src imports DETAILED_COURSES_MOCK, FALLBACK_COURSES, or reference JSON archive', () => {
    function scanDir(dir: string): string[] {
      let results: string[] = [];
      const list = fs.readdirSync(dir);
      for (const file of list) {
        if (file === 'node_modules' || file === '.next' || file === 'tests') continue;
        const fullPath = path.resolve(dir, file);
        const stat = fs.statSync(fullPath);
        if (stat && stat.isDirectory()) {
          results = results.concat(scanDir(fullPath));
        } else if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js')) {
          results.push(fullPath);
        }
      }
      return results;
    }

    const files = scanDir(frontendSrc);
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(
        !content.includes('DETAILED_COURSES_MOCK'),
        `File ${path.relative(projectRoot, file)} contains forbidden reference to DETAILED_COURSES_MOCK`
      );
      assert.ok(
        !content.includes('FALLBACK_COURSES'),
        `File ${path.relative(projectRoot, file)} contains forbidden reference to FALLBACK_COURSES`
      );
      assert.ok(
        !content.includes("from '@/data/mock-courses'") && !content.includes("from './mock-courses'"),
        `File ${path.relative(projectRoot, file)} contains forbidden import from mock-courses`
      );
      assert.ok(
        !content.match(/import\s+.*course-curriculum-examples\.json/),
        `File ${path.relative(projectRoot, file)} illegally imports the reference-only JSON archive into runtime`
      );
    }
  });

  it('server-catalog.ts returns empty array on failure without mock data fallback', () => {
    const serverCatalogPath = path.resolve(frontendSrc, 'lib/server-catalog.ts');
    const content = fs.readFileSync(serverCatalogPath, 'utf8');

    // Verify it doesn't import any mock data symbols
    assert.ok(!content.includes('DETAILED_COURSES_MOCK'));
    assert.ok(!content.includes('FALLBACK_COURSES'));
    // Verify fallbacks are empty array and null
    assert.ok(content.includes('return [];'), 'server-catalog.ts must return empty array on failure');
    assert.ok(content.includes('return null;'), 'getCourseDetailServer must return null on failure');
  });

  it('useCatalog.ts client hook returns genuine empty array or null without mocks', () => {
    const useCatalogPath = path.resolve(frontendSrc, 'hooks/useCatalog.ts');
    const content = fs.readFileSync(useCatalogPath, 'utf8');

    assert.ok(!content.includes('DETAILED_COURSES_MOCK'));
    assert.ok(!content.includes('FALLBACK_COURSES'));
    assert.ok(content.includes("throw new Error('Course not found')"));
  });

  it('public dynamic routes do not export mock course slugs in generateStaticParams', () => {
    const courseDetailRoute = path.resolve(frontendSrc, 'app/[locale]/courses/[slug]/page.tsx');
    const courseLearnRoute = path.resolve(frontendSrc, 'app/[locale]/courses/[slug]/learn/page.tsx');
    const lessonRoute = path.resolve(frontendSrc, 'app/[locale]/lessons/[slug]/page.tsx');

    for (const routePath of [courseDetailRoute, courseLearnRoute, lessonRoute]) {
      const content = fs.readFileSync(routePath, 'utf8');
      assert.ok(
        !content.includes('generateStaticParams'),
        `Route ${path.relative(projectRoot, routePath)} must not generate static params from mocks`
      );
      assert.ok(
        !content.includes('DETAILED_COURSES_MOCK'),
        `Route ${path.relative(projectRoot, routePath)} must not reference DETAILED_COURSES_MOCK`
      );
    }
  });
});

describe('Admin Authoring Forms & Guide Invariants', () => {
  it('new course form initializes with clean empty state and no fake outcomes', () => {
    const newCoursePath = path.resolve(frontendSrc, 'app/[locale]/admin/courses/new/page.tsx');
    const content = fs.readFileSync(newCoursePath, 'utf8');

    // Must not have hardcoded sample strings
    assert.ok(!content.includes('تصحيح طلاء السيارات'), 'New course form must not default to sample titles');
    assert.ok(!content.includes('paint-correction-mastery'), 'New course form must not default to sample slug');
    // Must initialize outcomes as empty array
    assert.ok(content.includes('useState<OutcomeItem[]>([]);'), 'Outcomes must initialize empty');
    // Must contain link to authoring guide
    assert.ok(content.includes('/admin/courses/guide'), 'New course form must link to authoring guide');
  });

  it('course edit form allows removing all outcomes and displays empty state', () => {
    const editCoursePath = path.resolve(frontendSrc, 'app/[locale]/admin/courses/[id]/page.tsx');
    const content = fs.readFileSync(editCoursePath, 'utf8');

    assert.ok(!content.includes('paint-correction-mastery'), 'Edit course form must not hardcode sample fallback slug');
    assert.ok(content.includes('outcomes.length === 0'), 'Edit form must render empty state when outcomes is empty');
    assert.ok(content.includes('/admin/courses/guide'), 'Edit course form must link to authoring guide');
  });

  it('admin courses list header contains link to authoring guide', () => {
    const adminCoursesPath = path.resolve(frontendSrc, 'app/[locale]/admin/courses/page.tsx');
    const content = fs.readFileSync(adminCoursesPath, 'utf8');

    assert.ok(content.includes('/admin/courses/guide'), 'Admin courses list header must link to authoring guide');
    assert.ok(content.includes('data-testid="course-guide-button"'));
  });

  it('authoring guide page exists, covers all 10 authoring topics, and never renders mock courses', () => {
    const guidePath = path.resolve(frontendSrc, 'app/[locale]/admin/courses/guide/page.tsx');
    assert.ok(fs.existsSync(guidePath), 'Authoring guide page must exist');

    const content = fs.readFileSync(guidePath, 'utf8');
    // Check coverage of all 10 topics
    assert.ok(content.includes('Course Creation, Unique Slugs'), 'Must cover Topic 1: Slugs & Creation');
    assert.ok(content.includes('Selecting and Configuring Course Cover Media'), 'Must cover Topic 2: Cover Media');
    assert.ok(content.includes('Vocational Competencies and Learning Outcomes'), 'Must cover Topic 3: Outcomes');
    assert.ok(content.includes('Modular Curriculum Parts'), 'Must cover Topic 4: Modular Parts');
    assert.ok(content.includes('Lesson Media: Video Streams, PDF Manuals'), 'Must cover Topic 5: Lesson Media');
    assert.ok(content.includes('Pricing Economics: Bundle Discount'), 'Must cover Topic 6: Pricing');
    assert.ok(content.includes('Pre-Publishing Quality and Integrity Checklist'), 'Must cover Topic 7: Checklist');
    assert.ok(content.includes('Previewing and Verifying the Learner Experience'), 'Must cover Topic 8: Preview');
    assert.ok(content.includes('Course Lifecycle: Drafts, Active Publication'), 'Must cover Topic 9: Lifecycle');
    assert.ok(content.includes('Deletion, Safe Archival Invariants, and Recovery Truth'), 'Must cover Topic 10: Deletion & Recovery');

    // Must never render mock course data structures
    assert.ok(!content.includes('DETAILED_COURSES_MOCK'));
    assert.ok(!content.includes('FALLBACK_COURSES'));
    // Must be protected by AdminGuard
    assert.ok(content.includes('AdminGuard requiredCapability="manage_platform_settings"'));
  });
});

describe('Database Architecture & Recovery Gap Invariants', () => {
  it('confirms Course model has no SoftDeletes, establishing that draft deletion is permanent', () => {
    const courseModelPath = path.resolve(projectRoot, 'backend/app/Models/Course.php');
    const content = fs.readFileSync(courseModelPath, 'utf8');

    assert.ok(!content.includes('use SoftDeletes;'), 'Course model must not have SoftDeletes (hard deletes for drafts)');
  });

  it('confirms AdminCourseService safely archives courses with active students and forbids data destruction', () => {
    const servicePath = path.resolve(projectRoot, 'backend/app/Services/Admin/AdminCourseService.php');
    const content = fs.readFileSync(servicePath, 'utf8');

    assert.ok(content.includes('COURSE_ARCHIVED_ACTIVE_STUDENTS'), 'Service must log safe archival audit event');
    assert.ok(content.includes("update(['is_active' => false])"), 'Service must deactivate course instead of hard-deleting');
  });
});

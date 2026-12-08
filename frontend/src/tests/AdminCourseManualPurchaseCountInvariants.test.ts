import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(SRC_ROOT, relPath), 'utf8');
}

describe('Admin Course manual starting purchase count + dynamic order increment', () => {
  const editPage = readSrc('app/[locale]/admin/courses/[id]/page.tsx');
  const newPage = readSrc('app/[locale]/admin/courses/new/page.tsx');
  const hook = readSrc('hooks/admin/useAdminCourses.ts');
  const adminTypes = readSrc('types/admin.ts');
  const courseCard = readSrc('components/catalog/CourseCard.tsx');
  const courseDetail = readSrc('components/course/CourseDetailClientView.tsx');

  it('1. Create and Edit admin forms expose the manual starting purchase count input and send sales_base_count', () => {
    for (const [name, source] of [['edit', editPage], ['new', newPage]] as const) {
      assert.ok(
        source.includes('data-testid="course-sales-base-count-input"'),
        `${name} form must render the manual starting purchase count input`
      );
      assert.ok(
        source.includes('sales_base_count:'),
        `${name} form must persist sales_base_count in its submit payload`
      );
      assert.ok(
        source.includes('purchase_count:'),
        `${name} form must pass the live purchase_count into the CourseCard preview`
      );
      assert.ok(
        !/<input[^>]*data-testid="course-sales-base-count-input"[^>]*\srequired/.test(source),
        `${name} manual purchase count input must allow 0 or empty without native required lock`
      );
    }
  });

  it('2. Edit form edits raw sales_base_count (not summed purchase_count) and displays live base + real orders breakdown', () => {
    assert.ok(
      editPage.includes('setSalesBaseCount(String(course.sales_base_count ?? 0))'),
      'Edit form must initialize from raw sales_base_count so saving never double-counts completed orders'
    );
    assert.ok(
      editPage.includes('course?.completed_purchases_count ?? 0'),
      'Edit form must read real completed_purchases_count separately from the editable base'
    );
    assert.ok(
      editPage.includes('previewSalesBaseCount + realCompletedPurchases'),
      'Edit form must compute effective live total as manual base + real completed orders'
    );
    assert.ok(
      editPage.includes('data-testid="course-sales-count-breakdown"'),
      'Edit form must render the live manual base + real purchases breakdown'
    );
  });

  it('3. Admin types and mutation payloads include sales_base_count and purchase accounting fields', () => {
    assert.ok(
      (hook.match(/sales_base_count\?: number;/g) || []).length >= 2,
      'CreateCoursePayload and UpdateCoursePayload must both type sales_base_count'
    );
    assert.ok(
      adminTypes.includes('sales_base_count?: number;') &&
        adminTypes.includes('completed_purchases_count?: number;') &&
        adminTypes.includes('purchase_count?: number;'),
      'AdminCourse type must declare sales_base_count, completed_purchases_count, and purchase_count'
    );
  });

  it('4. CourseCard and CourseDetailClientView preserve 0 via nullish coalescing instead of falling back to 2397', () => {
    assert.ok(
      courseCard.includes('course.purchase_count ?? 2397'),
      'CourseCard must use nullish coalescing so a manual count of 0 is preserved'
    );
    assert.ok(
      courseDetail.includes('course.purchase_count ?? 2397'),
      'CourseDetailClientView must use nullish coalescing so a manual count of 0 is preserved'
    );
  });
});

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

describe('Admin Course pricing — optional struck-through original price replaces IQD display label', () => {
  const editPage = readSrc('app/[locale]/admin/courses/[id]/page.tsx');
  const newPage = readSrc('app/[locale]/admin/courses/new/page.tsx');
  const listPage = readSrc('app/[locale]/admin/courses/page.tsx');
  const hook = readSrc('hooks/admin/useAdminCourses.ts');

  it('1. Create and edit forms drop the IQD Display Label input and expose an optional original price input', () => {
    for (const [name, source] of [['edit', editPage], ['new', newPage]] as const) {
      assert.ok(!source.includes('IQD Display Label'), `${name} form must not render the IQD Display Label input`);
      assert.ok(!source.includes('setDisplayPriceLabel'), `${name} form must not keep IQD label state`);
      assert.ok(source.includes('data-testid="course-original-price-input"'), `${name} form must render the original price input`);
      assert.ok(source.includes('compare_at_price_cents'), `${name} form must send compare_at_price_cents`);
      assert.ok(!/<input[^>]*data-testid="course-original-price-input"[^>]*\srequired/.test(source), `${name} original price must stay optional`);
    }
  });

  it('2. Original price must exceed the current price or be empty (client validation)', () => {
    assert.ok(editPage.includes('parsedOriginal <= parsedPrice'), 'Edit form must reject original price <= current price');
    assert.ok(newPage.includes('parsedOriginal <= priceCents / 100'), 'New form must reject original price <= current price');
  });

  it('3. Admin list shows the original price struck-through instead of the IQD label', () => {
    assert.ok(listPage.includes('line-through') && listPage.includes('original_bundle_price_cents'), 'List must strike through original price');
    assert.ok(!listPage.includes('item.display_price_label'), 'List must not render the IQD display label');
  });

  it('4. Payload types include compare_at_price_cents', () => {
    assert.ok((hook.match(/compare_at_price_cents\?: number;/g) || []).length >= 2, 'Create and Update payloads must type compare_at_price_cents');
  });
});

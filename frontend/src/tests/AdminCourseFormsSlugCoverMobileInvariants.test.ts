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

describe('Admin Course forms — cover image, slug removal, and mobile header actions', () => {
  const editPage = readSrc('app/[locale]/admin/courses/[id]/page.tsx');
  const newPage = readSrc('app/[locale]/admin/courses/new/page.tsx');
  const listPage = readSrc('app/[locale]/admin/courses/page.tsx');
  const guidePage = readSrc('app/[locale]/admin/courses/guide/page.tsx');

  it('1. Cover image input does not use type="url" so uploaded relative /storage/ paths are not blocked by native browser validation', () => {
    for (const [name, source] of [['edit', editPage], ['new', newPage]] as const) {
      assert.ok(!source.includes('type="url"'), `${name} course form must not use type="url"`);
      assert.ok(source.includes('inputMode="url"'), `${name} course form cover input must keep inputMode="url"`);
      assert.ok(source.includes('validateMediaUrlInput'), `${name} course form must keep app-level media URL validation`);
    }
  });

  it('2. Slug is removed from the admin course create/edit forms and is not sent in payloads', () => {
    for (const [name, source] of [['edit', editPage], ['new', newPage]] as const) {
      assert.ok(!source.includes('setSlug'), `${name} course form must not hold slug state`);
      assert.ok(!/slug:\s*slug/.test(source) && !source.includes('slug.trim()'), `${name} course form must not send slug`);
      assert.ok(!source.includes('Course Slug') && !source.includes('Custom Slug'), `${name} course form must not render a slug field`);
    }
  });

  it('3. Admin course list and guide do not surface slug text or slug search wording', () => {
    assert.ok(!/>\s*\{item\.slug\}\s*</.test(listPage), 'Admin course list must not render the slug text');
    assert.ok(!listPage.includes('Search courses or slug'), 'Admin course search placeholder must not mention slug');
    assert.ok(!guidePage.includes('slugUnique'), 'Authoring guide checklist must not include slug item');
    assert.ok(!guidePage.includes('Slug Constraints'), 'Authoring guide must not document slug rules');
  });

  it('4. Edit header actions wrap into a 2-column grid on mobile so the four buttons never overflow', () => {
    assert.ok(
      editPage.includes('data-testid="admin-course-header-actions"') &&
        editPage.includes('grid grid-cols-2 gap-2 sm:flex sm:flex-wrap'),
      'Header actions must use grid-cols-2 on mobile and flex-wrap from sm'
    );
  });
});

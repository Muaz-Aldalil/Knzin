import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { searchCatalog, rankCoursesForCatalogSearch } from '../lib/search/ground';

const SRC_DIR = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(SRC_DIR, relPath), 'utf8');
}

describe('Platform-Wide 3-Tier Search Engine & Analytics Separation Invariants', () => {
  it('ranks curriculum-topic queries (e.g., "JavaScript") to the most relevant course with matchedTopic badge, predictions, and relatedCourses', () => {
    const resEn = searchCatalog('JavaScript', 'relevance', 'en');

    assert.ok(resEn.results.length > 0, 'Searching "JavaScript" must return curriculum-topic results');
    assert.equal(resEn.results[0].courseSlug, 'freelance-design');
    assert.equal(resEn.results[0].matchType, 'curriculum_topic');
    assert.ok(
      resEn.results[0].matchedTopic && resEn.results[0].matchedTopic.length > 0,
      'Must include matchedTopic explaining why the course matched'
    );
    assert.ok(resEn.predictions && resEn.predictions.length > 0, 'Must return predicted search queries');
    assert.ok(resEn.relatedCourses && resEn.relatedCourses.length > 0, 'Must return related courses');
    assert.equal(resEn.isFallbackSuggestion, false);

    // Verify strict descending relevance order
    for (let i = 1; i < resEn.results.length; i++) {
      assert.ok(
        (resEn.results[i - 1].score ?? 0) >= (resEn.results[i].score ?? 0),
        'Search results must be sorted strictly by score DESC'
      );
    }
  });

  it('prevents dead-end searches when a course does not exist yet on the platform by returning relatedCourses and predictions', () => {
    const resMissing = searchCatalog('QuantumRobotics2099', 'relevance', 'en');

    assert.equal(resMissing.results.length, 0);
    assert.equal(resMissing.isFallbackSuggestion, true);
    assert.ok(resMissing.predictions && resMissing.predictions.length > 0, 'Fallback search must still provide predicted queries');
    assert.ok(
      resMissing.relatedCourses && resMissing.relatedCourses.length === 3,
      'Fallback search must return the closest/featured courses on the platform so the user never hits a dead end'
    );
    assert.match(resMissing.reply, /haven't added a dedicated/);
  });

  it('ranks catalog courses for inline CatalogClientView search and provides fallback relatedMatches', () => {
    const sampleCourses = [
      {
        id: '1',
        slug: 'mobile-maintenance',
        title_ar: 'صيانة الهواتف',
        title_en: 'Smartphone Hardware Maintenance',
        description_ar: 'تشخيص الأعطال واللحام المجهري',
        description_en: 'Motherboard diagnostics and BGA micro-soldering',
      },
      {
        id: '2',
        slug: 'freelance-design',
        title_ar: 'التصميم الجرافيكي والعمل الحر',
        title_en: 'Graphic Design & Digital Freelancing',
        description_ar: 'تصميم الهوية البصرية وواجهات الويب',
        description_en: 'Brand identity, UI/UX web interfaces, and freelancing',
      },
    ];

    const jsSearch = rankCoursesForCatalogSearch(sampleCourses, 'JavaScript', 'en');
    assert.equal(jsSearch.directMatches.length, 1);
    assert.equal(jsSearch.directMatches[0].course.slug, 'freelance-design');
    assert.ok(jsSearch.directMatches[0].matchedTopic);
    assert.equal(jsSearch.relatedMatches.length, 1);
    assert.equal(jsSearch.relatedMatches[0].slug, 'mobile-maintenance');

    const missingSearch = rankCoursesForCatalogSearch(sampleCourses, 'CookingMasterclass', 'en');
    assert.equal(missingSearch.directMatches.length, 0);
    assert.equal(missingSearch.isFallback, true);
    assert.equal(missingSearch.relatedMatches.length, 2);
  });

  it('wires 3-tier search UI across both SearchCommandDialog and CatalogClientView without horizontal overflow', () => {
    const dialogSrc = readSrc('components/search/SearchCommandDialog.tsx');
    assert.ok(dialogSrc.includes('data-testid="search-predicted-queries"'));
    assert.ok(dialogSrc.includes('data-testid="search-related-courses"'));
    assert.ok(dialogSrc.includes('data-testid="search-fallback-notice"'));
    assert.ok(dialogSrc.includes('data-testid="search-result-matched-topic"'));
    assert.ok(
      dialogSrc.includes('max-h-[60vh] sm:max-h-[69vh] overflow-y-auto overflow-x-hidden'),
      'Search results scroll box must enforce overflow-x-hidden to prevent horizontal scrollbars'
    );
    assert.ok(
      dialogSrc.includes('data-testid="search-result-matched-topic"') &&
        dialogSrc.includes('min-w-0 flex-1 overflow-hidden'),
      'Matched topic badge must be shrinkable and truncated (min-w-0 flex-1 overflow-hidden) so long Arabic/English topic labels never overflow horizontally'
    );

    const catalogSrc = readSrc('components/catalog/CatalogClientView.tsx');
    assert.ok(catalogSrc.includes('data-testid="catalog-inline-search-input"'));
    assert.ok(catalogSrc.includes('data-testid="catalog-search-predictions"'));
    assert.ok(catalogSrc.includes('data-testid="catalog-search-fallback-suggestions"'));
  });
});

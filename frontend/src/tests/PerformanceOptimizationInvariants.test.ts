import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(__dirname, '../..');

function readFrontendFile(relPath: string): string {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf8');
}

describe('6-Stage KNZiN Performance, Caching & Asset Upgrade Invariants', () => {
  it('Stage 1: DeveloperAttribution uses optimized WebP logo and public/digage-logo.png is under 100KB', () => {
    const attributionSrc = readFrontendFile('src/components/layout/DeveloperAttribution.tsx');
    assert.ok(attributionSrc.includes('src="/images/digage-logo.webp"'));
    assert.ok(attributionSrc.includes('logoSize = 64'));
    assert.ok(attributionSrc.includes('width={logoSize}'));

    const logoStat = fs.statSync(path.join(FRONTEND_ROOT, 'public/digage-logo.png'));
    assert.ok(logoStat.size < 100 * 1024, `Expected digage-logo.png < 100KB, got ${logoStat.size}`);
  });

  it('Stage 4: server-catalog.ts attaches Next.js cache tags and /api/revalidate route validates x-revalidate-secret', () => {
    const serverCatalogSrc = readFrontendFile('src/lib/server-catalog.ts');
    assert.ok(serverCatalogSrc.includes("tags: ['courses']"));
    assert.ok(serverCatalogSrc.includes('`course-${slug}`'));
    assert.ok(serverCatalogSrc.includes("tags: ['cms']"));
    assert.ok(serverCatalogSrc.includes("tags: ['draws']"));

    const revalidateRouteSrc = readFrontendFile('src/app/api/revalidate/route.ts');
    assert.ok(revalidateRouteSrc.includes('x-revalidate-secret'));
    assert.ok(revalidateRouteSrc.includes('process.env.REVALIDATE_SECRET'));
    assert.ok(revalidateRouteSrc.includes('revalidateTag('));
  });

  it('Stage 5.1: Raffle SSR page seeds QueryClient with draws & draws-winners and wraps DrawsArena in HydrationBoundary', () => {
    const rafflePageSrc = readFrontendFile('src/app/[locale]/raffle/page.tsx');
    assert.ok(rafflePageSrc.includes('HydrationBoundary'));
    assert.ok(rafflePageSrc.includes('dehydrate(queryClient)'));
    assert.ok(rafflePageSrc.includes("['draws']"));
    assert.ok(rafflePageSrc.includes("['draws-winners']"));
  });

  it('Stage 5.2 & 5.3: useLearnerDashboard and useCourseProgress enforce 30s staleTime and deduplicate course progress', () => {
    const dashboardSrc = readFrontendFile('src/hooks/useLearnerDashboard.ts');
    assert.ok(dashboardSrc.includes('30_000'));

    const progressSrc = readFrontendFile('src/lib/progress.ts');
    assert.ok(progressSrc.includes('export function useCourseProgress'));
    assert.ok(progressSrc.includes('staleTime: 30_000'));
    assert.ok(progressSrc.includes('export async function markLessonComplete'));
    assert.ok(progressSrc.includes('export async function updateLessonPosition'));

    const apiProgressSrc = readFrontendFile('src/lib/api/progress.ts');
    assert.ok(apiProgressSrc.includes("from '@/lib/progress'"));

    const courseDetailSrc = readFrontendFile('src/components/course/CourseDetailClientView.tsx');
    assert.ok(courseDetailSrc.includes('useCourseProgress('));

    const lessonPlayerSrc = readFrontendFile('src/components/lesson/LessonPlayerClientView.tsx');
    assert.ok(lessonPlayerSrc.includes('useCourseProgress('));
  });

  it('Stage 5.4: InAppPdfReader eagerly renders pages 1-2 and lazy-renders page > 2 via IntersectionObserver', () => {
    const pdfReaderSrc = readFrontendFile('src/components/lesson/InAppPdfReader.tsx');
    assert.ok(pdfReaderSrc.includes('pageNumber <= 2'));
    assert.ok(pdfReaderSrc.includes("typeof IntersectionObserver === 'undefined'"));
    assert.ok(pdfReaderSrc.includes("rootMargin: '600px 0px'"));
  });

  it('Stage 5.5: /api/search route implements bounded 250-entry 5-minute LRU cache', () => {
    const searchRouteSrc = readFrontendFile('src/app/api/search/route.ts');
    assert.ok(searchRouteSrc.includes('MAX_SEARCH_CACHE_ENTRIES = 250'));
    assert.ok(searchRouteSrc.includes('SEARCH_CACHE_TTL_MS = 5 * 60 * 1000'));
    assert.ok(searchRouteSrc.includes('getCachedSearchResponse'));
    assert.ok(searchRouteSrc.includes('setCachedSearchResponse'));
  });
});

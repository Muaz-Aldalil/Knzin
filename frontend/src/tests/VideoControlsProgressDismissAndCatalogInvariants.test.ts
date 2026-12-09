import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  INITIAL_VISIBLE_COURSES,
  COURSES_MORE_STEP,
  getCatalogPaginationState,
} from '../components/catalog/CatalogClientView';

const FRONTEND_ROOT = path.resolve(__dirname, '../..');

function readFrontend(relPath: string): string {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf8');
}

describe('Dismissible CourseProgressBar, YouTube-Smooth Video Controls, Watermark Removal & Show 6 More Invariants', () => {
  it('1. CourseProgressBar supports sessionStorage dismissal with accessible mobile & desktop close (X) buttons', () => {
    const src = readFrontend('src/components/course/CourseProgressBar.tsx');
    assert.ok(src.includes('COURSE_PROGRESS_BAR_DISMISSED_KEY'), 'Must define sessionStorage key constant');
    assert.ok(src.includes('window.sessionStorage.getItem(COURSE_PROGRESS_BAR_DISMISSED_KEY)'), 'Must hydrate dismiss state from sessionStorage');
    assert.ok(src.includes('window.sessionStorage.setItem(COURSE_PROGRESS_BAR_DISMISSED_KEY'), 'Must persist dismiss state in sessionStorage');
    assert.ok(src.includes('if (isDismissed)'), 'Must render null when dismissed');
    assert.ok(src.includes('data-testid="course-progress-bar-dismiss-btn"'), 'Must render desktop dismiss X button');
    assert.ok(src.includes('data-testid="course-progress-bar-dismiss-btn-mobile"'), 'Must render mobile dismiss X button');
    assert.ok(!/\b(left|right|ml|mr|pl|pr)-/.test(src), 'CourseProgressBar must use 100% CSS logical properties');
  });

  it('2. DirectVideoPlayer fixes the initialSeconds feedback loop, uses 60fps requestAnimationFrame scrubbing, and auto-hides controls in 2 seconds', () => {
    const controllerSrc = readFrontend('src/hooks/useDirectVideoController.ts');
    const playerSrc = readFrontend('src/components/lesson/DirectVideoPlayer.tsx');
    const controlsSrc = readFrontend('src/components/lesson/DirectVideoControls.tsx');
    const lessonPlayerSrc = readFrontend('src/components/lesson/LessonVideoPlayer.tsx');

    // Root-cause regression guards
    assert.ok(!controllerSrc.includes('[resolvedSrc, initialSeconds]'), 'useDirectVideoController must NEVER reset isPlaying/currentTime on initialSeconds ticks');
    assert.ok(!playerSrc.includes('[resolvedSrc, initialSeconds]'), 'DirectVideoPlayer must NEVER reset isPlaying/currentTime on initialSeconds ticks');
    assert.ok(!lessonPlayerSrc.includes('setSavedResumeSeconds(current)'), 'LessonVideoPlayer must NOT feed playback ticks back into initialSeconds prop');

    // 2-second auto-hide & 60fps smooth progress
    assert.ok(controllerSrc.includes('CONTROLS_AUTO_HIDE_MS = 2000'), 'Controls auto-hide delay must be strictly 2000ms (2s)');
    assert.ok(controllerSrc.includes('requestAnimationFrame'), 'Progress bar must run at 60fps via requestAnimationFrame');
    assert.ok(controllerSrc.includes('scaleX('), 'Progress fill must use GPU-composited transform: scaleX()');
    assert.ok(controlsSrc.includes('setPointerCapture'), 'Scrubber must use pointer capture for smooth mouse & touch dragging');
    assert.ok(controlsSrc.includes('role="slider"'), 'Scrubber must expose accessible slider semantics');

    // Modularity <= 500 line ceiling across all 3 modular files
    assert.ok(controllerSrc.split(/\r?\n/).length <= 500, 'useDirectVideoController.ts must remain <= 500 lines');
    assert.ok(playerSrc.split(/\r?\n/).length <= 500, 'DirectVideoPlayer.tsx must remain <= 500 lines');
    assert.ok(controlsSrc.split(/\r?\n/).length <= 500, 'DirectVideoControls.tsx must remain <= 500 lines');
  });

  it('3. Removes visible "KNZiN Learner • date" / learner code overlays from LessonVideoPlayer and CoursePartList while preserving anti-download protection', () => {
    const lessonPlayerSrc = readFrontend('src/components/lesson/LessonVideoPlayer.tsx');
    const partListSrc = readFrontend('src/components/catalog/CoursePartList.tsx');
    const directVideoSrc = readFrontend('src/components/lesson/DirectVideoPlayer.tsx');

    assert.ok(!lessonPlayerSrc.includes('<LessonWatermarkOverlay'), 'LessonVideoPlayer must not render visible watermark overlay');
    assert.ok(!lessonPlayerSrc.includes('{watermarkText} •'), 'LessonVideoPlayer must not render static KNZIN-LEARNER date badge');
    assert.ok(!partListSrc.includes('<LessonWatermarkOverlay'), 'CoursePartList must not render visible inline video watermark');
    assert.ok(directVideoSrc.includes('controlsList="nodownload"') && directVideoSrc.includes('data-protected-media="true"'), 'Anti-download video protections must remain intact');
  });

  it('4. Main page catalog displays 6 initial courses (2 rows of 3) and labels the button "Show 6 More (remaining left)" in EN/AR', () => {
    assert.equal(INITIAL_VISIBLE_COURSES, 6);
    assert.equal(COURSES_MORE_STEP, 6);

    const ar30 = getCatalogPaginationState(30, 6, true);
    assert.equal(ar30.visibleCount, 6);
    assert.equal(ar30.remainingCount, 24);
    assert.equal(ar30.nextVisibleCount, 12);
    assert.equal(ar30.buttonLabel, 'عرض 6 دورات أخرى (24 متبقية)');

    const en30 = getCatalogPaginationState(30, 6, false);
    assert.equal(en30.buttonLabel, 'Show 6 More (24 left)');

    // Adapts cleanly when fewer than 6 remain
    const ar8 = getCatalogPaginationState(8, 6, true);
    assert.equal(ar8.buttonLabel, 'عرض دورتين أخريين');
    const en8 = getCatalogPaginationState(8, 6, false);
    assert.equal(en8.buttonLabel, 'Show 2 More');

    // Collapse label when fully expanded
    const enCollapsed = getCatalogPaginationState(12, 12, false);
    assert.equal(enCollapsed.hasMore, false);
    assert.equal(enCollapsed.buttonLabel, 'Collapse (6)');
  });

  it('5. PDF Refresh Viewer spins RefreshCw while loading and InAppPdfReader stabilizes onError via ref', () => {
    const pdfReaderSrc = readFrontend('src/components/lesson/InAppPdfReader.tsx');
    const audioPdfStageSrc = readFrontend('src/components/lesson/LessonAudioPdfStage.tsx');
    const pdfStageSrc = readFrontend('src/components/lesson/LessonPdfStage.tsx');

    assert.ok(pdfReaderSrc.includes('onLoadingChange?: (loading: boolean) => void'), 'InAppPdfReader must expose onLoadingChange callback');
    assert.ok(pdfReaderSrc.includes('onErrorRef.current?.()'), 'InAppPdfReader must read onError via ref');
    assert.ok(pdfReaderSrc.includes('}, [cleanFetchUrl, viewerKey, internalReloadKey]);'), 'InAppPdfReader useEffect must not depend on inline onError reference');
    assert.ok(audioPdfStageSrc.includes('data-testid="pdf-refresh-viewer-btn"') && audioPdfStageSrc.includes("isPdfRefreshing ? 'animate-spin text-primary'"), 'LessonAudioPdfStage Refresh Viewer button must spin RefreshCw while refreshing');
    assert.ok(pdfStageSrc.includes('data-testid="pdf-refresh-inline-viewer-btn"') && pdfStageSrc.includes("isRefreshing ? 'animate-spin text-primary'"), 'LessonPdfStage Refresh Inline Viewer button must spin RefreshCw while refreshing');
  });
});

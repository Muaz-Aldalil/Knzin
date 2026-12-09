/**
 * Feature 044 Invariants & Unit Verification Suite
 *
 * Covers:
 * 1. Video URL parsing including YouTube Shorts (9:16), watch, youtu.be, Vimeo, and direct local MP4.
 * 2. Course Outcomes & Lesson Sections deterministic resolvers (visibility toggles, part overrides,
 *    and strict zero-leakage of hardcoded auto-detailing/Figma/Iraq strings).
 * 3. VPS PDF.js deploy fix (/pdfjs/ outside vendor/, present on disk, guarded in make_deploy_zip.py).
 * 4. Mobile PDF Page-by-Page Slide Mode (zero inner vertical scroll trap, zero helper text banner,
 *    >= 44px touch buttons, RTL-aware swipe & arrows, desktop overscroll-auto).
 * 5. DirectVideoPlayer & DirectVideoControls full HTML5 & Vertical Reel 9:16 contracts (-10s/+10s,
 *    scrub bar, poster via AppImage, nodownload, disablePictureInPicture, logical CSS).
 * 6. Modularity 500-line ceiling on all newly created Feature 044 source files.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseVideoUrl } from '../lib/video';
import { resolveLessonSections, resolveOutcomesSection } from '../lib/lesson-sections';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '../..');
const projectRoot = path.resolve(frontendRoot, '..');

describe('Video URL parser (YouTube Shorts, standard embeds, direct local files)', () => {
  it('parses YouTube Shorts URLs as YouTube embeds', () => {
    const parsed = parseVideoUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ?feature=share');
    assert.equal(parsed.provider, 'youtube');
    assert.equal(parsed.id, 'dQw4w9WgXcQ');
    assert.ok(parsed.embedUrl.includes('youtube-nocookie.com/embed/dQw4w9WgXcQ'));
  });

  it('parses standard YouTube watch, youtu.be, Vimeo, and local MP4 URLs', () => {
    assert.equal(parseVideoUrl('https://www.youtube.com/watch?v=abc123DEF45').provider, 'youtube');
    assert.equal(parseVideoUrl('https://youtu.be/abc123DEF45').provider, 'youtube');
    assert.equal(parseVideoUrl('https://vimeo.com/123456789').provider, 'vimeo');

    const local = parseVideoUrl('/api/v1/media/stream/course-slug/1');
    assert.equal(local.provider, 'direct');
    assert.equal(local.embedUrl, '/api/v1/media/stream/course-slug/1');
  });
});

describe('Course Outcomes & Lesson Sections deterministic resolvers', () => {
  it('hides What You Will Master when disabled by admin or when outcomes array is empty (zero hardcoded fallback)', () => {
    const disabled = resolveOutcomesSection({
      locale: 'ar',
      outcomes: [{ title_ar: 'مهارة', title_en: 'Skill', desc_ar: 'وصف', desc_en: 'Desc' }],
      sectionSettings: { outcomes: { enabled: false } },
    });
    assert.equal(disabled.visible, false);

    const empty = resolveOutcomesSection({
      locale: 'en',
      outcomes: [],
      sectionSettings: { outcomes: { enabled: true } },
    });
    assert.equal(empty.visible, false);
    assert.equal(empty.items.length, 0);

    const custom = resolveOutcomesSection({
      locale: 'en',
      outcomes: [{ title_ar: 'شوي', title_en: 'Grilling', desc_ar: 'تفاصيل', desc_en: 'Details' }],
      sectionSettings: {
        outcomes: {
          enabled: true,
          title_en: 'Skills Included',
          subtitle_en: 'Mastered step by step',
        },
      },
    });
    assert.equal(custom.visible, true);
    assert.equal(custom.title, 'Skills Included');
    assert.equal(custom.subtitle, 'Mastered step by step');
    assert.equal(custom.items.length, 1);
  });

  it('resolves course defaults, part overrides, and collapses cleanly when all 4 lesson tabs are disabled', () => {
    const allDisabled = resolveLessonSections({
      locale: 'en',
      sectionSettings: {
        lesson_summary: { enabled: false },
        examination_list: { enabled: false },
        attached_files: { enabled: false },
        tasks_notes: { enabled: false },
      },
    });
    assert.equal(allDisabled.summary.enabled, false);
    assert.equal(allDisabled.checklist.enabled, false);
    assert.equal(allDisabled.resources.enabled, false);
    assert.equal(allDisabled.notes.enabled, false);

    const overridden = resolveLessonSections({
      locale: 'en',
      sectionSettings: {
        lesson_summary: {
          enabled: true,
          title_en: 'Course Summary',
          key_points_en: ['Course point'],
        },
        examination_list: {
          enabled: false,
          items: [{ title_ar: 'بند', title_en: 'Course item', desc_ar: '', desc_en: '' }],
        },
        attached_files: {
          enabled: true,
          items: [
            {
              id: 'course-doc',
              title_ar: 'ملف الدورة',
              title_en: 'Course Doc',
              type: 'pdf',
              url: null,
            },
          ],
        },
        tasks_notes: { enabled: true },
      },
      partLessonSections: {
        summary_en: 'Part custom overview',
        checklist_enabled: true,
        checklist_items: [
          { title_ar: 'فحص الجزء', title_en: 'Part check', desc_ar: 'وصف', desc_en: 'Check details' },
        ],
        resources_enabled: false,
      },
    });

    assert.equal(overridden.summary.enabled, true);
    assert.equal(overridden.summary.text, 'Part custom overview');
    assert.equal(overridden.checklist.enabled, true);
    assert.equal(overridden.checklist.items[0].title, 'Part check');
    assert.equal(overridden.resources.enabled, false);
    assert.equal(overridden.notes.enabled, true);
  });

  it('never leaks hardcoded auto-detailing, Figma, or Iraq country copy into LessonTabs or new courses', () => {
    const lessonTabsSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/lesson/LessonTabs.tsx'),
      'utf8'
    );
    const outcomesSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/course/LearningOutcomes.tsx'),
      'utf8'
    );

    for (const forbidden of ['auto-detailing', 'Figma', 'في العراق', 'تلميع السيارات', 'الألواح الشمسية']) {
      assert.ok(!lessonTabsSrc.includes(forbidden), `LessonTabs.tsx must not contain hardcoded "${forbidden}"`);
    }
    assert.ok(!outcomesSrc.includes('في العراق'), 'LearningOutcomes.tsx must not hardcode country name "في العراق"');
    assert.ok(
      !outcomesSrc.includes("defaultOutcomesBySlug['auto-detailing']"),
      'LearningOutcomes.tsx must never fallback unknown slugs to auto-detailing'
    );
  });
});

describe('VPS PDF.js deploy fix & Mobile PDF Slide Mode (no scroll trap)', () => {
  it('stores self-hosted PDF.js in frontend/public/pdfjs/ (outside vendor/) and protects it in make_deploy_zip.py', () => {
    assert.ok(
      fs.existsSync(path.resolve(frontendRoot, 'public/pdfjs/pdf.min.js')),
      'frontend/public/pdfjs/pdf.min.js must exist'
    );
    assert.ok(
      fs.existsSync(path.resolve(frontendRoot, 'public/pdfjs/pdf.worker.min.js')),
      'frontend/public/pdfjs/pdf.worker.min.js must exist'
    );
    assert.ok(
      !fs.existsSync(path.resolve(frontendRoot, 'public/vendor/pdfjs/pdf.min.js')),
      'legacy public/vendor/pdfjs must be removed so deploy zip never drops it silently'
    );

    const deployScript = fs.readFileSync(path.resolve(projectRoot, 'scripts/make_deploy_zip.py'), 'utf8');
    assert.ok(deployScript.includes('frontend/public/pdfjs/pdf.min.js'));
    assert.ok(deployScript.includes('frontend/public/pdfjs/pdf.worker.min.js'));
  });

  it('InAppPdfReader loads /pdfjs/, uses mobile single-page slide mode without helper text banner, and allows page scroll handoff', () => {
    const readerSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/lesson/InAppPdfReader.tsx'),
      'utf8'
    );

    assert.ok(readerSrc.includes("'/pdfjs/pdf.min.js'"), 'Must load /pdfjs/pdf.min.js');
    assert.ok(readerSrc.includes("'/pdfjs/pdf.worker.min.js'"), 'Must load /pdfjs/pdf.worker.min.js');
    assert.ok(!readerSrc.includes('/vendor/pdfjs/'), 'Must NOT reference stripped /vendor/pdfjs/ path');
    assert.ok(readerSrc.includes('data-testid="in-app-pdf-mobile-slide-container"'), 'Must render mobile page-by-page slide mode');
    assert.ok(readerSrc.includes('data-testid="pdf-prev-page-btn"'), 'Must render mobile Prev page button');
    assert.ok(readerSrc.includes('data-testid="pdf-next-page-btn"'), 'Must render mobile Next page button');
    assert.ok(readerSrc.includes('min-h-11'), 'Mobile page controls must meet >=44px touch target');
    assert.ok(readerSrc.includes('overscroll-auto'), 'Desktop inline PDF must use overscroll-auto so page scroll is not trapped');
    assert.ok(!readerSrc.includes('Scroll outside'), 'Must NOT display instructional scroll-outside helper text');
    assert.ok(!readerSrc.includes('مرر خارج'), 'Must NOT display Arabic instructional scroll-outside helper text');
  });
});

describe('DirectVideoPlayer (Full HTML5 + Vertical Reel 9:16) & Modularity Ceiling', () => {
  it('DirectVideoPlayer & DirectVideoControls support landscape 16:9, vertical reel 9:16, seek +/-10s, scrub bar, poster, and anti-download protection', () => {
    const playerSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/lesson/DirectVideoPlayer.tsx'),
      'utf8'
    );
    const controlsSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/lesson/DirectVideoControls.tsx'),
      'utf8'
    );

    assert.ok(playerSrc.includes('aspect-[9/16]'), 'Must support 9:16 Vertical Reel aspect ratio');
    assert.ok(playerSrc.includes('aspect-video'), 'Must support 16:9 Horizontal aspect ratio');
    assert.ok(playerSrc.includes('max-w-[390px]'), 'Desktop Reel must center in a compact theater frame');
    assert.ok(playerSrc.includes('controlsList="nodownload"'), 'Must enforce nodownload');
    assert.ok(playerSrc.includes('disablePictureInPicture'), 'Must disable Picture-in-Picture');
    assert.ok(playerSrc.includes('poster={resolvedPoster || undefined}'), 'Must apply video poster cover frame');
    assert.ok(playerSrc.includes('createPortal'), 'Must support smooth portal fullscreen for iOS/mobile Reel mode');
    assert.ok(controlsSrc.includes('data-testid="video-center-transport"'), 'Must organize Play/Pause and +/-10s in centered transport cluster');
    assert.ok(controlsSrc.includes('data-testid="video-skip-back-btn"'), 'Must expose -10s seek control');
    assert.ok(controlsSrc.includes('data-testid="video-skip-forward-btn"'), 'Must expose +10s seek control');
    assert.ok(controlsSrc.includes('data-testid="video-progress-scrubber"'), 'Must expose draggable progress scrubber');
    assert.ok(controlsSrc.includes('data-testid="video-inline-speed-btn"'), 'Must expose inline playback speed control');
    assert.ok(controlsSrc.includes('whitespace-nowrap shrink-0'), 'Video timestamp and buttons must never wrap onto multiple lines');
    assert.ok(controlsSrc.includes('dir="ltr"'), 'Media transport controls must keep universal LTR physical geometry');
    assert.ok(controlsSrc.includes('<AppImage'), 'Must render video poster via AppImage');
    assert.ok(playerSrc.includes('el.videoHeight > el.videoWidth'), 'Must auto-detect intrinsic portrait 9:16 videos from metadata');
  });

  it('mounts Video, Audio, and PDF players directly at full width without card-inside-card nesting across CoursePartList and Lesson views', () => {
    const partListSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/catalog/CoursePartList.tsx'),
      'utf8'
    );
    const lessonVideoSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/lesson/LessonVideoPlayer.tsx'),
      'utf8'
    );
    const lessonAudioPdfSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/lesson/LessonAudioPdfStage.tsx'),
      'utf8'
    );

    assert.ok(partListSrc.includes('-mx-4 sm:mx-0'), 'CoursePartList must expand edge-to-edge on mobile');
    assert.ok(partListSrc.includes('AccordionContent className="px-0 pt-0 pb-0'), 'AccordionContent must not add inner card padding around players');
    assert.ok(
      !partListSrc.includes('p-4 rounded-xl bg-surface-secondary/60 border'),
      'CoursePartList must NOT wrap media players in nested card-inside-card boxes'
    );
    assert.ok(partListSrc.includes('flush'), 'CoursePartList must mount DirectVideoPlayer flush on the stage');
    assert.ok(partListSrc.includes('embedded'), 'CoursePartList must mount DirectAudioPlayer embedded without redundant card border');
    assert.ok(lessonVideoSrc.includes('-mx-4 sm:mx-0') && lessonVideoSrc.includes('edgeToEdge'), 'LessonVideoPlayer must mount edge-to-edge on mobile');
    assert.ok(
      lessonAudioPdfSrc.includes('-mx-4 sm:mx-0') && lessonAudioPdfSrc.includes('embedded'),
      'LessonAudioPdfStage must mount PDF edge-to-edge on mobile and Audio without double card borders'
    );
  });

  it('DirectAudioPlayer provides draggable seeking, +/-10s skip, and anti-download across LessonAudioPdfStage and CoursePartList', () => {
    const audioPlayerSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/lesson/DirectAudioPlayer.tsx'),
      'utf8'
    );
    const audioStageSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/lesson/LessonAudioPdfStage.tsx'),
      'utf8'
    );
    const partListSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/catalog/CoursePartList.tsx'),
      'utf8'
    );

    assert.ok(audioPlayerSrc.includes('data-testid="audio-progress-scrubber"'), 'Must expose draggable audio scrubber');
    assert.ok(audioPlayerSrc.includes('data-testid="audio-skip-back-btn"'), 'Must expose -10s audio rewind');
    assert.ok(audioPlayerSrc.includes('data-testid="audio-skip-forward-btn"'), 'Must expose +10s audio forward');
    assert.ok(audioPlayerSrc.includes('controlsList="nodownload noplaybackrate"'), 'Must enforce nodownload on audio');
    assert.ok(audioPlayerSrc.includes('preload="metadata"'), 'Must avoid eager full audio download');
    assert.ok(audioStageSrc.includes('<DirectAudioPlayer'), 'LessonAudioPdfStage must render DirectAudioPlayer');
    assert.ok(partListSrc.includes('<DirectAudioPlayer'), 'CoursePartList must render DirectAudioPlayer');
  });

  it('Admin Course Cover supports image/* upload with auto-save AND auto-cut/scrub extraction from course video', () => {
    const captureSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/components/admin/courses/CourseCoverVideoCapture.tsx'),
      'utf8'
    );
    const editPageSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/app/[locale]/admin/courses/[id]/page.tsx'),
      'utf8'
    );
    const newPageSrc = fs.readFileSync(
      path.resolve(frontendRoot, 'src/app/[locale]/admin/courses/new/page.tsx'),
      'utf8'
    );

    assert.ok(captureSrc.includes('data-testid="cover-video-auto-cut-btn"'), 'Must offer 1-click Auto-Cut cover frame');
    assert.ok(captureSrc.includes('data-testid="cover-video-capture-current-btn"'), 'Must allow capturing scrubbed frame');
    assert.ok(captureSrc.includes('data-testid="cover-video-frame-scrubber"'), 'Must offer video frame scrubber');
    assert.ok(editPageSrc.includes('accept="image/*"'), 'Edit Course cover upload must accept all valid image/* types');
    assert.ok(editPageSrc.includes('persistCourseCoverUrl'), 'Edit Course must auto-save uploaded/captured cover');
    assert.ok(editPageSrc.includes('<CourseCoverVideoCapture'), 'Edit Course must mount CourseCoverVideoCapture');
    assert.ok(newPageSrc.includes('accept="image/*"'), 'Create Course cover upload must accept all valid image/* types');
    assert.ok(newPageSrc.includes('<CourseCoverVideoCapture'), 'Create Course must mount CourseCoverVideoCapture');
  });

  it('all newly created Feature 044 source files remain at or below the 500-line modularity hard max', () => {
    const newFiles = [
      'src/types/course-sections.ts',
      'src/lib/lesson-sections.ts',
      'src/components/lesson/DirectVideoPlayer.tsx',
      'src/components/lesson/DirectVideoControls.tsx',
      'src/components/lesson/DirectAudioPlayer.tsx',
      'src/components/admin/courses/VideoPosterPicker.tsx',
      'src/components/admin/courses/CourseCoverVideoCapture.tsx',
      'src/components/admin/courses/CourseSectionsEditor.tsx',
      'src/components/admin/courses/CourseSectionsCards.tsx',
      'src/components/admin/courses/PartLessonSectionsOverride.tsx',
    ];

    for (const rel of newFiles) {
      const fullPath = path.resolve(frontendRoot, rel);
      assert.ok(fs.existsSync(fullPath), `${rel} must exist`);
      const lineCount = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/).length;
      assert.ok(lineCount <= 500, `${rel} has ${lineCount} lines (hard max is 500)`);
    }
  });
});

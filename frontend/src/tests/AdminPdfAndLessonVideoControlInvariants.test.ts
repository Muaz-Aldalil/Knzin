/**
 * Admin Multi-Modality (Video, Audio, PDF), Media DRM, Entitlement UI & Checkout Mutex Invariants Test Suite
 *
 * Verifies:
 * 1. AdminMediaController PDF & Audio upload logic (magic bytes check, size limits, UUID storage path).
 * 2. API route definitions for /media/upload-pdf and /media/upload-audio guarded by manage_platform_settings.
 * 3. Store/Update course part request validators enforcing resource_types (in:video,audio,pdf).
 * 4. Frontend media API client uploadAdminPdf & uploadAdminAudio implementation.
 * 5. Admin Course Detail page independent Video, Audio, and PDF toggles with URL preservation.
 * 6. Learner player multi-modality stage composition (Video + Audio + PDF simultaneously when enabled, Unavailable when none) and ZERO mock fallback leaks.
 * 7. Entitlement UI ("Start / Continue Learning") across CatalogClientView, CourseCard, CourseDetailClientView, CoursePartList, CourseProgressBar, LessonPlayerClientView, and LessonSidebar.
 * 8. CheckoutBottomSheet synchronous double-click mutex (isSubmittingRef) and pre-checkout alreadyEntitled guard.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../../..');
const backendRoot = path.resolve(projectRoot, 'backend');
const frontendRoot = path.resolve(projectRoot, 'frontend');

describe('Backend PDF & Audio Upload & Media State Invariants', () => {
  it('AdminMediaController implements uploadPdf and uploadAudio with MIME, magic bytes, and size limits', () => {
    const controllerPath = path.resolve(backendRoot, 'app/Http/Controllers/Admin/AdminMediaController.php');
    assert.ok(fs.existsSync(controllerPath), 'AdminMediaController.php must exist');

    const content = fs.readFileSync(controllerPath, 'utf8');
    assert.ok(content.includes('function uploadPdf'), 'AdminMediaController must define uploadPdf method');
    assert.ok(content.includes('mimes:pdf'), 'uploadPdf must validate pdf mime type');
    assert.ok(content.includes('max:25600'), 'uploadPdf must enforce max 25MB (25600 KB)');
    assert.ok(content.includes("'%PDF-'"), 'uploadPdf must verify %PDF- magic header bytes to block extension spoofing');
    assert.ok(content.includes("Str::uuid()->toString() . '.pdf'"), 'uploadPdf must generate safe server-side UUID filenames');
    assert.ok(content.includes("'course-materials'"), 'uploadPdf must store files in protected course-materials folder');

    assert.ok(content.includes('function uploadAudio'), 'AdminMediaController must define uploadAudio method');
    assert.ok(content.includes('max:51200'), 'uploadAudio must enforce max 50MB (51200 KB)');
    assert.ok(content.includes("'course-audio'"), 'uploadAudio must store files in course-audio folder');
    assert.ok(
      content.includes('UploadedMediaAsset::persistFromFile'),
      'AdminMediaController must persist uploaded PDF, Audio, Image, and Video files into UploadedMediaAsset so they survive container redeploys'
    );
  });

  it('routes/api.php registers /media/upload-pdf and /media/upload-audio under manage_platform_settings capability', () => {
    const routesPath = path.resolve(backendRoot, 'routes/api.php');
    const content = fs.readFileSync(routesPath, 'utf8');

    assert.ok(
      content.includes("Route::post('/media/upload-pdf'"),
      'routes/api.php must declare POST /media/upload-pdf'
    );
    assert.ok(
      content.includes("AdminMediaController::class, 'uploadPdf'"),
      'Route must bind to AdminMediaController::uploadPdf'
    );
    assert.ok(
      content.includes("Route::post('/media/upload-audio'"),
      'routes/api.php must declare POST /media/upload-audio'
    );
    assert.ok(
      content.includes("AdminMediaController::class, 'uploadAudio'"),
      'Route must bind to AdminMediaController::uploadAudio'
    );
  });

  it('StoreCoursePartRequest and UpdateCoursePartRequest validate resource_types array for video, audio, and pdf', () => {
    const storeReq = path.resolve(backendRoot, 'app/Http/Requests/Admin/StoreCoursePartRequest.php');
    const updateReq = path.resolve(backendRoot, 'app/Http/Requests/Admin/UpdateCoursePartRequest.php');

    const storeContent = fs.readFileSync(storeReq, 'utf8');
    const updateContent = fs.readFileSync(updateReq, 'utf8');

    assert.ok(storeContent.includes("'resource_types' => ['nullable', 'array']"), 'StoreCoursePartRequest must accept resource_types array');
    assert.ok(storeContent.includes("'resource_types.*' => ['string', 'in:video,pdf,audio']"), 'StoreCoursePartRequest must validate in:video,pdf,audio');

    assert.ok(updateContent.includes("'resource_types' => ['nullable', 'array']"), 'UpdateCoursePartRequest must accept resource_types array');
    assert.ok(updateContent.includes("'resource_types.*' => ['string', 'in:video,pdf,audio']"), 'UpdateCoursePartRequest must validate in:video,pdf,audio');
  });

  it('CoursePartResource serializes resource_types, derived modality flags, and strips raw media URLs for non-admin requests', () => {
    const resourcePath = path.resolve(backendRoot, 'app/Http/Resources/CoursePartResource.php');
    const content = fs.readFileSync(resourcePath, 'utf8');

    assert.ok(content.includes("$types = is_array($this->resource_types) ? $this->resource_types : ['video', 'pdf'];"), 'Must normalize resource_types array');
    assert.ok(content.includes("$hasVideo = in_array('video', $types, true);"), 'Must derive hasVideo strictly from resource_types');
    assert.ok(content.includes("$hasAudio = in_array('audio', $types, true);"), 'Must derive hasAudio strictly from resource_types');
    assert.ok(content.includes("$hasPdf = in_array('pdf', $types, true);"), 'Must derive hasPdf strictly from resource_types');
    assert.ok(content.includes('buildSignedMediaUrl('), 'CoursePartResource must sign local /storage/ media URLs via MediaProtectionService for non-admin requests');
    assert.ok(content.includes("'video_url' => $resolvedVideoUrl"), 'Must resolve video_url via signed learner boundary');
    assert.ok(content.includes("'audio_url' => $resolvedAudioUrl"), 'Must resolve audio_url via signed learner boundary');
    assert.ok(content.includes("'pdf_url' => $resolvedPdfUrl"), 'Must resolve pdf_url via signed learner boundary');
    assert.ok(content.includes("'video_preview_url' => $adminVideoPreviewUrl"), 'Must expose signed video_preview_url for admin frame pickers');
  });

  it('MediaProtectionService respects disabled modalities and suppresses stream/audio/pdf URL generation when disabled', () => {
    const servicePath = path.resolve(backendRoot, 'app/Services/MediaProtectionService.php');
    const content = fs.readFileSync(servicePath, 'utf8');

    assert.ok(content.includes("$hasVideo = in_array('video', $types, true);"), 'Must check hasVideo in MediaProtectionService');
    assert.ok(content.includes("$hasAudio = in_array('audio', $types, true);"), 'Must check hasAudio in MediaProtectionService');
    assert.ok(content.includes("$hasPdf = in_array('pdf', $types, true);"), 'Must check hasPdf in MediaProtectionService');
    assert.ok(content.includes("'format' => $hasVideo ? 'hls' : 'none'"), 'Must set format to none when video is disabled');
    assert.ok(content.includes('ERR_RESOURCE_DISABLED'), 'Must block download token generation when pdf modality is disabled');
  });
});

describe('Frontend Media API & Admin Editor Invariants', () => {
  it('frontend/src/lib/api/media.ts implements uploadAdminPdf and uploadAdminAudio with FormData and typing', () => {
    const mediaApi = path.resolve(frontendRoot, 'src/lib/api/media.ts');
    assert.ok(fs.existsSync(mediaApi), 'media.ts must exist');

    const content = fs.readFileSync(mediaApi, 'utf8');
    assert.ok(content.includes('export interface UploadPdfResponse'), 'Must export UploadPdfResponse interface');
    assert.ok(content.includes('export async function uploadAdminPdf'), 'Must export uploadAdminPdf function');
    assert.ok(content.includes("formData.append('pdf', file)"), 'Must append file as pdf in FormData');
    assert.ok(content.includes('/admin/media/upload-pdf'), 'Must post to /admin/media/upload-pdf');

    assert.ok(content.includes('export interface UploadAudioResponse'), 'Must export UploadAudioResponse interface');
    assert.ok(content.includes('export async function uploadAdminAudio'), 'Must export uploadAdminAudio function');
    assert.ok(content.includes("formData.append('audio', file)"), 'Must append file as audio in FormData');
    assert.ok(content.includes('/admin/media/upload-audio'), 'Must post to /admin/media/upload-audio');
  });

  it('Admin Course Detail page features independent Video, Audio, and PDF toggles and uploads with URL preservation', () => {
    const pagePath = path.resolve(frontendRoot, 'src/app/[locale]/admin/courses/[id]/page.tsx');
    const content = fs.readFileSync(pagePath, 'utf8');

    assert.ok(content.includes('partVideoEnabled'), 'Must maintain partVideoEnabled state in modal');
    assert.ok(content.includes('partAudioEnabled'), 'Must maintain partAudioEnabled state in modal');
    assert.ok(content.includes('partPdfEnabled'), 'Must maintain partPdfEnabled state in modal');
    assert.ok(content.includes('uploadAdminPdf'), 'Must call uploadAdminPdf in page.tsx');
    assert.ok(content.includes('uploadAdminAudio'), 'Must call uploadAdminAudio in page.tsx');
    assert.ok(content.includes('handlePdfFileSelect'), 'Must implement handlePdfFileSelect');
    assert.ok(content.includes('handleAudioFileSelect'), 'Must implement handleAudioFileSelect');
    assert.ok(content.includes('handleRemovePdf'), 'Must implement handleRemovePdf to detach PDF');
    assert.ok(content.includes('handleRemoveAudio'), 'Must implement handleRemoveAudio to detach Audio');
    assert.ok(content.includes('resource_types: resourceTypes'), 'Must send resource_types in save payload');
    assert.ok(content.includes('URL is preserved even when video is disabled'), 'Must inform admin that URL is preserved on toggle');
  });
});

describe('Learner Playback, Multi-Modality Stage, Entitlement UI & Checkout Mutex Invariants', () => {
  it('LessonPlayerClientView strictly eliminates mock video/audio/pdf fallback leaks and renders all enabled modalities', () => {
    const playerViewPath = path.resolve(frontendRoot, 'src/components/lesson/LessonPlayerClientView.tsx');
    const content = fs.readFileSync(playerViewPath, 'utf8');

    assert.ok(
      !content.includes('streamUrl || extendedContent?.videoUrl'),
      'CRITICAL: Must NOT leak extendedContent?.videoUrl mock fallback into video player'
    );
    assert.ok(content.includes('LessonVideoPlayer'), 'Must import and use LessonVideoPlayer');
    assert.ok(content.includes('LessonAudioPdfStage'), 'Must import and use LessonAudioPdfStage');
    assert.ok(content.includes('LessonUnavailableStage'), 'Must import and use LessonUnavailableStage');
    assert.ok(content.includes('{hasVideo && ('), 'Must render LessonVideoPlayer when hasVideo is enabled');
    assert.ok(content.includes('{(hasAudio || hasPdf) && ('), 'Must render LessonAudioPdfStage alongside video when audio or PDF is enabled');
    assert.ok(content.includes('{!hasVideo && !hasAudio && !hasPdf && ('), 'Must render LessonUnavailableStage when no modality is enabled');
  });

  it('LessonAudioPdfStage and LessonVideoPlayer implement 1x/1.25x/1.5x/2x speed controls and zero fake sample paths', () => {
    const audioPdfPath = path.resolve(frontendRoot, 'src/components/lesson/LessonAudioPdfStage.tsx');
    const videoPlayerPath = path.resolve(frontendRoot, 'src/components/lesson/LessonVideoPlayer.tsx');
    const directVideoPath = path.resolve(frontendRoot, 'src/components/lesson/DirectVideoPlayer.tsx');

    const audioPdfSrc = fs.readFileSync(audioPdfPath, 'utf8');
    const videoSrc = fs.readFileSync(videoPlayerPath, 'utf8');
    const combinedVideoSrc = videoSrc + '\n' + fs.readFileSync(directVideoPath, 'utf8');

    assert.ok(!audioPdfSrc.includes('sample-summary.mp3'), 'Must NOT contain fake sample-summary.mp3 path');
    assert.ok(!audioPdfSrc.includes('sample-guide.pdf'), 'Must NOT contain fake sample-guide.pdf path');
    assert.ok(audioPdfSrc.includes('URL.createObjectURL'), 'Must fetch protected PDF into in-memory Blob URL');

    assert.ok(videoSrc.includes('data-testid="video-speed-controls"'), 'Must render video playback speed controls');
    assert.ok(combinedVideoSrc.includes('controlsList="nodownload"'), 'Must set controlsList="nodownload" on video');
    assert.ok(combinedVideoSrc.includes('disablePictureInPicture'), 'Must set disablePictureInPicture on video');
    assert.ok(combinedVideoSrc.includes('hasActivated'), 'Must separate activation state from playing state so pausing/scrubbing on mobile never unmounts the <video> element');
    assert.ok(videoSrc.includes("/courses/${courseSlug || ''}/learn?part=${nextPart.part_number}"), 'Must link Next Lesson to canonical learn route');
  });

  it('CheckoutBottomSheet enforces synchronous useRef double-click mutex and alreadyEntitled guard', () => {
    const checkoutPath = path.resolve(frontendRoot, 'src/components/checkout/CheckoutBottomSheet.tsx');
    const content = fs.readFileSync(checkoutPath, 'utf8');

    assert.ok(content.includes('isSubmittingRef = useRef<boolean>(false)'), 'Must declare synchronous isSubmittingRef mutex');
    assert.ok(content.includes('if (isSubmittingRef.current || isLoading || isInitiatingPayment)'), 'Must guard executeCheckout with isSubmittingRef.current');
    assert.ok(content.includes('alreadyEntitled'), 'Must check alreadyEntitled from learner dashboard');
  });

  it('CatalogClientView, CourseCard, CourseDetailClientView, CoursePartList, and LessonSidebar reflect bundle and modular part ownership', () => {
    const cardSrc = fs.readFileSync(path.resolve(frontendRoot, 'src/components/catalog/CourseCard.tsx'), 'utf8');
    const partListSrc = fs.readFileSync(path.resolve(frontendRoot, 'src/components/catalog/CoursePartList.tsx'), 'utf8');
    const sidebarSrc = fs.readFileSync(path.resolve(frontendRoot, 'src/components/lesson/LessonSidebar.tsx'), 'utf8');

    assert.ok(cardSrc.includes('data-testid="course-card-continue-cta"'), 'CourseCard must render Start/Continue Learning CTA for bundle owners');
    assert.ok(cardSrc.includes('data-testid="course-card-continue-part-cta"'), 'CourseCard must render Continue Part CTA for modular part owners');
    assert.ok(partListSrc.includes('ownedPartIds'), 'CoursePartList must unlock owned modular parts by ID');
    assert.ok(partListSrc.includes('ownedPartNumbers'), 'CoursePartList must unlock owned modular parts by part_number');
    assert.ok(sidebarSrc.includes('!isBundleEnrolled && ('), 'LessonSidebar must hide bundle upsell card when learner already owns bundle');
  });

  it('LessonPdfStage component protects paid documents with paywall lock overlay', () => {
    const pdfStagePath = path.resolve(frontendRoot, 'src/components/lesson/LessonPdfStage.tsx');
    assert.ok(fs.existsSync(pdfStagePath), 'LessonPdfStage.tsx must exist');

    const content = fs.readFileSync(pdfStagePath, 'utf8');
    assert.ok(content.includes('!isUnlocked && ('), 'Must enforce paywall overlay when !isUnlocked');
    assert.ok(content.includes('onBuyPart'), 'Must offer single part purchase option on locked PDF');
    assert.ok(content.includes('onBuyBundle'), 'Must offer course bundle purchase option on locked PDF');
    assert.ok(content.includes('<InAppPdfReader'), 'Must render embedded InAppPdfReader when unlocked');

    const pdfReaderPath = path.resolve(frontendRoot, 'src/components/lesson/InAppPdfReader.tsx');
    assert.ok(fs.existsSync(pdfReaderPath), 'InAppPdfReader.tsx must exist');
    const pdfReaderSrc = fs.readFileSync(pdfReaderPath, 'utf8');
    assert.ok(
      pdfReaderSrc.includes('overscroll-auto') && pdfReaderSrc.includes('in-app-pdf-mobile-slide-container'),
      'InAppPdfReader must prevent mobile scroll traps via Page-by-Page Slide Mode and desktop overscroll-auto'
    );
    assert.ok(pdfReaderSrc.includes('disableFontFace: true'), 'InAppPdfReader must render embedded font outlines as vector paths via disableFontFace: true so Arabic ligatures never split on mobile/tablet');
    assert.ok(pdfReaderSrc.includes('overflow-x-hidden touch-pan-y'), 'InAppPdfReader must lock horizontal scrolling at <=100% zoom so scrolling is strictly vertical');
    assert.ok(pdfReaderSrc.includes('Math.min(920, availableWidth)'), 'InAppPdfReader must cap desktop 100% fit-width at 920px while keeping 100% fit-width on mobile/tablet');
    assert.ok(pdfReaderSrc.includes('<canvas'), 'InAppPdfReader must render scrollable canvas pages across all viewports');
    assert.ok(pdfReaderSrc.includes("'/pdfjs/pdf.min.js'"), 'InAppPdfReader must load self-hosted PDF.js from /pdfjs/ so CSP never blocks external CDN scripts and deploy archives never exclude vendor/');
    assert.ok(pdfReaderSrc.includes('data-testid="pdf-full-preview-btn"'), 'InAppPdfReader must render a Full Preview control button above the PDF viewport');
    assert.ok(pdfReaderSrc.includes('data-testid="pdf-full-preview-modal"'), 'InAppPdfReader must render a full-screen 100dvh in-app preview overlay modal');
    assert.ok(pdfReaderSrc.includes('data-testid="pdf-full-preview-close-btn"'), 'InAppPdfReader full preview modal must render a Close button');
    assert.ok(pdfReaderSrc.includes('Full Preview') && pdfReaderSrc.includes('معاينة كاملة'), 'InAppPdfReader must provide bilingual EN/AR Full Preview labels');
    assert.ok(
      fs.existsSync(path.resolve(frontendRoot, 'public/pdfjs/pdf.min.js')) &&
        fs.existsSync(path.resolve(frontendRoot, 'public/pdfjs/pdf.worker.min.js')),
      'Self-hosted pdf.min.js and pdf.worker.min.js must exist in frontend/public/pdfjs/'
    );
  });

  it('LessonUnavailableStage renders deliberate localized empty state with navigation', () => {
    const emptyStagePath = path.resolve(frontendRoot, 'src/components/lesson/LessonUnavailableStage.tsx');
    assert.ok(fs.existsSync(emptyStagePath), 'LessonUnavailableStage.tsx must exist');

    const content = fs.readFileSync(emptyStagePath, 'utf8');
    assert.ok(content.includes('partTitle'), 'Must display part title');
    assert.ok(content.includes('previousPart'), 'Must provide link to previous part if available');
    assert.ok(content.includes('nextPart'), 'Must provide link to next part if available');
  });
});

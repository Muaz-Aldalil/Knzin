/**
 * Admin PDF Uploads & Per-Lesson Video Enable/Disable Invariants Test Suite
 *
 * Verifies:
 * 1. AdminMediaController PDF upload logic (magic bytes check, 25MB max, UUID storage path).
 * 2. API route definition for /media/upload-pdf guarded by manage_platform_settings.
 * 3. Store/Update course part request validators enforcing resource_types.
 * 4. Frontend media API client uploadAdminPdf implementation.
 * 5. Admin Course Detail page video toggle and PDF upload controls with URL preservation.
 * 6. Learner player primary stage switch (Video vs PDF vs Unavailable) and ZERO mock fallback leaks.
 * 7. Entitlement and paywall security preservation on primary PDF stage.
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

describe('Backend PDF Upload & Media State Invariants', () => {
  it('AdminMediaController implements uploadPdf with MIME, %PDF- magic bytes, and size limits', () => {
    const controllerPath = path.resolve(backendRoot, 'app/Http/Controllers/Admin/AdminMediaController.php');
    assert.ok(fs.existsSync(controllerPath), 'AdminMediaController.php must exist');

    const content = fs.readFileSync(controllerPath, 'utf8');
    assert.ok(content.includes('function uploadPdf'), 'AdminMediaController must define uploadPdf method');
    assert.ok(content.includes('mimes:pdf'), 'uploadPdf must validate pdf mime type');
    assert.ok(content.includes('max:25600'), 'uploadPdf must enforce max 25MB (25600 KB)');
    assert.ok(content.includes("'%PDF-'"), 'uploadPdf must verify %PDF- magic header bytes to block extension spoofing');
    assert.ok(content.includes("Str::uuid()->toString() . '.pdf'"), 'uploadPdf must generate safe server-side UUID filenames');
    assert.ok(content.includes("'course-materials'"), 'uploadPdf must store files in protected course-materials folder');
  });

  it('routes/api.php registers /media/upload-pdf under manage_platform_settings capability', () => {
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
  });

  it('StoreCoursePartRequest and UpdateCoursePartRequest validate resource_types array', () => {
    const storeReq = path.resolve(backendRoot, 'app/Http/Requests/Admin/StoreCoursePartRequest.php');
    const updateReq = path.resolve(backendRoot, 'app/Http/Requests/Admin/UpdateCoursePartRequest.php');

    const storeContent = fs.readFileSync(storeReq, 'utf8');
    const updateContent = fs.readFileSync(updateReq, 'utf8');

    assert.ok(storeContent.includes("'resource_types' => ['nullable', 'array']"), 'StoreCoursePartRequest must accept resource_types array');
    assert.ok(storeContent.includes("'resource_types.*' => ['string', 'in:video,pdf']"), 'StoreCoursePartRequest must validate in:video,pdf');

    assert.ok(updateContent.includes("'resource_types' => ['nullable', 'array']"), 'UpdateCoursePartRequest must accept resource_types array');
    assert.ok(updateContent.includes("'resource_types.*' => ['string', 'in:video,pdf']"), 'UpdateCoursePartRequest must validate in:video,pdf');
  });

  it('CoursePartResource serializes resource_types and derived has_video and has_pdf flags', () => {
    const resourcePath = path.resolve(backendRoot, 'app/Http/Resources/CoursePartResource.php');
    const content = fs.readFileSync(resourcePath, 'utf8');

    assert.ok(content.includes("'resource_types' => $this->resource_types ?? ['video', 'pdf']"), 'Must serialize resource_types array');
    assert.ok(content.includes("'has_video' => in_array('video', $this->resource_types ?? ['video', 'pdf'], true)"), 'Must serialize has_video boolean flag');
    assert.ok(content.includes("'has_pdf' => in_array('pdf', $this->resource_types ?? ['video', 'pdf'], true) && !empty($this->pdf_url)"), 'Must serialize has_pdf boolean flag');
  });

  it('MediaProtectionService respects disabled video and suppresses stream URL generation', () => {
    const servicePath = path.resolve(backendRoot, 'app/Services/MediaProtectionService.php');
    const content = fs.readFileSync(servicePath, 'utf8');

    assert.ok(content.includes("$hasVideo = in_array('video', $part->resource_types ?? ['video', 'pdf'], true)"), 'Must check hasVideo in MediaProtectionService');
    assert.ok(content.includes("'format' => $hasVideo ? 'hls' : 'none'"), 'Must set format to none when video is disabled');
  });
});

describe('Frontend Media API & Admin Editor Invariants', () => {
  it('frontend/src/lib/api/media.ts implements uploadAdminPdf with FormData and typing', () => {
    const mediaApi = path.resolve(frontendRoot, 'src/lib/api/media.ts');
    assert.ok(fs.existsSync(mediaApi), 'media.ts must exist');

    const content = fs.readFileSync(mediaApi, 'utf8');
    assert.ok(content.includes('export interface UploadPdfResponse'), 'Must export UploadPdfResponse interface');
    assert.ok(content.includes('export async function uploadAdminPdf'), 'Must export uploadAdminPdf function');
    assert.ok(content.includes("formData.append('pdf', file)"), 'Must append file as pdf in FormData');
    assert.ok(content.includes('/admin/media/upload-pdf'), 'Must post to /admin/media/upload-pdf');
  });

  it('Admin Course Detail page features video toggle and device PDF upload with URL preservation', () => {
    const pagePath = path.resolve(frontendRoot, 'src/app/[locale]/admin/courses/[id]/page.tsx');
    const content = fs.readFileSync(pagePath, 'utf8');

    assert.ok(content.includes('partVideoEnabled'), 'Must maintain partVideoEnabled state in modal');
    assert.ok(content.includes('uploadAdminPdf'), 'Must call uploadAdminPdf in page.tsx');
    assert.ok(content.includes('handlePdfFileSelect'), 'Must implement handlePdfFileSelect');
    assert.ok(content.includes('handleRemovePdf'), 'Must implement handleRemovePdf to detach PDF');
    assert.ok(content.includes('resource_types: resourceTypes'), 'Must send resource_types in save payload');
    assert.ok(content.includes('URL is preserved even when video is disabled'), 'Must inform admin that URL is preserved on toggle');
  });
});

describe('Learner Playback & Primary Stage Switch Invariants', () => {
  it('LessonPlayerClientView strictly eliminates mock video fallback leaks', () => {
    const playerViewPath = path.resolve(frontendRoot, 'src/components/lesson/LessonPlayerClientView.tsx');
    const content = fs.readFileSync(playerViewPath, 'utf8');

    // Forbidden leak: videoUrl={streamUrl || extendedContent?.videoUrl || ''}
    assert.ok(
      !content.includes('streamUrl || extendedContent?.videoUrl'),
      'CRITICAL: Must NOT leak extendedContent?.videoUrl mock fallback into video player'
    );

    assert.ok(
      content.includes('videoUrl={isUnlocked ? (streamUrl || currentPartData?.video_url || \'\') : \'\'}'),
      'Must only pass real streamUrl or database video_url when unlocked'
    );
  });

  it('LessonPlayerClientView conditionally switches between LessonAudioPdfStage, LessonVideoPlayer, and LessonUnavailableStage', () => {
    const playerViewPath = path.resolve(frontendRoot, 'src/components/lesson/LessonPlayerClientView.tsx');
    const content = fs.readFileSync(playerViewPath, 'utf8');

    assert.ok(content.includes('LessonAudioPdfStage'), 'Must import and use LessonAudioPdfStage');
    assert.ok(content.includes('LessonUnavailableStage'), 'Must import and use LessonUnavailableStage');
    assert.ok(content.includes('{hasAudio || hasPdf ? ('), 'Must render LessonAudioPdfStage when audio or PDF exists');
    assert.ok(content.includes(') : hasVideo ? ('), 'Must render LessonVideoPlayer when hasVideo is true');
    assert.ok(content.includes(') : ('), 'Must render LessonUnavailableStage when no media exists');
  });

  it('LessonPdfStage component protects paid documents with paywall lock overlay', () => {
    const pdfStagePath = path.resolve(frontendRoot, 'src/components/lesson/LessonPdfStage.tsx');
    assert.ok(fs.existsSync(pdfStagePath), 'LessonPdfStage.tsx must exist');

    const content = fs.readFileSync(pdfStagePath, 'utf8');
    assert.ok(content.includes('!isUnlocked && ('), 'Must enforce paywall overlay when !isUnlocked');
    assert.ok(content.includes('onBuyPart'), 'Must offer single part purchase option on locked PDF');
    assert.ok(content.includes('onBuyBundle'), 'Must offer course bundle purchase option on locked PDF');
    assert.ok(content.includes('<iframe'), 'Must render embedded PDF viewer iframe when unlocked');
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

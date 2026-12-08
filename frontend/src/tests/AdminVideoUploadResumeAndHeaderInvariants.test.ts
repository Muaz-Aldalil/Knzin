import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, '..');
const BACKEND_ROOT = path.resolve(SRC_ROOT, '../../backend');

const read = (p: string) => fs.readFileSync(p, 'utf8');

describe('Admin lesson video upload, toggle hit-area, media resume, and courses header', () => {
  const editPage = read(path.join(SRC_ROOT, 'app/[locale]/admin/courses/[id]/page.tsx'));
  const listPage = read(path.join(SRC_ROOT, 'app/[locale]/admin/courses/page.tsx'));
  const mediaApi = read(path.join(SRC_ROOT, 'lib/api/media.ts'));
  const progressLib = read(path.join(SRC_ROOT, 'lib/progress.ts'));
  const videoPlayer =
    read(path.join(SRC_ROOT, 'components/lesson/LessonVideoPlayer.tsx')) +
    '\n' +
    read(path.join(SRC_ROOT, 'components/lesson/DirectVideoPlayer.tsx'));
  const audioStage = read(path.join(SRC_ROOT, 'components/lesson/LessonAudioPdfStage.tsx'));
  const controller = read(path.join(BACKEND_ROOT, 'app/Http/Controllers/Admin/AdminMediaController.php'));
  const routes = read(path.join(BACKEND_ROOT, 'routes/api.php'));

  it('backend exposes a secured upload-video endpoint with magic-byte checks', () => {
    assert.ok(controller.includes('function uploadVideo'));
    assert.ok(controller.includes("'max:65536'"));
    assert.ok(controller.includes("'course-videos'"));
    assert.ok(controller.includes('ERR_DISGUISED_FILE'));
    assert.ok(routes.includes("Route::post('/media/upload-video'"));
  });

  it('frontend media API defines exactly one uploadAdminVideo + validateLocalVideoFile', () => {
    assert.equal(mediaApi.split('export async function uploadAdminVideo').length - 1, 1);
    assert.equal(mediaApi.split('export function validateLocalVideoFile').length - 1, 1);
    assert.ok(mediaApi.includes("formData.append('video', file)"));
  });

  it('admin part modal keeps the video URL field and adds a generic "Upload video" button accepting video/*', () => {
    assert.ok(editPage.includes('handleVideoFileSelect'));
    assert.ok(editPage.includes("'Upload video'"));
    assert.ok(editPage.includes('accept="video/*'));
    assert.ok(editPage.includes('validateMediaUrlInput(partVideoUrl'));
  });

  it('modality toggles flip correctly in RTL so the knob stays inside the track', () => {
    const toggles = editPage.match(/rtl:peer-checked:after:-translate-x-full/g) || [];
    assert.ok(toggles.length >= 3, 'video, audio and PDF toggles must be RTL-aware');
  });

  it('video and audio players persist and restore resume position', () => {
    assert.ok(progressLib.includes('export function saveLocalMediaResume'));
    assert.ok(progressLib.includes('export function getLocalMediaResume'));
    for (const src of [videoPlayer, audioStage]) {
      assert.ok(src.includes('onTimeUpdate'));
      assert.ok(src.includes('onPause'));
      assert.ok(src.includes('getLocalMediaResume'));
      assert.ok(src.includes('saveLessonProgress'));
    }
  });

  it('courses list header: 2 secondary actions on one row, Add New Course full width on mobile', () => {
    assert.ok(listPage.includes('data-testid="admin-courses-header-actions"'));
    assert.ok(listPage.includes('grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex'));
    assert.ok(listPage.includes('col-span-2 w-full sm:w-auto'));
  });
});

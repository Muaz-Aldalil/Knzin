# Tasks: Admin PDF Uploads and Per-Lesson Video Enable/Disable

## Phase 1: Backend Media Upload & Validation
- [x] **T1.1**: Add `uploadPdf` endpoint in `AdminMediaController.php` with MIME, magic bytes (`%PDF-`), and 25MB validation.
- [x] **T1.2**: Register `POST /api/v1/admin/media/upload-pdf` route in `routes/api.php` under `admin.capability:manage_platform_settings`.
- [x] **T1.3**: Update `StoreCoursePartRequest.php` and `UpdateCoursePartRequest.php` to accept and validate `resource_types` (`array`, `in:video,pdf`).
- [x] **T1.4**: Update `CoursePartResource.php` to include `has_video` and `has_pdf` helper flags.
- [x] **T1.5**: Add Feature test in `AdminMediaUploadTest.php` testing valid PDF upload, non-PDF rejection, and oversize rejection.
- [x] **T1.6**: Add Feature test in `AdminCourseManagementTest.php` verifying `resource_types` persistence when video is disabled/enabled and `video_url` preservation.

## Phase 2: Frontend Media Upload & Admin Editor Controls
- [x] **T2.1**: Implement `uploadAdminPdf` in `frontend/src/lib/api/media.ts`.
- [x] **T2.2**: Update `CoursePartData` interface in `CoursePartList.tsx` with media fields.
- [x] **T2.3**: In `frontend/src/app/[locale]/admin/courses/[id]/page.tsx` (`PartModal`):
  - Add video enable/disable switch and visual state banner.
  - Wire toggle so disabling video removes `'video'` from `resource_types` but keeps `video_url` intact.
  - Add device PDF upload input with loading spinner, file type warning, and clear/replace actions.
  - Send `resource_types` in `createPart` and `updatePart` payloads.

## Phase 3: Learner Player Primary Stage Switch & Fallback Elimination
- [x] **T3.1**: Create `frontend/src/components/lesson/LessonPdfStage.tsx` with document viewer, toolbar, download button, and paywall lock overlay.
- [x] **T3.2**: Create `frontend/src/components/lesson/LessonUnavailableStage.tsx` with deliberate localized empty state.
- [x] **T3.3**: Refactor `LessonPlayerClientView.tsx`:
  - Calculate `hasVideo` and `hasPdf` from `currentPartData`.
  - Remove `extendedContent?.videoUrl` fallback expression.
  - Render `LessonVideoPlayer`, `LessonPdfStage`, or `LessonUnavailableStage` conditionally based on the 5-State UI Matrix.

## Phase 4: Automated Verification & Documentation
- [x] **T4.1**: Create frontend test suite `frontend/src/tests/AdminPdfAndLessonVideoControlInvariants.test.ts`.
- [x] **T4.2**: Run `php artisan test` to verify 100% backend test pass.
- [x] **T4.3**: Run `npm test` and `npx tsc --noEmit` to verify 0 frontend lint/type errors.
- [x] **T4.4**: Update `PROGRESS.md` with Feature 014 details.

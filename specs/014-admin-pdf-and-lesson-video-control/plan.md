# Implementation Plan: Admin PDF Uploads and Per-Lesson Video Enable/Disable

## 1. Technical Architecture Overview

```mermaid
flowchart TD
    subgraph Admin Management
        AdminUI[Admin PartModal UI] -->|1. Upload PDF| AdminMediaCtrl[POST /admin/media/upload-pdf]
        AdminMediaCtrl -->|Validate & Save| StorageDisk[Disk: public / course-materials]
        AdminUI -->|2. Toggle Video & Attach PDF| AdminCourseCtrl[PATCH /admin/courses/:id/parts/:partId]
        AdminCourseCtrl -->|Update resource_types & urls| DB[(course_parts table)]
    end

    subgraph Learner Consumption
        LearnerUI[LessonPlayerClientView] -->|3. Fetch Course & Auth| BackendAPI[GET /catalog/courses/:slug & PlaybackAuth]
        BackendAPI -->|Return resource_types & urls| LearnerUI
        LearnerUI -->|video enabled| VideoPlayer[LessonVideoPlayer Stage]
        LearnerUI -->|video disabled + PDF| PdfStage[LessonPdfStage Primary Viewer]
        LearnerUI -->|video disabled + no PDF| EmptyStage[LessonUnavailableStage]
    end
```

---

## 2. Affected Files & Layer Breakdown

### Backend Layer
1. **`backend/app/Http/Controllers/Admin/AdminMediaController.php`**:
   - Add `uploadPdf(Request $request): JsonResponse`
   - Validate `pdf` (required, file, mimes:pdf, max:25600 [25MB]).
   - Verify file contents start with `%PDF-`.
   - Store in `Storage::disk('public')->putFileAs('course-materials', $file, $filename)`.
   - Return URL, relative_url, filename, original_name, and size_bytes.
2. **`backend/routes/api.php`**:
   - Register `POST /api/v1/admin/media/upload-pdf` under `manage_platform_settings` middleware group.
3. **`backend/app/Http/Requests/Admin/StoreCoursePartRequest.php`** & **`UpdateCoursePartRequest.php`**:
   - Add validation rules for `'resource_types' => ['nullable', 'array']`, `'resource_types.*' => ['string', 'in:video,pdf']`.
4. **`backend/app/Http/Resources/CoursePartResource.php`**:
   - Ensure clean serialization of `resource_types`, `has_video`, `has_pdf`.

### Frontend Layer
1. **`frontend/src/lib/api/media.ts`**:
   - Add `uploadAdminPdf(file: File): Promise<UploadPdfResponse>`.
2. **`frontend/src/components/catalog/CoursePartList.tsx`**:
   - Extend `CoursePartData` interface with `video_url?: string | null`, `pdf_url?: string | null`, `pdf_title_ar?: string | null`, `pdf_title_en?: string | null`.
3. **`frontend/src/app/[locale]/admin/courses/[id]/page.tsx`**:
   - In `PartModal`:
     - Add `partVideoEnabled` boolean state derived from `resource_types`.
     - Add Video Toggle switch: preserves `partVideoUrl` even when disabled.
     - Add PDF file upload input with loading spinner, file type check, and clear/replace options.
     - Synchronize `resource_types: [partVideoEnabled ? 'video' : null, partPdfUrl ? 'pdf' : null].filter(Boolean)`.
4. **`frontend/src/components/lesson/LessonPdfStage.tsx`** (New Component):
   - Primary stage PDF viewer with header, download button, fullscreen/external view link, and paywall lock card if `!isUnlocked`.
5. **`frontend/src/components/lesson/LessonUnavailableStage.tsx`** (New Component):
   - Deliberate empty state for lessons with disabled video and no attached PDF.
6. **`frontend/src/components/lesson/LessonPlayerClientView.tsx`**:
   - Evaluate `hasVideo` and `hasPdf` from `currentPartData`.
   - Purge `extendedContent?.videoUrl` fallback leak.
   - Switch primary stage dynamically:
     - `hasVideo` -> `LessonVideoPlayer`
     - `!hasVideo && hasPdf` -> `LessonPdfStage`
     - `!hasVideo && !hasPdf` -> `LessonUnavailableStage`

---

## 3. Backward Compatibility & Migration Strategy
- No database migrations are required because `course_parts` already has `resource_types` JSON column, `video_url`, `pdf_url`, `pdf_title_ar`, and `pdf_title_en`.
- Legacy rows where `resource_types` is null default to `['video', 'pdf']`, preserving full backward compatibility.

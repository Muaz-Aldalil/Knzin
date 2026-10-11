# Feature Specification: Admin PDF Uploads and Per-Lesson Video Enable/Disable

## 1. Executive Summary & Problem Statement
In **Admin → Courses & Vocational Curricula**, administrators currently configure course parts (lessons) with video URLs and PDF URLs by manually typing URL strings. However:
1. Administrators cannot upload local PDF files directly from their devices to backend storage, requiring manual hosting or workarounds.
2. Lessons do not have an independent per-lesson video toggle. When a lesson does not have or need a video (e.g. reading/guide only, or video is temporarily disabled for editing), the player UI either displays a blank player or falls back to static mock video content (`extendedContent?.videoUrl`).
3. Disabling a video should not destroy the saved video URL or detach the PDF document.
4. When a lesson's video is disabled and a PDF document is attached, that PDF must become the primary lesson material in the main stage, preserving all surrounding layout, navigation, and entitlement guards.

---

## 2. Clarifications & Disambiguations
1. **Authoritative Media State Representation**:
   - `course_parts.resource_types` JSON column is the single source of truth for enabled media formats.
   - Video is enabled if and only if `'video'` is present in `resource_types` (default: `['video', 'pdf']`).
   - Disabling video removes `'video'` from `resource_types` without erasing `video_url`.
   - Re-enabling video adds `'video'` back to `resource_types`.
2. **PDF Upload & Storage**:
   - New endpoint: `POST /api/v1/admin/media/upload-pdf` protected by `admin.principal` and `admin.capability:manage_platform_settings`.
   - Validates genuine PDF MIME type, magic bytes (`%PDF-`), and max size (25MB).
   - Generates safe server-side UUID filenames and stores under `course-materials/` on the public disk.
3. **Learner Experience & Fallback Leak Prevention**:
   - In `LessonPlayerClientView.tsx`, eliminate `extendedContent?.videoUrl` fallback leak when video is disabled in the database.
   - When video is disabled and PDF exists: render `LessonPdfStage` in the primary stage.
   - When video is disabled and NO PDF exists: render `LessonUnavailableStage` (deliberate localized empty state).
   - Entitlement enforcement: If part is paid and user is not entitled, paywall lock card covers the primary stage regardless of whether it is video or PDF.

---

## 3. User Stories

### US1: Admin Uploads PDF Learning Material
**As an** administrator managing a course part,  
**I want to** select and upload a genuine PDF file directly from my device,  
**So that** learners can access certified course guides without external file hosting.

- **Acceptance Criteria**:
  - File picker restricted to `.pdf` (`application/pdf`).
  - Backend verifies magic bytes `%PDF-` to prevent extension spoofing.
  - Upload status (progress/spinner) displayed in the modal.
  - On success, `pdf_url` is automatically populated and default bilingual titles (`pdf_title_ar`, `pdf_title_en`) are suggested if blank.
  - PDF can be replaced or cleared with an explicit admin action.

### US2: Admin Controls Video Presentation Per Lesson
**As an** administrator,  
**I want to** toggle video on or off independently for each lesson,  
**So that** I can publish text/PDF-first lessons or pause video streaming without losing the saved video URL.

- **Acceptance Criteria**:
  - Clear toggle switch in `PartModal`: "تمكين عرض الفيديو" / "Enable Lesson Video".
  - Toggling off removes `'video'` from `resource_types` while preserving `video_url`.
  - Toggling on restores `'video'` to `resource_types`.
  - Persistence verified via backend `StoreCoursePartRequest` and `UpdateCoursePartRequest`.

### US3: Learner Views PDF as Primary Material
**As an** enrolled learner viewing a lesson with disabled video and an attached PDF,  
**I want to** view the PDF guide directly in the primary lesson viewport,  
**So that** I receive a seamless learning experience tailored to document-based study.

- **Acceptance Criteria**:
  - The PDF viewer occupies the primary stage where the video player normally sits.
  - Preserves lesson header, sidebar navigation, tabs, and completion status.
  - Download and full-screen view options available.
  - Paywall locks paid PDFs for unauthorized learners.

### US4: Intentional Empty State When Neither Media Exists
**As a** learner viewing a lesson with disabled video and no PDF attached,  
**I want to** see an honest, localized unavailable-material message,  
**So that** I am not shown a broken player, blank black screen, or leaked mock video.

---

## 4. 5-State UI Matrix (Lesson Primary Stage)

| State | Video Enabled? | PDF Attached? | Entitled? | Rendered Output |
| :--- | :--- | :--- | :--- | :--- |
| **1. Standard Video** | Yes | Any | Yes | Full `LessonVideoPlayer` with stream URL and watermarking. |
| **2. Video Paywall** | Yes | Any | No | Video player container with blurred backdrop and paywall purchase card. |
| **3. PDF Primary** | No | Yes | Yes | Interactive `LessonPdfStage` embedded viewer with download/fullscreen toolbar. |
| **4. PDF Paywall** | No | Yes | No | PDF stage with blurred backdrop, document metadata, and paywall purchase card. |
| **5. Unavailable** | No | No | Any | Deliberate `LessonUnavailableStage` ("المادة التدريبية قيد التحديث"). |

---

## 5. Security & Invariant Principles
1. **Server-Side Enforcement**: Authorization and entitlement are evaluated on the backend. Frontend toggles never bypass server checks.
2. **Safe URL & Magic Bytes**: All PDF uploads are inspected for `%PDF-` magic header bytes. Unsafe extensions and MIME mismatches are rejected with HTTP 422.
3. **No Monetization Regressions**: Free preview rules (Part 1 or `is_free=true`), single part prices, bundle prices, and raffle ticket allocations remain unchanged.

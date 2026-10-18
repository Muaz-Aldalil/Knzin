# Specification Analysis Report: Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)

**Generated**: 2026-10-17  
**Skill**: `/speckit-analyze` (Non-Destructive Cross-Artifact Consistency & Quality Audit)

---

## 1. Executive Summary & Gate Verdict

- **Overall Gate Verdict**: **PASS (`0` Critical, `0` High, `0` Medium, `0` Low Issues)**
- **Cross-Artifact Alignment**: Verified across all 6 Pre-Coding Pillar documents (`docs/precode/020-installable-pwa/01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`) and all 10 SpecKit artifacts (`SPECKIT_MASTER_PROMPT.md`, `spec.md`, `checklists/requirements.md`, `research.md`, `data-model.md`, `contracts/pwa-contracts.md`, `quickstart.md`, `plan.md`, `checklist.md`, `tasks.md`).
- **Client Requirements Alignment**:
  1. **Embedded-Only Audio & PDF Viewer (Zero Download)**: Fully integrated into `FR-005`, `US3`, `T013`, and `T014` (`LessonAudioPdfStage.tsx`, `LessonPdfStage.tsx`, `useLessonPlayback.ts`, `LessonPlayerClientView.tsx`, `CourseDetailClientView.tsx`, and `backend/routes/api.php`).
  2. **Admin-Adjustable Pre-Written `40%` Referral Share Template**: Fully integrated into `FR-006`, `US3`, `T013`, and `T015` (`LandingCmsService.php`, `types/cms.ts`, `/admin/landing/affiliate-portal/page.tsx`, `referral-share.ts`, `ReferralLinkCard.tsx`, `EnrolledCourseCard.tsx`, `CourseDetailClientView.tsx`, and `LessonAudioPdfStage.tsx`).

---

## 2. Findings Table

| ID | Category | Severity | Location(s) | Summary | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| — | All Categories (`Duplication`, `Ambiguity`, `Underspecification`, `Constitution`, `Coverage`, `Inconsistency`) | **NONE** | `docs/precode/020-installable-pwa/*` & `specs/020-installable-pwa/*` | Zero contradictions, unmapped requirements, or constitutional violations found. | Ready for Owner review and `/speckit-implement` approval. |

---

## 3. Requirements & User Story Traceability Matrix

| Requirement / Story ID | Summary | Pre-Code Reference | SpecKit Plan & Contract | Mapped Tasks (`tasks.md`) | Verification Gate (`CHK` & Tests) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-001** (`US1`, `US2`) | W3C Web App Manifest (`/manifest.webmanifest`, `display: "standalone"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `#000000` / `#1877f2`) & branded `كَنزين` icon suite (`192x192`, `512x512`, `maskable`, `180x180`) | `01-PRD.md` FR-001, `02-TRD.md` §1.1 | `plan.md`, `contracts/pwa-contracts.md` §1 | `T001`, `T002`, `T003`, `T007` | `CHK001`, `CHK005`, `T007`, `T019` |
| **FR-002** (`US2`) | Apple iOS WebKit standalone metadata (`appleWebApp.capable: true`, `black-translucent`, `viewportFit: "cover"`) | `01-PRD.md` FR-002, `04-DESIGN_BRIEF.md` §4 | `plan.md`, `data-model.md` §1 | `T010`, `T012` | `CHK004`, `T010`, `T019` |
| **FR-003** (`US1`, `US2`) | Platform-aware installation: 1-tap `BeforeInstallPromptEvent` on Android/Chromium & 2-step swipeable Vaul bottom-sheet drawer (`InstallPwaModal` via `ResponsiveModal`) on iOS Safari; auto-hidden when `isStandalone` | `01-PRD.md` FR-003, `03-APP_FLOW.md` §2 | `plan.md`, `contracts/pwa-contracts.md` §3–4 | `T006`, `T007`, `T010`, `T011` | `CHK002`, `CHK006`, `T007`, `T010` |
| **FR-004** (`US1`, `US2`) | 7-day banner dismissal cooldown (`knzin_pwa_prompt_dismissed_v1`) + persistent manual install entry in `/[locale]/profile` & `MobileNavSheet.tsx` | `01-PRD.md` FR-007, `05-BACKEND_SCHEMA.md` §3.2 | `plan.md`, `data-model.md` §5 | `T004`, `T006`, `T008`, `T009` | `CHK007`, `T007` |
| **FR-005** (`US3`) | In-platform embedded audio (`controlsList="nodownload"`) & PDF viewer (`#toolbar=0&navpanes=0`, `Content-Disposition: inline`) with zero `<a download>` buttons + paid-part (`part >= 2`) `playback-auth` media propagation | `01-PRD.md` FR-005, `02-TRD.md` §1.5 | `plan.md`, `research.md` §2, `data-model.md` §4 | `T013`, `T014` | `CHK009`, `T013`, `T019` |
| **FR-006** (`US3`) | Admin-adjustable pre-written `40%` referral share template (`share_message_template_ar` / `_en` with `[رابط_الإحالة_هنا]`) in `/admin/landing/affiliate-portal` and wired across `/affiliate`, `كورساتي`, Course Detail, and Lesson Player | `01-PRD.md` FR-006, `02-TRD.md` §1.6 | `plan.md`, `research.md` §3, `data-model.md` §3, `contracts/pwa-contracts.md` §3 | `T004`, `T013`, `T015` | `CHK010`, `T013`, `T019` |
| **FR-007** (`US4`) | Pre-cached application shell (`knzin-shell-v1`), bilingual `/offline.html` recovery screen, and top-drop `Sonner` network transition alerts (`offline` / `online`) | `01-PRD.md` FR-004 & FR-008, `03-APP_FLOW.md` §3 | `plan.md`, `data-model.md` §2 | `T004`, `T005`, `T006`, `T016`, `T017` | `CHK011`, `T016`, `T018` |
| **FR-008** (`US4`) | Strict `NetworkOnly` Service Worker bypass for all non-`GET` requests and `/api/`, `/sanctum/`, `/auth/`, `/admin/`, `/checkout/`, `/storage/`, and `/media/` routes | `01-PRD.md` FR-004, `02-TRD.md` §4.1 | `plan.md`, `contracts/pwa-contracts.md` §2.2 | `T005`, `T016` | `CHK008`, `CHK012`, `T016`, `T019` |

---

## 4. Coverage & Mathematical Reconciliation Metrics

- **Pre-Code Pillar Documents (`docs/precode/020-installable-pwa/`)**: `6/6` (`8/8 PASS — 100.0%` on `agent_os.py precode audit`)
- **SpecKit Pipeline Artifacts (`specs/020-installable-pwa/`)**: `10/10` (`SPECKIT_MASTER_PROMPT.md`, `spec.md`, `checklists/requirements.md`, `research.md`, `data-model.md`, `contracts/pwa-contracts.md`, `quickstart.md`, `plan.md`, `checklist.md`, `tasks.md`, plus this `analysis.md` report)
- **Functional Requirements Coverage**: `8/8` (`100%`)
- **User Stories Coverage**: `4/4` (`US1` [P1], `US2` [P2], `US3` [P3], `US4` [P4] — `100%`)
- **Checklist Items Verified**: `12/12` (`CHK001`–`CHK012`)
- **Task Battery Count**: `19` tasks (`T001`–`T019` across 7 phases)
- **Planned Implementation Footprint**: `12 CREATE + 17 MODIFY + 0 DELETE = 29 TOTAL` files

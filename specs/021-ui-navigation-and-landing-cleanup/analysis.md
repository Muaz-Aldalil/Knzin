# Specification Analysis Report: UI Cleanup, Navigation Fixes, Homepage Reorganization & Footer Redesign (`021-ui-navigation-and-landing-cleanup`)

**Generated**: 2026-10-18  
**Skill**: `/speckit-analyze` (Non-Destructive Cross-Artifact Consistency & Quality Audit)

---

## 1. Executive Summary & Gate Verdict

- **Overall Gate Verdict**: **PASS (`0` Critical, `0` High, `0` Medium, `0` Low Issues)**
- **Cross-Artifact Alignment**: Verified across all 6 Pre-Coding Pillar documents (`docs/precode/021-ui-navigation-and-landing-cleanup/01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`) and all 9 SpecKit artifacts (`spec.md`, `checklists/requirements.md`, `research.md`, `data-model.md`, `contracts/ui-navigation-contracts.md`, `quickstart.md`, `plan.md`, `checklist.md`, `tasks.md`).

---

## 2. Requirements & User Story Traceability Matrix

| Requirement / Story ID | Audit Requirement | Pre-Code Reference | SpecKit Plan & Contract | Mapped Tasks (`tasks.md`) | Verification Gate |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-001** (`US1`) | **Req 1 (Option A)**: Visitor Sign-In CTA + compact Preferences control (`Theme`, `Language`, `How It Works`); remove `زائر` badge & guest login block | `01-PRD.md` FR-001, `02-TRD.md` §1.2 | `plan.md`, `contracts/ui-navigation-contracts.md` §2 | `T003`, `T009`, `T010` | `CHK002`, `T010`, `T011` |
| **FR-002** (`US1`) | **Req 2**: Fix `[data-state="closed"] { pointer-events: none; }` in `globals.css` so closed Radix triggers remain interactive | `01-PRD.md` FR-002, `02-TRD.md` §1.1 | `plan.md`, `contracts/ui-navigation-contracts.md` §1 | `T001`, `T002`, `T010` | `CHK001`, `T002`, `T010` |
| **FR-003** (`US2`) | **Req 3 (Option A)**: Remove entire Hero bottom promotional bar (3 bullets, payment methods list, duplicate scroll link) | `01-PRD.md` FR-003, `02-TRD.md` §1.4 | `plan.md`, `contracts/ui-navigation-contracts.md` §3 | `T005`, `T009`, `T010` | `CHK005`, `T010` |
| **FR-004** (`US2`) | **Req 4 (Option A)**: Keep single main prize/draw card below Hero; remove lower 3-card draw row & lower Ticket Ladder + 2 promo cards | `01-PRD.md` FR-004, `02-TRD.md` §1.4 | `plan.md`, `data-model.md` §2 | `T004`, `T005`, `T009`, `T010` | `CHK006`, `T010` |
| **FR-005** (`US2`) | **Req 5 (Option A)**: Remove `<TheHookSection />` from `CatalogClientView.tsx`; sequence `1. Hero -> 2. Main prize/draw card -> 3. Courses/catalog` (`<ResumeHeroCard />` at start of Courses) | `01-PRD.md` FR-005, `02-TRD.md` §1.4 | `plan.md`, `data-model.md` §2 | `T005`, `T009`, `T010` | `CHK007`, `T010` |
| **FR-006** (`US3`) | **Req 6 (Option A)**: Remove `ابدأ الآن` column & brand description from `Footer.tsx`; strict 4-part sequence (`1. KNZiN -> 2. Social -> 3. Copyright -> 4. Company name`) | `01-PRD.md` FR-006, `02-TRD.md` §1.5 | `plan.md`, `data-model.md` §3, `contracts/ui-navigation-contracts.md` §3 | `T006`, `T009`, `T010` | `CHK008`, `T010` |
| **FR-007** (`US4`) | **Req 7**: Mobile bottom-nav notification button reliability (`z-[45]`, `touch-manipulation`, `pointer-events-none` on inner icon/badge) | `01-PRD.md` FR-007, `02-TRD.md` §1.3 | `plan.md`, `contracts/ui-navigation-contracts.md` §2 | `T007`, `T010` | `CHK003`, `T010` |
| **FR-008** (`US4`) | **Req 9 (Option A)**: Keep top & mobile bottom nav visible on `/courses/[slug]`; dock `CourseProgressBar` at `bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-0 z-30` | `01-PRD.md` FR-008, `02-TRD.md` §1.6 | `plan.md`, `data-model.md` §4 | `T008`, `T010` | `CHK004`, `T010` |

---

## 3. Coverage & Mathematical Reconciliation Metrics

- **Pre-Code Pillar Documents (`docs/precode/021-ui-navigation-and-landing-cleanup/`)**: `6/6` (`8/8 PASS — 100.0%` on `agent_os.py precode audit`)
- **SpecKit Pipeline Artifacts (`specs/021-ui-navigation-and-landing-cleanup/`)**: `10/10`
- **Functional Requirements Coverage**: `8/8` (`100%`)
- **Checklist Items Verified**: `8/8` (`CHK001`–`CHK008`)
- **Planned Implementation Footprint**: `1 CREATE + 11 MODIFY + 0 DELETE = 12 TOTAL` files

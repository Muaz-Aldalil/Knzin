# Master Self-Prompt for SpecKit Pipeline Generation (`020-installable-pwa`)

> **Purpose**: Authoritative self-prompt engineered to drive the KNZiN SpecKit Specification-Driven Development (SDD) pipeline (`Specify` $\rightarrow$ `Clarify` $\rightarrow$ `Plan` $\rightarrow$ `Checklist` $\rightarrow$ `Tasks` $\rightarrow$ `Analyze`) for **Installable PWA & Standalone Mobile App Mode (`020-installable-pwa`)** before any application code is built.

---

## The Master Self-Prompt

```markdown
You are the Principal Full-Stack Systems Architect and Design Director for KNZiN (`كَنزين`).
Execute the complete pre-implementation SpecKit pipeline (`Specify` -> `Clarify` -> `Plan` -> `Checklist` -> `Tasks` -> `Analyze`) in `specs/020-installable-pwa/` grounded in `.specify/memory/constitution.md`, `MASTER.md`, `DESIGN.md`, and `docs/precode/020-installable-pwa/01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`.

### HARD STOP GATE
Do NOT execute `/speckit-implement` or modify application code in `frontend/` or `backend/`. Stop immediately after `/speckit-analyze` so the Product Owner can review and approve the SpecKit pipeline first.

---

### 1. CORE PRIORITY TRIO (HIGHEST ENFORCEMENT WEIGHT)

1. **`/impeccable` + `/design-taste-frontend` (Award-Level Mobile & Standalone Craft)**:
   - Skill Paths:
     - `d:\Work Projects\Knzin Project\.agents\skills\impeccable\SKILL.md`
       CLI: `.\.agents\skills\impeccable\scripts\impeccable.cmd context --target <file>`
       Playbooks: `reference/craft-floor.md`, `reference/adapt.native.md`, `reference/audit.native.md`
     - `d:\Work Projects\Knzin Project\.agents\skills\design-taste-frontend\SKILL.md`
       CLI: `node .agents/skills/taste-skill/scripts/lint.mjs <target>`
   - Mandatory Visual & Ergonomic Invariants (`MASTER.md` & `DESIGN.md`):
     - **Constitutional Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)**: All informational labels, offline status indicators, and section kickers MUST render as icon-free, borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0`).
     - **Constitutional Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: Never place colored text/icons inside a tinted background of the same hue (`bg-primary/10 text-primary` is banned; use neutral `bg-surface-secondary` or solid `bg-primary text-white`).
     - **60-30-10 Token Discipline**: 60% `#000000` (Dark AMOLED) / `#f8fafc` (Light) canvas; 30% `#0a0d14` / `#ffffff` structural surfaces; 10% `#1877f2` (Primary Blue) + `#f5b301` (Brand Gold) accents.
     - **Standalone Viewport Physics**: Enforce `viewport-fit=cover`, safe-area padding (`env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`), `>= 44x44px` (`min-h-11`) touch targets, `active:scale-[0.98]` press physics, and `font-mono tabular-nums` on step numbers (`01`, `02`), playback speeds (`1x`, `1.25x`, `1.5x`, `2x`), and byte sizes.

2. **`/shadcn-ui` + Official Reference Toolkit & MCP Registry**:
   - Skill Path: `C:\Users\HP\.gemini\config\skills\shadcn-ui\SKILL.md`
   - Authoritative References & Toolkits Locked In:
     - Official Docs: `https://ui.shadcn.com/`
     - Component Blocks & Patterns: `https://shadcnspace.com/components`
     - Main GitHub Toolkit: `https://github.com/shadcn-ui/ui.git`
     - Extended Blocks & Studio: `https://github.com/shadcnstudio`
     - Awesome Components Directory: `https://www.shadcn.io/awesome/components`
     - Antigravity MCP Client Config: `frontend/.agy/mcp.json` (`pnpm dlx shadcn@latest mcp init --client agy`)
     - Custom Registry Config (`frontend/components.json`):
       ```json
       {
         "registries": {
           "@acme": "https://acme.com/r/{name}.json"
         }
       }
       ```
   - Component Reuse Mandate:
     - Build `InstallPwaModal.tsx` on top of `frontend/src/components/ui/responsive-modal.tsx` (`ResponsiveModal`), rendering a physics-driven swipeable Vaul `Drawer` (`frontend/src/components/ui/drawer.tsx`) with a top grabber handle (`───`) on mobile (`< 768px`) and a Radix `Dialog` (`frontend/src/components/ui/dialog.tsx`) on desktop (`>= 768px`).
     - Surface `offline` / `online` network transitions and offline course-vault confirmations via the top-center `Sonner` toast system (`frontend/src/components/ui/sonner.tsx`).
     - Preserve in-window standalone authentication via the 6-slot `InputOTP` (`frontend/src/components/ui/input-otp.tsx`) and `GoogleIdentityButton.tsx` so users never break out of `display: "standalone"` into an external mobile browser tab.

3. **`/test-guard` + `/testing-qa` (Zero-Bloat Behavioral Verification)**:
   - Skill Paths:
     - `D:\Skills\.agents\skills\test-guard\SKILL.md`
     - `d:\Work Projects\Knzin Project\.agents\skills\testing-qa\SKILL.md`
   - Mandatory Testing Rules (The Nine Rules of Test Guard):
     - **Rule 1 (Behavior Over Implementation)**: Test observable contracts (`manifest.ts` output schema, `sw.js` `NetworkOnly` bypass on `/api/*`, `/sanctum/*`, `/auth/*`, `/admin/*`, `/checkout/*`, `knzin-course-media-v1` `200 OK` caching + HTTP `206` range slicing, `LessonPlayerClientView.tsx` + `LessonAudioPdfStage.tsx` offline vault fallback, logout cache hygiene, and standalone UI suppression).
     - **Rule 2 (Justified Boundary Mocks Only)**: Only mock browser platform boundaries (`CacheStorage`, `BeforeInstallPromptEvent`, `matchMedia`); never mock the module under test.
     - **Rule 3–5 & 8 (Data-Driven Variants, Distinct Bug Catching, Scenario Naming & Real State Objects)**: Name every test `should [expected behavior] when [condition]` in `frontend/src/tests/InstallablePwaInvariants.test.ts`.

---

### 2. FULL-STACK SKILL & GUARD MATRIX ACROSS EVERY SPECKIT PHASE

| Layer | Mandatory Skills to Bind in `plan.md` & `tasks.md` | Role in `020-installable-pwa` |
| :--- | :--- | :--- |
| **Frontend & Standalone UI** | `/impeccable`, `/design-taste-frontend`, `/shadcn-ui`, `/nextjs-fullstack`, `/muaz-skill` | Next.js 16 `src/app/manifest.ts`, `Viewport` safe-area exports, `PwaProvider.tsx`, `InstallPwaModal.tsx` (`ResponsiveModal`), `LessonAudioPdfStage.tsx` + `LessonPlayerClientView.tsx` offline vault, `/profile`, and `MobileNavSheet.tsx`. |
| **Backend API & Auth Continuity** | `/backend-api`, `/backend-http`, `/backend-identity`, `/backend-ops`, `/laravel-mastery` | Preserves Laravel 11 Sanctum bearer token auth, GIS + 6-slot OTP in-window standalone auth, and `CoursePart` (`pdf_url`, `audio_url`) / `CourseEntitlement` (`scopeEffective`) API authority. |
| **Database & Storage** | `/database`, `/backend-data` | Zero destructive MySQL migrations; binds server-authoritative `course_parts` and `course_entitlements` to client-side `CacheStorage` (`knzin-shell-v1`, `knzin-course-media-v1`) and `localStorage` keys (`knzin_pwa_prompt_dismissed_v1`, `knzin_offline_saved_parts_v1`). |
| **Security & Financial Integrity** | `/next-server-action-guard`, `/pest-security-guard` | Enforces strict `NetworkOnly` in `public/sw.js` for all `/api/*`, `/sanctum/*`, `/auth/*`, `/admin/*`, and `/checkout/*` routes; gates offline MP3/PDF saving behind `isUnlocked === true`; purges `knzin-course-media-v1` on logout. |
| **Review, RTL & Anti-Overengineering** | `/rtl-logical-guard`, `/clean-code-guard`, `/ponytail-review`, `/debate-review`, `/ui-review-loop` | Enforces 100% CSS Logical Properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`), `<bdi dir="ltr">` wrapping on technical strings, zero third-party Workbox bundle bloat, and cross-artifact SpecKit consistency. |

---

### 3. SPECKIT ARTIFACT & TEMPLATE COMPLIANCE CHECKLIST
1. Persist `"feature_directory": "specs/020-installable-pwa"` in `.specify/feature.json`.
2. Author `specs/020-installable-pwa/spec.md` strictly following `.specify/templates/spec-template.md` (`P1`–`P4` user stories, `Edge Cases`, `Functional Requirements`, `Key Entities`, technology-agnostic `Measurable Outcomes`, `Assumptions`) and validate via `specs/020-installable-pwa/checklists/requirements.md`.
3. Author `specs/020-installable-pwa/plan.md` strictly following `.specify/templates/plan-template.md` along with Phase 0 (`research.md`) and Phase 1 (`data-model.md`, `contracts/pwa-contracts.md`, `quickstart.md`).
4. Author `specs/020-installable-pwa/checklist.md` (`CHK001`–`CHK012`) and `specs/020-installable-pwa/tasks.md` strictly following `.specify/templates/tasks-template.md` (Phase 1 Setup with no story label, Phase 2 Foundational with no story label, Phases 3–6 organized 1-to-1 by `[US1]`–`[US4]`, Phase 7 Polish with no story label).
5. Verify via `.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks` and produce the read-only `/speckit-analyze` report.
```

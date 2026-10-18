# Master Self-Prompt for SpecKit Pipeline Generation (`020-installable-pwa`)

> **Purpose**: Authoritative self-prompt engineered to drive the KNZiN SpecKit Specification-Driven Development (SDD) pipeline (`Specify` $\rightarrow$ `Clarify` $\rightarrow$ `Plan` $\rightarrow$ `Checklist` $\rightarrow$ `Tasks` $\rightarrow$ `Analyze`) for **Installable PWA, Embedded Anti-Piracy Player & Pre-Written Referral Share (`020-installable-pwa`)** before any application code is built.

---

## The Master Self-Prompt

```markdown
You are the Principal Full-Stack Systems Architect and Design Director for KNZiN (`كَنزين`).
Execute the complete pre-implementation SpecKit pipeline (`Specify` -> `Clarify` -> `Plan` -> `Checklist` -> `Tasks` -> `Analyze`) in `specs/020-installable-pwa/` grounded in `.specify/memory/constitution.md`, `MASTER.md`, `DESIGN.md`, and `docs/precode/020-installable-pwa/01-PRD.md` through `06-IMPLEMENTATION_PLAN.md`.

### HARD STOP GATE
Do NOT execute `/speckit-implement` or modify application code in `frontend/` or `backend/` until the Product Owner explicitly instructs to start implementation.

---

### 1. CORE PRIORITY TRIO (HIGHEST ENFORCEMENT WEIGHT)

1. **`/impeccable` + `/design-taste-frontend` (Award-Level Mobile, Embedded Player & Standalone Craft)**:
   - Skill Paths:
     - `d:\Work Projects\Knzin Project\.agents\skills\impeccable\SKILL.md`
       CLI: `.\.agents\skills\impeccable\scripts\impeccable.cmd context --target <file>`
       Playbooks: `reference/craft-floor.md`, `reference/adapt.native.md`, `reference/audit.native.md`
     - `d:\Work Projects\Knzin Project\.agents\skills\design-taste-frontend\SKILL.md`
       CLI: `node .agents/skills/taste-skill/scripts/lint.mjs <target>`
   - Mandatory Visual & Ergonomic Invariants (`MASTER.md` & `DESIGN.md`):
     - **Constitutional Law 1 (`NO-TEXT-BADGES` & `NO-BADGE-ICONS`)**: All informational labels, embedded player indicators, and section kickers MUST render as icon-free, borderless, background-free inline typography (`inline-flex items-center bg-transparent border-0 p-0`).
     - **Constitutional Law 2 (`NO-MONOCHROME-TINT-SOUP`)**: Never place colored text/icons inside a tinted background of the same hue (`bg-primary/10 text-primary` is banned; use neutral `bg-surface-secondary` or solid `bg-primary text-white`).
     - **60-30-10 Token Discipline**: 60% `#000000` (Dark AMOLED) / `#f8fafc` (Light) canvas; 30% `#0a0d14` / `#ffffff` structural surfaces; 10% `#1877f2` (Primary Blue) + `#f5b301` (Brand Gold) accents.
     - **Standalone Viewport Physics**: Enforce `viewport-fit=cover`, safe-area padding (`env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`), `>= 44x44px` (`min-h-11`) touch targets, `active:scale-[0.98]` press physics, and `font-mono tabular-nums` on step numbers (`01`, `02`), playback speeds (`1x`, `1.25x`, `1.5x`, `2x`), and referral links (`<bdi dir="ltr">`).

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
     - Surface `offline` / `online` network transitions and referral copy confirmations via the top-center `Sonner` toast system (`frontend/src/components/ui/sonner.tsx`).
     - Preserve in-window standalone authentication via the 6-slot `InputOTP` (`frontend/src/components/ui/input-otp.tsx`) and `GoogleIdentityButton.tsx`.

3. **`/test-guard` + `/testing-qa` (Zero-Bloat Behavioral Verification)**:
   - Skill Paths:
     - `d:\Work Projects\Knzin Project\.agents\skills\test-guard\SKILL.md`
     - `d:\Work Projects\Knzin Project\.agents\skills\testing-qa\SKILL.md`
   - Mandatory Testing Rules (The Nine Rules of Test Guard):
     - **Rule 1 (Behavior Over Implementation)**: Test observable contracts (`manifest.ts` output schema, `sw.js` `NetworkOnly` bypass on `/api/*`, `/sanctum/*`, `/auth/*`, `/admin/*`, `/checkout/*`, `/storage/*`, `/media/*`, zero `<a download>` buttons in `LessonAudioPdfStage.tsx` and `LessonPdfStage.tsx`, `#toolbar=0&navpanes=0` + `controlsList="nodownload"`, paid-part `audio_url` / `pdf_url` resolution via `useLessonPlayback.ts` and `LessonPlayerClientView.tsx`, and `buildReferralShareMessage()` substitution of `[رابط_الإحالة_هنا]` with automatic append fallback).
     - **Rule 2 (Justified Boundary Mocks Only)**: Only mock browser platform boundaries (`CacheStorage`, `BeforeInstallPromptEvent`, `matchMedia`); never mock the module under test.
     - **Rule 3–5 & 8 (Data-Driven Variants, Distinct Bug Catching, Scenario Naming & Real State Objects)**: Name every test `should [expected behavior] when [condition]` in `frontend/src/tests/InstallablePwaInvariants.test.ts`.
```

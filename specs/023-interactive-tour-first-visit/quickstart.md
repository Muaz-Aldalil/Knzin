# Phase 1 Quickstart & Verification Guide: `023-interactive-tour-first-visit`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/023-interactive-tour-first-visit/plan.md)  
**Date**: 2026-10-18

---

## 1. Automated Verification Commands

```powershell
# 1. Pre-Code 6-Pillar Audit (100% Pass Gate)
python D:\Skills\.agents\scripts\agent_os.py precode audit "docs/precode/023-interactive-tour-first-visit"

# 2. SpecKit Prerequisite & Artifact Gate
$env:SPECIFY_FEATURE_DIRECTORY = "specs/023-interactive-tour-first-visit"
powershell -ExecutionPolicy Bypass -File .specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks

# 3. TypeScript Strict Typecheck & Node Tests
npm --prefix frontend exec tsc -- --noEmit
npm --prefix frontend test
```

---

## 2. Manual Browser Acceptance Checklist (For Owner Verification)

1. **First-Time Visitor Automatic Tour**:
   - Open `/ar` in a fresh incognito window (empty `localStorage`): verify the interactive tour automatically starts after page load and allows stepping through or dismissing.
2. **Returning Visitor Non-Replay**:
   - Complete or dismiss the interactive tour, then refresh `/ar`: verify the tour does not automatically replay.
3. **How KNZiN Works Pop-Up**:
   - Open the **How KNZiN Works** (`كيف يعمل؟`) pop-up from the preferences menu or mobile navigation sheet: verify the **Start Interactive Tour** button is absent, the 4 explanatory steps are intact, and the **Close** button closes the pop-up cleanly.

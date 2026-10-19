# Phase 1 Quickstart & Verification Guide: `021-ui-navigation-and-landing-cleanup`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/021-ui-navigation-and-landing-cleanup/plan.md)  
**Date**: 2026-10-18

---

## 1. Automated Verification Commands

```powershell
# 1. Pre-Code 6-Pillar Audit (100% Pass Gate)
python D:\Skills\.agents\scripts\agent_os.py precode audit "docs/precode/021-ui-navigation-and-landing-cleanup"

# 2. SpecKit Prerequisite & Artifact Gate
$env:SPECIFY_FEATURE_DIRECTORY = "specs/021-ui-navigation-and-landing-cleanup"
powershell -ExecutionPolicy Bypass -File .specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks

# 3. TypeScript Strict Typecheck (frontend/)
npm --prefix frontend exec tsc -- --noEmit

# 4. Automated Node Test Suite (/test-guard)
npm --prefix frontend test
```

---

## 2. Manual Browser Acceptance Checklist (For Owner Verification)

1. **Visitor Header & Compact Preferences Menu (Req 1 & Req 2)**:
   - Open `/ar` and `/en` in an incognito window (logged out).
   - Verify the `زائر` (`Guest`) profile badge is gone, the Sign-In CTA button is visible, and clicking the compact Preferences button opens a dropdown with **Theme**, **Language**, and **How It Works** (and no duplicate login block inside the menu).
2. **Authenticated Learner & Admin Account Dropdown (Req 1 & Req 2)**:
   - Sign in as a learner and click `#user-menu-trigger`: verify the account dropdown opens and navigates properly.
   - Sign in as an admin and click `#user-menu-trigger`: verify the account dropdown opens and includes `/admin` (`لوحة التحكم`).
3. **Homepage Hero, Draw Card & Section Sequence (Reqs 3, 4 & 5)**:
   - On `/ar` and `/en`, verify the Hero shows only the headline, subtitle, and primary CTA (no 3-bullet bar, no `Visa / Mastercard` / `Apple Pay / Google Pay` / `USDT` text, and no secondary `تصفح الدورات المتاحة ↓` link).
   - Verify the page flows directly from `1. Hero` $\rightarrow$ `2. Single main prize/draw card` $\rightarrow$ `3. Courses catalog` (with `<ResumeHeroCard />` at the start of Courses when signed in), with no `<TheHookSection />`, no lower 3-card draw row, and no lower Ticket Ladder section.
4. **Footer 4-Part Order (Req 6)**:
   - Scroll to the footer and verify the `ابدأ الآن` (`Start Now`) column and KNZiN description paragraph are removed, and elements appear in order: `1. KNZiN section` $\rightarrow$ `2. Social media links` $\rightarrow$ `3. Copyright notice` $\rightarrow$ `4. Company name (DigAge Solutions / ديجتال أيج)`.
5. **Mobile Notifications & Course Detail Clearance (Reqs 7 & 9)**:
   - In mobile responsive view (`375px` width), tap the bottom-bar Notification icon (`الإشعارات`) and verify `NotificationDrawer` opens immediately.
   - Navigate to `/ar/courses/[slug]` in mobile view (`375px` width) and verify both the mobile bottom navigation bar and the sticky `CourseProgressBar` above it are visible and clickable without overlap.

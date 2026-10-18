# Phase 1 Quickstart & Verification Guide: Installable PWA (`020-installable-pwa`)

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/020-installable-pwa/plan.md)  
**Date**: 2026-10-17

---

## 1. Automated Verification Commands (Post-Approval Implementation Gate)

```powershell
# 1. Pre-Code 6-Pillar Audit (100% Pass Gate)
python D:\Skills\.agents\scripts\agent_os.py precode audit "docs/precode/020-installable-pwa"

# 2. SpecKit Prerequisite & Artifact Gate
powershell -ExecutionPolicy Bypass -File .specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks

# 3. TypeScript Strict Typecheck (frontend/)
npm --prefix frontend exec tsc -- --noEmit

# 4. Design-Lock & Anti-Slop Linter (/impeccable + /design-taste-frontend)
node .agents/skills/taste-skill/scripts/lint.mjs frontend/src/components/pwa

# 5. Automated Node Test Suite (/test-guard — includes InstallablePwaInvariants.test.ts)
npm --prefix frontend test
```

---

## 2. Manual Browser & Mobile Acceptance Checklist

1. **Manifest & Branded Icons (`DevTools -> Application -> Manifest`)**:
   - Open `http://localhost:3000/ar` and inspect `Application -> Manifest`.
   - Confirm `name: "كَنزين | KNZiN"`, `short_name: "كَنزين"`, `display: "standalone"`, `start_url: "/ar?source=pwa"`, `scope: "/"`, `background_color: "#000000"`, `theme_color: "#1877f2"`, and all icons (`192x192`, `512x512`, `maskable 512x512`) load with zero warnings.
2. **Android / Chromium 1-Tap Install & 7-Day Dismissal Cooldown**:
   - Tap **"تثبيت تطبيق كَنزين" (`Install KNZiN App`)** and verify `BeforeInstallPromptEvent.prompt()` opens the OS install dialog.
   - Dismiss the mobile install banner and reload `/ar` — verify `knzin_pwa_prompt_dismissed_v1` suppresses the automatic banner for 7 days while the manual install card remains available in `/ar/profile` and `MobileNavSheet`.
3. **iOS Safari Guided Bottom-Sheet Drawer (`ResponsiveModal`)**:
   - Emulate iPhone Safari (`navigator.standalone === false`) and tap **"تثبيت تطبيق كَنزين"**.
   - Verify the swipeable Vaul `Drawer` opens with the 2-step bilingual visual guide (**1. مشاركة $\rightarrow$ 2. إضافة إلى الشاشة الرئيسية**).
4. **In-Platform Embedded Audio/PDF Viewer Only (Zero Download) & Pre-Written `40%` Referral Share Template**:
   - Open an unlocked course part on `/ar/courses/[slug]/learn?part=1` (and an unlocked paid part `part=2`) and verify:
     - The MP3 audio plays inside `<audio controlsList="nodownload">` with right-click disabled.
     - The PDF workbook renders inline inside an embedded `#toolbar=0&navpanes=0` viewer frame with **zero Download (`تحميل`) buttons**.
   - Open `/ar/admin/landing/affiliate-portal` and verify the **"قالب رسالة المشاركة الجاهزة للعملاء"** section allows editing `share_message_template_ar` and `share_message_template_en` with the `[رابط_الإحالة_هنا]` placeholder.
   - Click **Share / Copy Ready Message** in `/ar/affiliate`, `/ar/dashboard` (`كورساتي`), `/ar/courses/[slug]`, and the Lesson Player — verify the full persuasive message with the user's live referral link is copied/shared.
5. **Offline Recovery Shell & `NetworkOnly` API/Media Guard**:
   - While **Offline**, navigate to an uncached URL and confirm `/offline.html` renders with KNZiN's `#000000` / `#1877f2` styling and a working **"إعادة المحاولة" (`Try Again`)** button.
   - Inspect `Application -> Cache Storage` and confirm zero `/api/*`, `/sanctum/*`, `/auth/*`, `/admin/*`, `/checkout/*`, `/storage/*`, or `/media/*` responses are cached.

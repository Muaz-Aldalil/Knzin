# Phase 1 Quickstart & Verification Guide: Installable PWA (`020-installable-pwa`)

**Feature Branch**: `020-installable-pwa`
**Date**: 2026-10-16

---

## 1. Local Verification Commands (After Implementation Approval)

### 1.1 Automated Vitest Suite (`frontend/`)
```powershell
npm --prefix frontend run test -- src/components/pwa/__tests__/pwa.test.tsx
```

### 1.2 Production Build & Route Verification (`frontend/`)
```powershell
npm --prefix frontend run build
```
Confirm `/manifest.webmanifest`, `/ar/~offline`, and `/en/~offline` compile cleanly with zero TypeScript or ESLint errors.

### 1.3 Automated Quality & RTL Logical Property Guards
```powershell
python D:\Skills\.agents\scripts\agent_os.py precode audit "docs/precode/020-installable-pwa"
python D:\Skills\.agents\skills\muaz-skill\scripts\anti_slop.py "frontend/src/components/pwa"
python D:\Skills\.agents\skills\muaz-skill\scripts\quality_gate.py "frontend/src/components/pwa"
```

---

## 2. Manual Browser & Mobile Acceptance Checklist

1. **Manifest & Icons (`Chrome DevTools -> Application -> Manifest`)**:
   - Open `http://localhost:3000/ar` and inspect `Application -> Manifest`.
   - Verify `display: "standalone"`, `start_url: "/ar"`, `theme_color: "#17093E"`, `background_color: "#17093E"`, and all icons (`192x192`, `512x512`, `maskable 512x512`) load with zero warnings.
2. **Android / Desktop Chrome Install Prompt**:
   - Verify the KNZiN install card/sheet triggers `BeforeInstallPromptEvent.prompt()`.
   - Dismiss the prompt and reload `/ar` — verify the 14-day cooldown (`knzin_pwa_install_dismissed_until`) prevents re-prompting, while the manual install card in `/ar/profile` remains accessible.
3. **iOS Safari Guided Sheet**:
   - Emulate iPhone Safari user-agent (`display-mode: browser`) and tap Install.
   - Verify the RTL-aware Shadcn bottom `Sheet` renders the 3-step visual guide (**Share $\rightarrow$ Add to Home Screen $\rightarrow$ Add**).
4. **Offline Fallback & Online Recovery**:
   - In Chrome DevTools `Network`, toggle **Offline** and navigate to an uncached route.
   - Verify `/ar/~offline` (or `/en/~offline`) renders with the KNZiN Royal Purple & Gold theme, zero broken images, a retry button, and quick links to saved lessons.
   - Toggle **Online** and verify the non-blocking status bar transitions and retries cleanly.
5. **Opt-In Offline Lesson Media & Security Boundary**:
   - Log in as an enrolled learner, open `/ar/courses/[slug]/learn?part=1`, and click **"حفظ للاستماع بدون إنترنت / Save for Offline"**.
   - Toggle **Offline** in DevTools and reload `/ar/courses/[slug]/learn?part=1` — verify the saved audio plays and the saved PDF opens from `knzin-course-media-v1`.
   - Inspect Cache Storage in DevTools and verify **zero** `/api/*`, `/admin/*`, or `/checkout/*` responses exist in any cache bucket.
   - Log out from `/ar/profile` and verify `knzin-course-media-v1` and `knzin_offline_saved_parts_v1` are purged.

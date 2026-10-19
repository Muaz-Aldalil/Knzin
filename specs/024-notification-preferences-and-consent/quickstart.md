# Phase 1 Quickstart & Verification Guide: `024-notification-preferences-and-consent`

**Feature**: [spec.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/spec.md) | **Plan**: [plan.md](file:///d:/Work%20Projects/Knzin%20Project/specs/024-notification-preferences-and-consent/plan.md)  
**Date**: 2026-10-18

---

## 1. Automated Verification Commands

```powershell
# 1. Pre-Code 6-Pillar Audit (100% Pass Gate)
python D:\Skills\.agents\scripts\agent_os.py precode audit "docs/precode/024-notification-preferences-and-consent"

# 2. SpecKit Prerequisite & Artifact Gate
$env:SPECIFY_FEATURE_DIRECTORY = "specs/024-notification-preferences-and-consent"
powershell -ExecutionPolicy Bypass -File .specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks

# 3. TypeScript Strict Typecheck & Node Tests
npm --prefix frontend exec tsc -- --noEmit
npm --prefix frontend test

# 4. Backend Notification Preference Persistence & Consent Enforcement Tests
php backend/artisan test --filter="NotificationPreferenceEnforcementTest|AdminBroadcastAndPreferencesTest"
```

---

## 2. Manual Browser Acceptance Checklist (For Owner Verification)

1. **Disable & Save Notification Preferences**:
   - Sign in as a learner, open the Notification Drawer (`الإشعارات`), and click the gear icon (`إعدادات الإشعارات`).
   - Disable **New Course Announcements** (`إعلانات الكورسات الجديدة`) and **Prize Draw Promotions** (`تحديثات السحوبات والجوائز`), then click **Save** (`حفظ التفضيلات`).
2. **Reopen & Page Refresh Verification**:
   - Reopen the Notification Settings modal immediately: verify both switches remain disabled (`false`).
   - Refresh the browser page (`F5`) and reopen the Notification Settings modal: verify both switches still remain disabled (`false`).
3. **Cancel Without Saving Verification**:
   - Toggle a switch inside the modal and close the modal without clicking Save, then reopen it: verify the switch reverts to its last saved state.

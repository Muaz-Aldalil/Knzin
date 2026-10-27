# Engineering Progress & Working State (KNZiN)

## 1. Executive Status
- **Current Milestone**: `035-admin-social-links-visibility` (Admin Per-Platform Social Media Visibility & URL Control across Mobile "More" Drawer, Global Footer & Site Shell CMS)
- **Status**: `READY_FOR_ACCEPTANCE`
- **Last Updated**: 2026-10-27T12:58:00+02:00

## 2. Working Tree & Scope State
- **Target Branch**: `main`
- **Active Files in Current Milestone (`0` Created, `8` Modified, `0` Deleted = `8` Total)**:
  - `backend/app/Services/LandingCmsService.php` (`MODIFIED`: Added `social_<platform>_enabled => true` defaults for all 6 platforms in `site_shell` and preserved intentionally cleared string fields as `''` in `sanitizeSectionData()`)
  - `frontend/src/types/cms.ts` (`MODIFIED`: Added `social_<platform>_enabled?: boolean` fields to `SiteShellSectionContent`)
  - `frontend/src/lib/social-links.tsx` (`MODIFIED`: Added `cmsEnabledKey`, `isSocialPlatformEnabled()`, and updated `resolveSocialLinks()` to exclude any platform that is disabled or has an empty URL)
  - `frontend/src/components/layout/MobileMoreDrawer.tsx` (`MODIFIED`: Conditionally rendered `mobile-more-social-row` only when `socialLinks.length > 0` and centered 1–4 active icons with `justify-center gap-3`)
  - `frontend/src/components/layout/Footer.tsx` (`MODIFIED`: Conditionally rendered `footer-section-social` only when `socialLinks.length > 0` and expanded `footer-section-knzin` to `lg:col-span-12` when all social platforms are disabled)
  - `frontend/src/app/[locale]/admin/landing/site-shell/page.tsx` (`MODIFIED`: Added per-platform Enable/Disable toggles, live visibility badges, active platform counter `X / 6`, bulk `Enable All` / `Disable All` buttons, and instant live-draft synchronization)
  - `frontend/src/components/admin/cms/CmsFormLayout.tsx` (`MODIFIED`: Added Mobile "More" Drawer social icons row live preview above the `<Footer />` preview in the `site_shell` preview panel)
  - `frontend/src/tests/MobileSocialNavigationInvariants.test.ts` & `backend/tests/Feature/Admin/SiteWideCmsTest.php` (`MODIFIED`: Added full unit/integration coverage for per-platform enable/disable toggles, empty-URL auto-hiding, and all-disabled section collapse)
- **Uncommitted User Changes Preserved**: `Yes`

## 3. Completed Subtasks & Empirical Verification
- [x] **Subtask 1**: Backend `LandingCmsService` defaults + empty-string preservation — Verified via `php artisan test tests/Feature/Admin/SiteWideCmsTest.php` (`9/9 passed`, `74 assertions`).
- [x] **Subtask 2**: Frontend `resolveSocialLinks` filtering, `MobileMoreDrawer.tsx` & `Footer.tsx` conditional rendering, and `/[locale]/admin/landing/site-shell` per-platform toggles — Verified via `MobileSocialNavigationInvariants.test.ts` & `AdminCmsThreePagesAndDrawSwitchboardInvariants.test.ts` (`14/14 passed`) and `tsc --noEmit` (`Exit code: 0`).

## 4. Current In-Progress Work
- None — all tasks complete and verified.

## 5. Known Blockers, Failing Tests & Edge Cases
- None (`0` failing tests, `0` TypeScript errors).

## 6. Immediate Next Executable Actions
1. Ready for Owner acceptance review.

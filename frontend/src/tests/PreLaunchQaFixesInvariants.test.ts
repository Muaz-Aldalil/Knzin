/**
 * Pre-Launch QA Fixes Invariants Test
 *
 * Regression guards covering all verified defects from the pre-launch QA report:
 * 1. Cross-locale course cache sync (`/ar` vs `/en`) via `cache: 'no-store'` + `public, max-age=0, must-revalidate`
 * 2. Delete/archive modal freeze prevention (`runAfterCommit` post-response deferral + `apiClient` 30s timeout)
 * 3. Arabic tofu box (`□□□□`) elimination (`--font-mono` `'Tajawal'` fallback + no `font-mono` on Arabic prose)
 * 4. CMS sticky save dock replacing corner-overlapping `fixed bottom-6 end-6` button
 * 5. Category tab counts auto-refreshing (`refetchFilters()`) + localized Arabic/English delete success messages
 * 6. Compact desktop tables with sticky `end-0` actions + updated `/admin` dashboard guide copy
 * 7. Interactive user header Notification Bell & Wallet balance link (`desktop-top-wallet-chip`)
 * 8. Past-due published draws flagged as `Expired — Action Needed` with 1-click cleanup button
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(srcRoot, '..', '..');

function readRepo(relPath: string): string {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
}

describe('Pre-Launch QA Audit Remediation Invariants', () => {
  it('1. Prevents stale /ar vs /en course catalog drift across SSR, React Query, and Laravel headers', () => {
    const serverCatalog = readRepo('frontend/src/lib/server-catalog.ts');
    const landingPage = readRepo('frontend/src/app/[locale]/page.tsx');
    const useCatalog = readRepo('frontend/src/hooks/useCatalog.ts');
    const catalogCtrl = readRepo('backend/app/Http/Controllers/CatalogController.php');

    assert.ok(
      serverCatalog.includes("cache: 'no-store'"),
      'getCatalogCoursesServer must use cache: no-store so /ar and /en read fresh Laravel versioned cache immediately after admin delete'
    );
    assert.ok(
      landingPage.includes('if (Array.isArray(courses))'),
      'Landing page SSR must hydrate query cache even when active courses list is empty []'
    );
    assert.ok(
      useCatalog.includes('refetchOnWindowFocus: true'),
      'useCatalog must refresh when returning to a tab after admin catalog mutations'
    );
    assert.ok(
      catalogCtrl.includes("public, max-age=0, must-revalidate"),
      'CatalogController::index must send public, max-age=0, must-revalidate so proxies/browsers never serve stale course lists'
    );
  });

  it('2. Prevents Admin Course archive modal freeze via post-response deferral and apiClient timeout', () => {
    const adminCourseSvc = readRepo('backend/app/Services/Admin/AdminCourseService.php');
    const apiClientSrc = readRepo('frontend/src/lib/api-client.ts');

    assert.ok(
      adminCourseSvc.includes('protected function runAfterCommit(callable $callback): void') &&
        adminCourseSvc.includes('app()->terminating('),
      'AdminCourseService must defer learner/admin notifications to app()->terminating() after DB commit in web requests'
    );
    assert.ok(
      apiClientSrc.includes('DEFAULT_REQUEST_TIMEOUT_MS') &&
        apiClientSrc.includes('new AbortController()') &&
        apiClientSrc.includes("'ERR_TIMEOUT'"),
      'apiClient must enforce a bounded request timeout with ERR_TIMEOUT so modal spinners never hang indefinitely'
    );
  });

  it('3. Eliminates Arabic tofu boxes (□□□□) via Tajawal fallback in --font-mono and clean typography in admin/landing & SettingsForm', () => {
    const globalsCss = readRepo('frontend/src/app/globals.css');
    const adminLanding = readRepo('frontend/src/app/[locale]/admin/landing/page.tsx');
    const settingsForm = readRepo('frontend/src/components/admin/SettingsForm.tsx');

    assert.ok(
      globalsCss.includes('--font-mono:') && globalsCss.includes("'Tajawal'"),
      'globals.css @theme must define --font-mono with Tajawal fallback for Arabic glyphs'
    );
    assert.ok(
      !adminLanding.includes('font-mono text-primary uppercase'),
      'admin/landing section target badges must not use Latin-only font-mono on Arabic labels'
    );
    assert.ok(
      adminLanding.includes('targetLabelEn'),
      'admin/landing section target badges must be localized for both /ar and /en'
    );
    assert.ok(
      settingsForm.includes('<bdi dir="ltr" className="font-mono tabular-nums">') &&
        settingsForm.includes('فوري بدون تجميد'),
      'SettingsForm must isolate Latin digits in <bdi className="font-mono"> while rendering Arabic units in Tajawal font-sans'
    );
  });

  it('4. Replaces fixed corner Save button with in-flow sticky save dock in CmsFormLayout so toggles and textareas are never covered', () => {
    const cmsLayout = readRepo('frontend/src/components/admin/cms/CmsFormLayout.tsx');

    assert.ok(
      !cmsLayout.includes('fixed bottom-6 end-6'),
      'CmsFormLayout must not use fixed bottom-6 end-6 which overlapped admin/features 6th toggle and admin/landing/hero English textarea'
    );
    assert.ok(
      cmsLayout.includes('data-testid="cms-sticky-save-dock"') &&
        cmsLayout.includes('sticky bottom-3') &&
        cmsLayout.includes('data-testid="cms-floating-save-btn"'),
      'CmsFormLayout must render an in-flow sticky bottom save dock while preserving cms-floating-save-btn testid'
    );
  });

  it('5. Auto-refreshes category tab counters and localizes delete/archive success messages in admin/courses', () => {
    const coursesPage = readRepo('frontend/src/app/[locale]/admin/courses/page.tsx');
    const adminCourseSvc = readRepo('backend/app/Services/Admin/AdminCourseService.php');

    assert.ok(
      coursesPage.includes('refetchFilters()') &&
        coursesPage.includes("queryClient.invalidateQueries({ queryKey: ['admin', 'courses', 'filters'] })"),
      'admin/courses must refetch and invalidate filter counts after course delete/archive/toggle'
    );
    assert.ok(
      coursesPage.includes("actionTaken === 'archived'") &&
        coursesPage.includes('res?.message_ar') &&
        coursesPage.includes('res?.message_en'),
      'admin/courses must show localized Arabic/English delete & archive confirmation messages'
    );
    assert.ok(
      adminCourseSvc.includes("'message_ar'") && adminCourseSvc.includes("'message_en'"),
      'AdminCourseService delete responses must expose explicit message_ar and message_en fields'
    );
  });

  it('6. Keeps /admin overview explanation copy accurate after moving financial analytics filters to /admin/analytics', () => {
    const summaries = readRepo('frontend/src/lib/admin/section-summaries.ts');
    const overviewBlockStart = summaries.indexOf("'/admin':");
    const overviewBlockEnd = summaries.indexOf("'/admin/analytics':");
    assert.ok(overviewBlockStart !== -1 && overviewBlockEnd > overviewBlockStart);
    const overviewBlock = summaries.slice(overviewBlockStart, overviewBlockEnd);

    assert.ok(
      overviewBlock.includes('التحليلات المالية') && overviewBlock.includes('Financial Analytics'),
      '/admin section summary must accurately guide admins to the dedicated Financial Analytics tab'
    );
    assert.ok(
      !overviewBlock.includes('مرشحات اليوم/الأسبوع/الشهر'),
      '/admin section summary must not describe removed legacy period filters on the overview page'
    );
  });

  it('7. Makes user header Notification Bell and Wallet HUD interactive with real balance data', () => {
    const headerHud = readRepo('frontend/src/components/layout/HeaderHUD.tsx');
    const notifDrawer = readRepo('frontend/src/components/notifications/NotificationDrawer.tsx');
    const ticketCtrl = readRepo('backend/app/Http/Controllers/TicketController.php');

    assert.ok(
      headerHud.includes("import { NotificationDrawer } from '@/components/notifications/NotificationDrawer';"),
      'HeaderHUD must statically import NotificationDrawer so clicking the bell opens immediately without silent chunk stalls'
    );
    assert.ok(
      headerHud.includes('data-testid="desktop-top-wallet-chip"') &&
        headerHud.includes('href={walletHref}') &&
        headerHud.includes('walletBalanceDisplay'),
      'HeaderHUD desktop Wallet chip must be an interactive Link showing real consolidated wallet balance'
    );
    assert.ok(
      notifDrawer.includes('if (isOpen && mounted)'),
      'NotificationDrawer must gate transition entrance on both isOpen and mounted to prevent first-open portal race'
    );
    assert.ok(
      ticketCtrl.includes('getConsolidatedWalletBalances($user->id)'),
      'TicketController summary=1 endpoint must include consolidated wallet summary for HeaderHUD'
    );
  });

  it('8. Flags past-due published draws as Expired and offers 1-click cleanup in admin/draws & excludes them from active dashboard KPI', () => {
    const adminDraws = readRepo('frontend/src/app/[locale]/admin/draws/page.tsx');
    const adminHome = readRepo('frontend/src/app/[locale]/admin/page.tsx');

    assert.ok(
      adminDraws.includes('function isDrawExpiredUnclosed(') &&
        adminDraws.includes('منتهي الموعد — بانتظار الإغلاق') &&
        adminDraws.includes('Expired — Action Needed') &&
        adminDraws.includes('data-testid="disable-expired-draws-btn"'),
      'admin/draws must detect past-due unclosed draws and expose a 1-click Disable Expired Draws cleanup action'
    );
    assert.ok(
      adminHome.includes("d.effective_status === 'locked'") &&
        adminHome.includes('Date.parse(d.ends_at)'),
      'admin dashboard KPI activeDrawsCount must exclude locked and past-due draws'
    );
  });
});

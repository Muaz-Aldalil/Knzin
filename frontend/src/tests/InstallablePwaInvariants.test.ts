import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import manifest from '../app/manifest';
import {
  REFERRAL_PLACEHOLDER_TOKEN,
  REFERRAL_PLACEHOLDER_TOKEN_EN,
  DEFAULT_REFERRAL_SHARE_TEMPLATE_AR,
  DEFAULT_REFERRAL_SHARE_TEMPLATE_EN,
  buildReferralShareMessage,
} from '../lib/referral-share';

const FRONTEND_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(FRONTEND_ROOT, '..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

describe('Feature 020: Installable PWA, In-App Media Protection & 40% Referral Share Invariants', () => {
  it('T002 & T003: Web App Manifest returns valid standalone RTL configuration and all 4 PNG icons exist on disk', () => {
    const data = manifest();

    assert.equal(data.id, '/ar');
    assert.equal(data.name, 'كنزين | KNZiN');
    assert.equal(data.short_name, 'كنزين');
    assert.equal(data.start_url, '/ar?source=pwa');
    assert.equal(data.scope, '/');
    assert.equal(data.display, 'standalone');
    assert.equal(data.dir, 'rtl');
    assert.equal(data.lang, 'ar');
    assert.equal(data.orientation, 'portrait');
    assert.equal(data.background_color, '#000000');
    assert.equal(data.theme_color, '#1877f2');
    assert.ok(Array.isArray(data.icons));
    assert.equal(data.icons.length, 3);

    const requiredIcons = [
      'frontend/public/icons/icon-192x192.png',
      'frontend/public/icons/icon-512x512.png',
      'frontend/public/icons/icon-maskable-512x512.png',
      'frontend/public/icons/apple-touch-icon.png',
    ];

    for (const iconRelPath of requiredIcons) {
      const fullPath = path.join(REPO_ROOT, iconRelPath);
      assert.ok(fs.existsSync(fullPath), `Expected icon to exist: ${iconRelPath}`);
      const buf = fs.readFileSync(fullPath);
      // Verify PNG magic signature
      assert.equal(buf[0], 0x89);
      assert.equal(buf[1], 0x50);
      assert.equal(buf[2], 0x4e);
      assert.equal(buf[3], 0x47);
    }
  });

  it('T006–T010: PwaProvider manages BeforeInstallPromptEvent, returning-visit counter (visitCount >= 2), top slide-down banner, standalone detection, and entry points', () => {
    const pwaProviderSrc = readRepoFile('frontend/src/components/pwa/PwaProvider.tsx');

    assert.ok(pwaProviderSrc.includes("knzin_pwa_prompt_dismissed_v1"));
    assert.ok(pwaProviderSrc.includes("knzin_pwa_installed_v1"));
    assert.ok(pwaProviderSrc.includes("knzin_pwa_visit_count_v1"));
    assert.ok(pwaProviderSrc.includes('!isStandalone && visitCount >= 2 && !isBannerDismissed'));
    assert.ok(pwaProviderSrc.includes('beforeinstallprompt'));
    assert.ok(pwaProviderSrc.includes('appinstalled'));
    assert.ok(pwaProviderSrc.includes("matchMedia('(display-mode: standalone)')"));
    assert.ok(pwaProviderSrc.includes(".register('/sw.js', { scope: '/' })"));

    const topBannerSrc = readRepoFile('frontend/src/components/pwa/TopInstallPromptBanner.tsx');
    assert.ok(topBannerSrc.includes('data-testid="pwa-top-install-banner"'));
    assert.ok(topBannerSrc.includes('fixed top-3'));
    assert.ok(topBannerSrc.includes('slide-in-from-top-4'));
    assert.ok(topBannerSrc.includes("t('topBannerTitle')"));
    assert.ok(topBannerSrc.includes('triggerInstall'));
    assert.ok(topBannerSrc.includes('dismissBanner'));

    const profilePageSrc = readRepoFile('frontend/src/app/[locale]/profile/page.tsx');
    assert.ok(profilePageSrc.includes('profile-install-pwa-btn'));
    assert.ok(profilePageSrc.includes('!isStandalone'));
    assert.ok(profilePageSrc.includes('triggerInstall'));

    const mobileNavSrc = readRepoFile('frontend/src/components/layout/MobileNavSheet.tsx');
    assert.ok(mobileNavSrc.includes('usePwa'));
    assert.ok(mobileNavSrc.includes('!isStandalone'));
    assert.ok(mobileNavSrc.includes('triggerInstall'));
  });

  it('T011–T013: InstallPwaModal uses ResponsiveModal, 2-step iOS guide with tabular-nums, and layout.tsx mounts TopInstallPromptBanner & InstallPwaModal', () => {
    const modalSrc = readRepoFile('frontend/src/components/pwa/InstallPwaModal.tsx');
    assert.ok(modalSrc.includes('ResponsiveModal'));
    assert.ok(modalSrc.includes('font-mono'));
    assert.ok(modalSrc.includes('tabular-nums'));
    assert.ok(modalSrc.includes('01'));
    assert.ok(modalSrc.includes('02'));

    const layoutSrc = readRepoFile('frontend/src/app/[locale]/layout.tsx');
    assert.ok(layoutSrc.includes("viewportFit: 'cover'"));
    assert.ok(layoutSrc.includes("themeColor: '#1877f2'"));
    assert.ok(layoutSrc.includes("manifest: '/manifest.webmanifest'"));
    assert.ok(layoutSrc.includes('appleWebApp'));
    assert.ok(layoutSrc.includes("statusBarStyle: 'black-translucent'"));
    assert.ok(layoutSrc.includes('<PwaProvider>'));
    assert.ok(layoutSrc.includes('<TopInstallPromptBanner />'));
    assert.ok(layoutSrc.includes('<InstallPwaModal />'));
  });

  it('T014: Paid-part media fields propagate through useLessonPlayback & LessonPlayerClientView, api.php serves inline PDF, and all 3 download escape hatches are closed', () => {
    const playbackHookSrc = readRepoFile('frontend/src/hooks/useLessonPlayback.ts');
    assert.ok(playbackHookSrc.includes('audio_url?: string | null'));
    assert.ok(playbackHookSrc.includes('pdf_url?: string | null'));
    assert.ok(playbackHookSrc.includes('has_audio?: boolean'));
    assert.ok(playbackHookSrc.includes('has_pdf?: boolean'));

    const playerViewSrc = readRepoFile('frontend/src/components/lesson/LessonPlayerClientView.tsx');
    assert.ok(playerViewSrc.includes('authData?.audio_url'));
    assert.ok(playerViewSrc.includes('authData?.pdf_url'));
    assert.ok(playerViewSrc.includes('!!authData || !!streamUrl'));

    const apiRoutesSrc = readRepoFile('backend/routes/api.php');
    assert.ok(apiRoutesSrc.includes("'Content-Disposition' => 'inline; filename=\"lesson.pdf\"'"));
    assert.ok(apiRoutesSrc.includes("'Cache-Control' => 'private, no-store, max-age=0'"));
    assert.ok(apiRoutesSrc.includes("'X-Content-Type-Options' => 'nosniff'"));
    assert.ok(!apiRoutesSrc.includes('$disk->download($filePath)'));

    const audioPdfStageSrc = readRepoFile('frontend/src/components/lesson/LessonAudioPdfStage.tsx');
    assert.ok(!audioPdfStageSrc.includes('<a\n              href='));
    assert.ok(!audioPdfStageSrc.includes('target="_blank"'));
    assert.ok(audioPdfStageSrc.includes('controlsList="nodownload noplaybackrate"'));
    assert.ok(!audioPdfStageSrc.includes('sticky top-16'));
    assert.ok(audioPdfStageSrc.includes('#toolbar=0&navpanes=0&scrollbar=1'));
    assert.ok(audioPdfStageSrc.includes('min-h-[65dvh] sm:min-h-[680px]'));

    const pdfStageSrc = readRepoFile('frontend/src/components/lesson/LessonPdfStage.tsx');
    assert.ok(!pdfStageSrc.includes('target="_blank"'));
    assert.ok(!pdfStageSrc.includes('download'));
    assert.ok(pdfStageSrc.includes('#toolbar=0&navpanes=0&scrollbar=1'));

    const lessonTabsSrc = readRepoFile('frontend/src/components/lesson/LessonTabs.tsx');
    assert.ok(!lessonTabsSrc.includes("window.open(data.download_url, '_blank')"));
    assert.ok(lessonTabsSrc.includes('embeddedResourceUrl'));
    assert.ok(lessonTabsSrc.includes('#toolbar=0&navpanes=0&scrollbar=1'));
  });

  it('T015: buildReferralShareMessage substitutes [رابط_الإحالة_هنا], {url}, {referral_url}, and appends URL when placeholder is missing', () => {
    const testUrl = 'https://knzin.com/ar/courses/smart-device-maintenance?ref=KNZ-777';

    // Default Arabic template substitution
    const defaultArMsg = buildReferralShareMessage(testUrl, 'ar');
    assert.ok(defaultArMsg.includes('صديقي، لا تفوت هذه الفرصة!'));
    assert.ok(defaultArMsg.includes('100,000'));
    assert.ok(defaultArMsg.includes(testUrl));
    assert.ok(!defaultArMsg.includes(REFERRAL_PLACEHOLDER_TOKEN));

    // Default English template substitution
    const defaultEnMsg = buildReferralShareMessage(testUrl, 'en');
    assert.ok(defaultEnMsg.includes('$100,000'));
    assert.ok(defaultEnMsg.includes(testUrl));
    assert.ok(!defaultEnMsg.includes(REFERRAL_PLACEHOLDER_TOKEN));
    assert.ok(!defaultEnMsg.includes(REFERRAL_PLACEHOLDER_TOKEN_EN));

    // Legacy {url} and {referral_url} token substitution
    const legacyMsg = buildReferralShareMessage(
      testUrl,
      'ar',
      'انضم الآن عبر {url} أو {referral_url}'
    );
    assert.equal(legacyMsg, `انضم الآن عبر ${testUrl} أو ${testUrl}`);

    // Fallback append when admin template omits placeholder
    const noPlaceholderMsg = buildReferralShareMessage(
      testUrl,
      'ar',
      'سجل معي في كنزين واكسب عمولة 40% فورية!'
    );
    assert.equal(
      noPlaceholderMsg,
      `سجل معي في كنزين واكسب عمولة 40% فورية!\n${testUrl}`
    );

    // Strip HTML tags safety
    const htmlInjectedMsg = buildReferralShareMessage(
      testUrl,
      'ar',
      '<script>alert(1)</script>مرحباً [رابط_الإحالة_هنا]'
    );
    assert.ok(!htmlInjectedMsg.includes('<script>'));
    assert.ok(htmlInjectedMsg.includes(testUrl));

    assert.ok(DEFAULT_REFERRAL_SHARE_TEMPLATE_AR.includes(REFERRAL_PLACEHOLDER_TOKEN));
    assert.ok(DEFAULT_REFERRAL_SHARE_TEMPLATE_EN.includes(REFERRAL_PLACEHOLDER_TOKEN_EN));
  });

  it('T005, T016 & T017: Service worker enforces NetworkOnly bypass on sensitive/media paths and offline.html is bilingual RTL/LTR', () => {
    const swSrc = readRepoFile('frontend/public/sw.js');

    assert.ok(swSrc.includes("const SHELL_CACHE = 'knzin-shell-v1'"));
    assert.ok(swSrc.includes("'/offline.html'"));
    for (const bypassedPrefix of [
      "'/api/'",
      "'/sanctum/'",
      "'/auth/'",
      "'/admin/'",
      "'/checkout/'",
      "'/storage/'",
      "'/media/'",
    ]) {
      assert.ok(
        swSrc.includes(bypassedPrefix),
        `Expected sw.js to bypass ${bypassedPrefix}`
      );
    }
    assert.ok(swSrc.includes("request.method !== 'GET'"));

    const offlineHtml = readRepoFile('frontend/public/offline.html');
    assert.ok(offlineHtml.includes('dir="rtl"'));
    assert.ok(offlineHtml.includes('أنت الآن في وضع عدم الاتصال بالإنترنت'));
    assert.ok(offlineHtml.includes('You are currently offline'));
    assert.ok(offlineHtml.includes('window.location.reload()'));
  });
});

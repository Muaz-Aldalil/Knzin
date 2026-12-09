import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SUPPORT_EMAIL, resolveSocialLinks, resolveSupportEmail } from '../lib/social-links';

const REPO_ROOT = path.resolve(__dirname, '../../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

describe('Live VPS Audit Security, Cache Freshness, Pricing & UI Fixes Invariants', () => {
  it('1. Enforces multi-layer anti-download headers, print shield, and signed media boundary', () => {
    const controller = readRepoFile('backend/app/Http/Controllers/ProtectedMediaStreamController.php');
    const storageFallback = readRepoFile('backend/app/Http/Controllers/PublicStorageFallbackController.php');
    const nginxConf = readRepoFile('deploy/hostinger/nginx-knzin.conf');
    const globalsCss = readRepoFile('frontend/src/app/globals.css');
    const videoPlayer = readRepoFile('frontend/src/components/lesson/DirectVideoPlayer.tsx');
    const audioPlayer = readRepoFile('frontend/src/components/lesson/DirectAudioPlayer.tsx');
    const pdfReader = readRepoFile('frontend/src/components/lesson/InAppPdfReader.tsx');

    assert.ok(controller.includes('enforceAntiDownloadGuards('), 'ProtectedMediaStreamController must enforce anti-download guards');
    assert.ok(controller.includes("Cross-Origin-Resource-Policy' => 'same-site'"), 'Must emit CORP same-site header');
    assert.ok(controller.includes("X-Robots-Tag' => 'noindex, nofollow, noarchive'"), 'Must emit X-Robots-Tag noindex/noarchive');
    assert.ok(controller.includes('yt-dlp'), 'Must block CLI & ripper user agents');
    assert.ok(storageFallback.includes("abort(403, 'Direct access to protected course media is forbidden.');"), 'PublicStorageFallbackController must return 403 for direct lesson media');
    assert.ok(nginxConf.includes('location ^~ /_protected_storage/'), 'Nginx template must define internal /_protected_storage/');
    assert.ok(nginxConf.includes('course-videos|course-audio|course-materials'), 'Nginx template must block direct /storage/ course media');
    assert.ok(globalsCss.includes('@media print') && globalsCss.includes('[data-protected-media="true"]'), 'globals.css must hide protected media during print/Save-as-PDF');
    assert.ok(videoPlayer.includes('data-protected-media="true"') && videoPlayer.includes('disableRemotePlayback'), 'DirectVideoPlayer must opt out of print & remote playback');
    assert.ok(audioPlayer.includes('data-protected-media="true"') && audioPlayer.includes('disableRemotePlayback'), 'DirectAudioPlayer must opt out of print & remote playback');
    assert.ok(pdfReader.includes('data-protected-media="true"') && pdfReader.includes("['s', 'p', 'u']"), 'InAppPdfReader must opt out of print and block Ctrl+S/P/U');
  });

  it('2. Keeps partial-owner left CTA as Continue Learning (X/6) and 6-card symmetric catalog pagination', () => {
    const courseCard = readRepoFile('frontend/src/components/catalog/CourseCard.tsx');
    const catalogView = readRepoFile('frontend/src/components/catalog/CatalogClientView.tsx');

    assert.ok(courseCard.includes('متابعة التعلم (${enrolledCourse.owned_parts_count}/${enrolledCourse.total_active_parts})'), 'Partial owner CTA must keep متابعة التعلم (X/6)');
    assert.ok(courseCard.includes('Continue Learning (${enrolledCourse.owned_parts_count}/${enrolledCourse.total_active_parts})'), 'Partial owner English CTA must keep Continue Learning (X/6)');
    assert.ok(catalogView.includes('export const INITIAL_VISIBLE_COURSES = 6;'), 'Catalog initial grid must render 6 cards (2 balanced 3-col rows)');
    assert.ok(catalogView.includes('export const COURSES_MORE_STEP = 6;'), 'Catalog More button step must be 6 cards');
  });

  it('3. Removes stale $2 pricing defaults, trade-workshops English copy, and PDF download claims', () => {
    const cmsService = readRepoFile('backend/app/Services/LandingCmsService.php');
    const outcomes = readRepoFile('frontend/src/components/course/LearningOutcomes.tsx');
    const arJson = JSON.parse(readRepoFile('frontend/messages/ar.json'));
    const enJson = JSON.parse(readRepoFile('frontend/messages/en.json'));
    const faq = readRepoFile('frontend/src/components/faq/FaqAccordion.tsx');

    assert.ok(!cmsService.includes('الجزء بـ $2'), 'LandingCmsService must not contain stale الجزء بـ $2 subtitle');
    assert.ok(cmsService.includes('$1.67'), 'LandingCmsService must use redistributed $1.67 part price');
    assert.ok(!outcomes.includes('trade workshops'), 'LearningOutcomes must not hardcode trade workshops');
    assert.ok(!arJson.faq.a_downloads_1.includes('قابلة للتنزيل'), 'Arabic FAQ must not falsely promise downloadable PDFs');
    assert.ok(Boolean(arJson.faq.q_downloads_4 && enJson.faq.q_downloads_4), 'Both locales must provide 4 non-draw core learning FAQs');
    assert.ok(faq.includes('faq-downloads-4'), 'FaqAccordion must render all 4 core learning FAQ items');
  });

  it('4. Provides /terms, /privacy, /contact pages in Footer and filters bare root social placeholder URLs', () => {
    const footer = readRepoFile('frontend/src/components/layout/Footer.tsx');
    const termsPage = readRepoFile('frontend/src/app/[locale]/terms/page.tsx');
    const privacyPage = readRepoFile('frontend/src/app/[locale]/privacy/page.tsx');
    const contactPage = readRepoFile('frontend/src/app/[locale]/contact/page.tsx');

    assert.ok(footer.includes('href="/terms"') && footer.includes('href="/privacy"') && footer.includes('href="/contact"'), 'Footer must link to /terms, /privacy, and /contact');
    assert.ok(termsPage.includes('Terms') && privacyPage.includes('Privacy') && contactPage.includes('Contact'), 'Legal & contact pages must exist in bilingual App Router');

    // Bare root social placeholders must be filtered out while real profile URLs stay visible
    const filteredBare = resolveSocialLinks({
      social_facebook_url: 'https://facebook.com',
      social_facebook_enabled: true,
      social_instagram_url: 'https://www.instagram.com/',
      social_instagram_enabled: true,
      social_x_url: 'https://x.com/knzinofficial',
      social_x_enabled: true,
      social_tiktok_url: 'https://tiktok.com',
      social_tiktok_enabled: true,
      social_youtube_url: 'https://youtube.com',
      social_youtube_enabled: true,
      social_linkedin_url: 'https://linkedin.com',
      social_linkedin_enabled: true,
    });
    assert.equal(filteredBare.length, 1);
    assert.equal(filteredBare[0].id, 'x');
    assert.equal(filteredBare[0].href, 'https://x.com/knzinofficial');

    // Canonical support email must default to info@knzin.com across frontend and backend CMS defaults
    assert.equal(DEFAULT_SUPPORT_EMAIL, 'info@knzin.com');
    assert.equal(resolveSupportEmail(undefined), 'info@knzin.com');
    const cmsService = readRepoFile('backend/app/Services/LandingCmsService.php');
    assert.ok(cmsService.includes("'support_email' => 'info@knzin.com'"), 'LandingCmsService default support_email must be info@knzin.com');
  });
});

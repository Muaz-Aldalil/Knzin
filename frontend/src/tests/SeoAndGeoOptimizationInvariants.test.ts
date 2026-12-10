import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import robots from '../app/robots';
import {
  DEFAULT_PRODUCTION_SITE_URL,
  DEFAULT_OG_IMAGE_PATH,
  DEFAULT_KEYWORDS_AR,
  DEFAULT_KEYWORDS_EN,
  getSiteUrl,
  toAbsoluteSiteUrl,
  formatSeoTitle,
  formatSeoDescription,
  buildCourseKeywords,
  buildLanguageAlternates,
  buildLocalizedMetadata,
  buildPlatformJsonLd,
  buildCourseJsonLd,
  buildDrawsArenaJsonLd,
  getAuthoritativeFaqItems,
  serializeJsonLd,
} from '../lib/seo';

const FRONTEND_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(FRONTEND_ROOT, '..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

describe('SEO & GEO (Generative Engine Optimization + Geo-Regional SEO) Invariants', () => {
  it('T001: getSiteUrl() uses NEXT_PUBLIC_SITE_URL when valid and falls back to https://knzin.com', () => {
    const prev = process.env.NEXT_PUBLIC_SITE_URL;
    try {
      delete process.env.NEXT_PUBLIC_SITE_URL;
      assert.equal(getSiteUrl(), DEFAULT_PRODUCTION_SITE_URL);
      assert.equal(getSiteUrl(), 'https://knzin.com');
      assert.equal(DEFAULT_OG_IMAGE_PATH, '/icons/icon-maskable-512x512.png');
      assert.equal(
        toAbsoluteSiteUrl(null),
        'https://knzin.com/icons/icon-maskable-512x512.png'
      );
      assert.equal(
        toAbsoluteSiteUrl('   '),
        'https://knzin.com/icons/icon-maskable-512x512.png'
      );

      process.env.NEXT_PUBLIC_SITE_URL = 'https://staging.knzin.com///';
      assert.equal(getSiteUrl(), 'https://staging.knzin.com');
      assert.equal(
        toAbsoluteSiteUrl('/images/courses/solar.jpg'),
        'https://staging.knzin.com/images/courses/solar.jpg'
      );
    } finally {
      if (prev === undefined) {
        delete process.env.NEXT_PUBLIC_SITE_URL;
      } else {
        process.env.NEXT_PUBLIC_SITE_URL = prev;
      }
    }
  });

  it('T002: buildLanguageAlternates & buildLocalizedMetadata emit bilingual hreflang (ar, en, x-default), OpenGraph, Twitter cards, and language meta tags — no regional binding', () => {
    const arMeta = buildLocalizedMetadata({
      locale: 'ar',
      pathname: '/courses/solar-pv',
      titleAr: 'دورة الطاقة الشمسية | كنزين',
      titleEn: 'Solar PV Course | KNZiN',
      descriptionAr: 'وصف الدورة بالعربية',
      descriptionEn: 'Course description in English',
      ogImage: '/images/solar.jpg',
      ogType: 'article',
    });

    assert.equal(arMeta.title, 'دورة الطاقة الشمسية | كنزين');
    assert.equal(arMeta.description, 'وصف الدورة بالعربية');
    assert.equal(arMeta.alternates?.canonical, 'https://knzin.com/ar/courses/solar-pv');
    const langs = arMeta.alternates?.languages as Record<string, string>;
    assert.equal(langs['ar'], 'https://knzin.com/ar/courses/solar-pv');
    assert.equal(langs['ar-IQ'], undefined);
    assert.equal(langs['en'], 'https://knzin.com/en/courses/solar-pv');
    assert.equal(langs['x-default'], 'https://knzin.com/ar/courses/solar-pv');

    assert.equal((arMeta.openGraph as any)?.locale, 'ar');
    assert.equal((arMeta.openGraph as any)?.type, 'article');
    assert.equal((arMeta.twitter as any)?.card, 'summary_large_image');

    const otherMeta = arMeta.other as Record<string, string>;
    assert.equal(otherMeta['geo.region'], undefined);
    assert.equal(otherMeta['ICBM'], undefined);
    assert.equal(otherMeta['content-language'], 'ar');

    // Canonical override test (/draws -> /raffle)
    const drawsEnMeta = buildLocalizedMetadata({
      locale: 'en',
      pathname: '/draws',
      canonicalPathname: '/raffle',
      titleAr: 'ساحة السحوبات',
      titleEn: 'Draws Arena',
      descriptionAr: 'وصف',
      descriptionEn: 'Description',
    });
    assert.equal(drawsEnMeta.alternates?.canonical, 'https://knzin.com/en/raffle');
    assert.deepEqual((drawsEnMeta.openGraph as any)?.images?.[0], {
      url: 'https://knzin.com/icons/icon-maskable-512x512.png',
      width: 512,
      height: 512,
      alt: 'Draws Arena',
    });
    assert.equal((drawsEnMeta.twitter as any)?.card, 'summary');
    assert.deepEqual((drawsEnMeta.twitter as any)?.images, [
      'https://knzin.com/icons/icon-maskable-512x512.png',
    ]);
    assert.equal(
      fs.existsSync(
        path.join(FRONTEND_ROOT, 'public/images/hero/hero-direction-1-architectural-stage.jpg')
      ),
      false
    );
    assert.equal(
      fs.existsSync(
        path.join(
          FRONTEND_ROOT,
          'public/images/hero/hero-direction-1-architectural-stage-mobile.jpg'
        )
      ),
      false
    );
  });

  it('T003: formatSeoTitle, formatSeoDescription & buildCourseKeywords enforce Google Search Central length budgets and cover all 8 vocational verticals', () => {
    const longSolarTitleEn =
      'Design, Installation & Troubleshooting of Hybrid & Off-Grid Solar PV Systems, Inverters and Lithium Battery Banks | KNZiN';
    const formattedTitle = formatSeoTitle(longSolarTitleEn, 'en', 65);
    assert.ok(formattedTitle.length <= 65, `Expected title <= 65 chars, got ${formattedTitle.length}`);
    assert.ok(formattedTitle.endsWith(' | KNZiN'), 'Expected truncated title to preserve | KNZiN brand suffix');

    const longDesc =
      'Hands-on vocational training to master paint correction, swirl removal, 9H nano-ceramic coating, interior upholstery steam detailing, and workshop pricing in Iraq and MENA markets.';
    const formattedDesc = formatSeoDescription(longDesc, 160);
    assert.ok(formattedDesc.length <= 160, `Expected description <= 160 chars, got ${formattedDesc.length}`);

    assert.ok(DEFAULT_KEYWORDS_AR.length >= 10);
    assert.ok(DEFAULT_KEYWORDS_EN.length >= 10);

    const kw = buildCourseKeywords({
      id: 'c1',
      slug: 'phone-repair',
      title_ar: 'صيانة الهواتف الذكية',
      title_en: 'Smartphone Hardware Repair',
      description_ar: 'وصف',
      description_en: 'Desc',
      cover_image_url: '/img.jpg',
      bundle_price_cents: 1000,
      bundle_promotional_tickets: 12,
      display_price_label: '$10',
      parts_count: 1,
      category_ar: 'إلكترونيات',
      category_en: 'Electronics',
      parts: [
        {
          id: 'p1',
          part_number: 1,
          title_ar: 'قراءة المخططات ZXW',
          title_en: 'ZXW Schematic Analysis',
          syllabus_ar: 'شرح',
          syllabus_en: 'Guide',
          part_price_cents: 200,
          part_promotional_tickets: 1,
          display_price_label: '$2',
          resource_types: ['video'],
        },
      ],
    });
    assert.ok(kw.keywordsAr.includes('قراءة المخططات ZXW'));
    assert.ok(kw.keywordsEn.includes('ZXW Schematic Analysis'));
    assert.ok(kw.keywordsAr.includes('إلكترونيات'));
    assert.ok(kw.keywordsEn.includes('Electronics'));
  });

  it('T004: Schema.org JSON-LD builders emit EducationalOrganization, WebSite SearchAction, ItemList, FAQPage, Course+Product (courseCode, provider.sameAs, teaches, USD Offer), and XSS-safe serialization', () => {
    const sampleCourse = {
      id: 'course-1',
      slug: 'mobile-board-diagnostics',
      title_ar: 'تشخيص أعطال بورد الموبايل',
      title_en: 'Mobile Board Diagnostics',
      description_ar: 'تعلم فحص مسارات الطاقة والـ IC عملياً.',
      description_en: 'Learn practical power rail and IC diagnostics.',
      cover_image_url: '/images/mobile.jpg',
      bundle_price_cents: 1000,
      bundle_promotional_tickets: 12,
      display_price_label: '$10',
      parts_count: 5,
      parts: [
        {
          id: 'part-1',
          part_number: 1,
          title_ar: 'فحص شورت الباور',
          title_en: 'Power Short Diagnosis',
          syllabus_ar: 'شرح عملي',
          syllabus_en: 'Hands-on guide',
          part_price_cents: 200,
          part_promotional_tickets: 1,
          display_price_label: '$2',
          resource_types: ['video', 'pdf'],
        },
      ],
    };

    const platformLd = buildPlatformJsonLd('ar', [sampleCourse]);
    assert.equal(platformLd['@context'], 'https://schema.org');
    assert.equal(platformLd['@graph'].length, 4);
    assert.equal(platformLd['@graph'][0]['@type'], 'EducationalOrganization');
    assert.equal(platformLd['@graph'][1]['@type'], 'WebSite');
    assert.equal(platformLd['@graph'][2]['@type'], 'ItemList');
    assert.equal(platformLd['@graph'][3]['@type'], 'FAQPage');

    const faqs = getAuthoritativeFaqItems('en');
    assert.ok(faqs.length >= 6);

    const courseLd = buildCourseJsonLd('en', sampleCourse as any);
    const courseNode = courseLd['@graph'][0] as any;
    assert.deepEqual(courseNode['@type'], ['Course', 'Product']);
    assert.equal(courseNode.courseCode, 'mobile-board-diagnostics');
    assert.equal(courseNode.provider.sameAs, 'https://knzin.com');
    assert.deepEqual(courseNode.teaches, ['Power Short Diagnosis']);
    assert.equal(courseNode.offers.priceCurrency, 'USD');
    assert.equal(courseNode.offers.price, '10.00');
    assert.equal(courseLd['@graph'][1]['@type'], 'BreadcrumbList');

    const drawsLd = buildDrawsArenaJsonLd('ar');
    assert.equal(drawsLd['@graph'][0]['@type'], 'WebPage');
    assert.equal(drawsLd['@graph'][0].url, 'https://knzin.com/ar/raffle');

    const serialized = serializeJsonLd({ unsafe: '</script><script>alert(1)</script>' });
    assert.ok(!serialized.includes('</script>'));
    assert.ok(serialized.includes('\\u003c/script\\u003e'));
  });

  it('T005: robots.ts welcomes Search & AI GEO crawlers (GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot, Google-Extended) on public routes and disallows private paths', () => {
    const robotsConfig = robots();
    assert.equal(robotsConfig.sitemap, 'https://knzin.com/sitemap.xml');
    assert.equal(robotsConfig.host, 'https://knzin.com');
    assert.ok(Array.isArray(robotsConfig.rules));

    const aiRule = (robotsConfig.rules as any[]).find((r) => Array.isArray(r.userAgent));
    assert.ok(aiRule, 'Expected explicit AI/GEO crawler rule in robots.ts');
    for (const bot of [
      'GPTBot',
      'OAI-SearchBot',
      'ChatGPT-User',
      'PerplexityBot',
      'ClaudeBot',
      'Google-Extended',
      'Applebot-Extended',
    ]) {
      assert.ok(aiRule.userAgent.includes(bot), `Expected AI crawler ${bot} in robots.ts`);
    }
    assert.ok(aiRule.allow.includes('/llms.txt'));
    assert.ok(aiRule.allow.includes('/llms-full.txt'));
    assert.ok(aiRule.disallow.includes('/ar/admin/'));
    assert.ok(aiRule.disallow.includes('/en/admin/'));
    assert.ok(aiRule.disallow.includes('/api/'));
  });

  it('T006: sitemap.ts, /llms.txt, /llms-full.txt, route generateMetadata exports, and middleware X-Robots-Tag private route protection are wired cleanly', () => {
    const sitemapSrc = readRepoFile('frontend/src/app/sitemap.ts');
    assert.ok(sitemapSrc.includes('getCatalogCoursesServer'));
    assert.ok(sitemapSrc.includes("pathname: '/raffle'"));
    assert.ok(!sitemapSrc.includes("pathname: '/draws'"));

    const llmsTxtSrc = readRepoFile('frontend/src/app/llms.txt/route.ts');
    assert.ok(llmsTxtSrc.includes('KNZiN (كنزين)'));
    assert.ok(llmsTxtSrc.includes('Draws Arena'));
    assert.equal(llmsTxtSrc.includes('40%'), false);
    assert.ok(llmsTxtSrc.includes('/llms-full.txt'));

    const llmsFullTxtSrc = readRepoFile('frontend/src/app/llms-full.txt/route.ts');
    assert.ok(llmsFullTxtSrc.includes('getCatalogCoursesServer'));
    assert.ok(llmsFullTxtSrc.includes('getAuthoritativeFaqItems'));
    assert.ok(llmsFullTxtSrc.includes('## 3. Complete Vocational Courses Directory'));
    assert.equal(llmsFullTxtSrc.includes('40%'), false);

    const drawsPageSrc = readRepoFile('frontend/src/app/[locale]/draws/page.tsx');
    assert.ok(drawsPageSrc.includes("import RafflePage, { generateMetadata } from '../raffle/page'"));
    assert.ok(drawsPageSrc.includes('export { generateMetadata }'));

    const coursePageSrc = readRepoFile('frontend/src/app/[locale]/courses/[slug]/page.tsx');
    assert.ok(coursePageSrc.includes('export async function generateMetadata'));
    assert.ok(coursePageSrc.includes('buildCourseJsonLd'));
    assert.ok(coursePageSrc.includes('buildCourseKeywords'));
    assert.ok(coursePageSrc.includes('<JsonLdScript'));

    const homePageSrc = readRepoFile('frontend/src/app/[locale]/page.tsx');
    assert.ok(homePageSrc.includes('export async function generateMetadata'));
    assert.ok(homePageSrc.includes('buildPlatformJsonLd'));
    assert.ok(homePageSrc.includes('<JsonLdScript'));

    const middlewareSrc = readRepoFile('frontend/src/middleware.ts');
    assert.ok(middlewareSrc.includes('isPrivateNoIndexPathname'));
    assert.ok(middlewareSrc.includes('response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive")'));
  });

  it('T008: getAuthoritativeFaqItems mirrors the feature-flag show-rule for crawler FAQ entries', () => {
    const legacy = getAuthoritativeFaqItems('ar');
    assert.equal(legacy.length, 6, 'omitted flags keep the legacy complete crawler set');

    const allOff = getAuthoritativeFaqItems('ar', null);
    assert.equal(allOff.length, 1, 'all flags off keeps only the downloads entry');
    assert.ok(allOff[0].question.includes('الوصول'));

    const allOn = getAuthoritativeFaqItems('ar', {
      tickets: true,
      draws_section: true,
      referral: true,
    });
    assert.equal(allOn.length, 6, 'all flags on restores the complete set');

    const ticketsOnly = getAuthoritativeFaqItems('ar', { tickets: true });
    assert.equal(ticketsOnly.length, 1, 'tickets alone does not surface draws/kyc/referral entries');
  });
});

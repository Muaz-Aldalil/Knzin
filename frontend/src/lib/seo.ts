import type { Metadata } from 'next';
import type { CourseData } from '@/components/catalog/CourseCard';
import type { DetailedCourse } from '@/hooks/useCatalog';
import arMessages from '../../messages/ar.json';
import enMessages from '../../messages/en.json';

export const DEFAULT_PRODUCTION_SITE_URL = 'https://knzin.com';
export const DEFAULT_OG_IMAGE_PATH = '/icons/icon-maskable-512x512.png';

/**
 * Resolves the canonical public origin for KNZiN.
 * Prioritizes NEXT_PUBLIC_SITE_URL / SITE_URL / NEXT_PUBLIC_APP_URL and falls back to https://knzin.com.
 */
export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.SITE_URL,
    process.env.NEXT_PUBLIC_APP_URL,
  ];

  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const trimmed = raw.trim().replace(/\/+$/, '');
    if (/^https?:\/\/[^/\s]+$/i.test(trimmed)) {
      return trimmed;
    }
  }

  return DEFAULT_PRODUCTION_SITE_URL;
}

/**
 * Converts a relative or absolute asset path into an absolute URL for OpenGraph / JSON-LD.
 */
export function toAbsoluteSiteUrl(pathOrUrl?: string | null): string {
  const siteUrl = getSiteUrl();
  if (!pathOrUrl || typeof pathOrUrl !== 'string' || !pathOrUrl.trim()) {
    return `${siteUrl}${DEFAULT_OG_IMAGE_PATH}`;
  }
  const trimmed = pathOrUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${siteUrl}${normalizedPath}`;
}

/**
 * Normalizes a route pathname (without locale prefix) so root is "" and subpaths start with "/".
 */
export function normalizeRoutePath(pathname?: string): string {
  if (!pathname || pathname === '/') {
    return '';
  }
  const withLeadingSlash = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return withLeadingSlash.replace(/\/+$/, '');
}

/**
 * Formats an HTML <title> tag according to Google Search Central Title Link guidelines (~50-65 chars)
 * so long course titles never get awkwardly truncated mid-word or lose the "| KNZiN" brand suffix in SERPs.
 */
export function formatSeoTitle(rawTitle: string, locale: string, maxTotalChars = 65): string {
  const isAr = locale !== 'en';
  const brandSuffix = isAr ? ' | كنزين' : ' | KNZiN';
  const cleaned = rawTitle.replace(/\s+/g, ' ').trim();

  if (!cleaned) {
    return isAr ? 'كنزين | دورات مهنية تطبيقية' : 'KNZiN | Practical Vocational Courses';
  }

  // If the caller already included the brand (as a trailing suffix or a leading
  // brand prefix — e.g. the approved platform titles), leave it untouched.
  if (
    cleaned.endsWith('| كنزين') ||
    cleaned.endsWith('| KNZiN') ||
    cleaned.startsWith('كنزين |') ||
    cleaned.startsWith('KNZiN |')
  ) {
    if (cleaned.length <= maxTotalChars) {
      return cleaned;
    }
    const basePart = cleaned
      .replace(/\s*\|\s*(كنزين|KNZiN)\s*$/, '')
      .trim();
    const budget = Math.max(25, maxTotalChars - brandSuffix.length - 1);
    const truncated = basePart.slice(0, budget).replace(/\s+\S*$/, '').trim();
    return `${truncated || basePart.slice(0, budget)}…${brandSuffix}`;
  }

  if (cleaned.length + brandSuffix.length <= maxTotalChars) {
    return `${cleaned}${brandSuffix}`;
  }

  const budget = Math.max(25, maxTotalChars - brandSuffix.length - 1);
  const truncated = cleaned.slice(0, budget).replace(/\s+\S*$/, '').trim();
  return `${truncated || cleaned.slice(0, budget)}…${brandSuffix}`;
}

/**
 * Formats a <meta name="description"> snippet according to Google Search Central guidelines (~150-165 chars)
 * so search snippets remain complete, compelling, and query-bolded without mid-word truncation.
 */
export function formatSeoDescription(rawDescription: string, maxChars = 165): string {
  const cleaned = rawDescription.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  const sliceBudget = Math.max(80, maxChars - 1);
  const truncated = cleaned.slice(0, sliceBudget).replace(/\s+\S*$/, '').trim();
  return `${truncated || cleaned.slice(0, sliceBudget)}…`;
}

/**
 * Builds canonical and reciprocal hreflang language alternates (`ar`, `en`, `x-default`)
 * per Google Search Central International SEO specifications.
 */
export function buildLanguageAlternates(locale: string, canonicalPathname = '') {
  const siteUrl = getSiteUrl();
  const safeLocale = locale === 'en' ? 'en' : 'ar';
  const normalizedPath = normalizeRoutePath(canonicalPathname);

  const arUrl = `${siteUrl}/ar${normalizedPath}`;
  const enUrl = `${siteUrl}/en${normalizedPath}`;
  const canonicalUrl = safeLocale === 'en' ? enUrl : arUrl;

  return {
    canonical: canonicalUrl,
    languages: {
      ar: arUrl,
      en: enUrl,
      'x-default': arUrl,
    },
  };
}

export interface LocalizedMetadataInput {
  locale: string;
  pathname?: string;
  canonicalPathname?: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  keywordsAr?: string[];
  keywordsEn?: string[];
  ogImage?: string | null;
  ogType?: 'website' | 'article';
  noIndex?: boolean;
}

/**
 * Comprehensive Arabic keywords covering KNZiN's brand and all core vocational
 * course verticals — the platform is global, with no regional qualifiers.
 */
export const DEFAULT_KEYWORDS_AR = [
  'كنزين',
  'منصة كنزين',
  'تدريب مهني عملي',
  'صيانة الهواتف الذكية والميكروإلكترونيات',
  'منظومات الطاقة الشمسية والإنفرتر',
  'نانو سيراميك وتلميع السيارات',
  'صيانة مكيفات الإنفرتر والتبريد',
  'تمديد كاميرات المراقبة IP CCTV',
  'تعلم الحلاقة الرجالية والتدريج',
  'دورة الباريستا والقهوة المختصة',
  'تصميم الهويات البصرية والعمل الحر',
];

/**
 * Comprehensive English keywords covering KNZiN's brand and all core vocational
 * course verticals — the platform is global, with no regional qualifiers.
 */
export const DEFAULT_KEYWORDS_EN = [
  'KNZiN',
  'Knzin platform',
  'practical trade courses online',
  'smartphone microsoldering repair course',
  'hybrid solar PV inverter installation',
  'auto detailing nano ceramic coating course',
  'inverter HVAC refrigeration servicing',
  'IP CCTV smart security installation',
  'modern barbering skin fade training',
  'specialty coffee barista espresso course',
  'brand identity UI UX freelancing',
];

/**
 * Dynamically extracts course-specific Arabic and English keywords from a Course's
 * title, category, and modular syllabus parts.
 */
export function buildCourseKeywords(course: DetailedCourse | CourseData): {
  keywordsAr: string[];
  keywordsEn: string[];
} {
  const arSet = new Set<string>([
    course.title_ar,
    'كنزين',
    'دورة مهنية عملية',
    'تدريب مهني',
  ]);
  const enSet = new Set<string>([
    course.title_en,
    'KNZiN',
    'vocational course',
    'hands-on trade training',
  ]);

  if (course.category_ar) arSet.add(course.category_ar);
  if (course.category_en) enSet.add(course.category_en);

  if (Array.isArray(course.categories)) {
    for (const cat of course.categories) {
      if (cat?.name_ar) arSet.add(cat.name_ar);
      if (cat?.name_en) enSet.add(cat.name_en);
    }
  }

  if ('parts' in course && Array.isArray(course.parts)) {
    for (const part of course.parts) {
      if (part?.title_ar) arSet.add(part.title_ar);
      if (part?.title_en) enSet.add(part.title_en);
    }
  }

  return {
    keywordsAr: Array.from(arSet).filter(Boolean),
    keywordsEn: Array.from(enSet).filter(Boolean),
  };
}

/**
 * Builds language + content-declaration meta tags. No geo/regional tags: KNZiN is a
 * global platform and is not bound to any region.
 */
export function buildGeoRegionalMeta(locale: string): Record<string, string> {
  const isAr = locale !== 'en';
  return {
    'content-language': isAr ? 'ar' : 'en',
    'ai-content-declaration': 'human-authored-vocational-platform',
  };
}

/**
 * Generates comprehensive Next.js Metadata for any localized public or private route.
 */
export function buildLocalizedMetadata(input: LocalizedMetadataInput): Metadata {
  const isAr = input.locale !== 'en';
  const safeLocale = isAr ? 'ar' : 'en';
  const targetCanonicalPath = input.canonicalPathname ?? input.pathname ?? '';
  const alternates = buildLanguageAlternates(safeLocale, targetCanonicalPath);

  const rawTitle = isAr ? input.titleAr : input.titleEn;
  const rawDescription = isAr ? input.descriptionAr : input.descriptionEn;
  const seoTitle = formatSeoTitle(rawTitle, safeLocale);
  const seoDescription = formatSeoDescription(rawDescription);

  const keywords = isAr
    ? input.keywordsAr ?? DEFAULT_KEYWORDS_AR
    : input.keywordsEn ?? DEFAULT_KEYWORDS_EN;
  const hasCustomOgImage = Boolean(typeof input.ogImage === 'string' && input.ogImage.trim());
  const ogImageUrl = toAbsoluteSiteUrl(input.ogImage);
  const siteName = isAr ? 'كنزين | KNZiN' : 'KNZiN | كنزين';

  return {
    metadataBase: new URL(getSiteUrl()),
    title: seoTitle,
    description: seoDescription,
    keywords,
    applicationName: 'KNZiN',
    authors: [{ name: 'KNZiN', url: getSiteUrl() }],
    creator: 'KNZiN',
    publisher: 'KNZiN',
    category: 'education',
    formatDetection: {
      telephone: false,
      email: false,
      address: false,
    },
    alternates,
    openGraph: {
      title: rawTitle,
      description: seoDescription,
      url: alternates.canonical,
      siteName,
      locale: isAr ? 'ar' : 'en',
      alternateLocale: isAr ? ['en'] : ['ar'],
      type: input.ogType ?? 'website',
      images: [
        {
          url: ogImageUrl,
          width: hasCustomOgImage ? 1200 : 512,
          height: hasCustomOgImage ? 630 : 512,
          alt: rawTitle,
        },
      ],
    },
    twitter: {
      card: hasCustomOgImage ? 'summary_large_image' : 'summary',
      title: rawTitle,
      description: seoDescription,
      images: [ogImageUrl],
    },
    robots: input.noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
            noimageindex: true,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },
    other: buildGeoRegionalMeta(safeLocale),
  };
}

export interface FaqVisibilityFlags {
  tickets?: boolean;
  draws_section?: boolean;
  referral?: boolean;
}

/**
 * Extracts localized authoritative FAQ pairs from translation messages for Schema.org FAQPage & /llms-full.txt.
 *
 * When `flags` is omitted the legacy complete set is returned (non-flag-aware callers and
 * tests). Passing an explicit object — or `null` for "not yet known" — applies the same strict
 * show-rule as the visible FAQ accordion, so crawler metadata never advertises a hidden surface.
 */
export function getAuthoritativeFaqItems(
  locale: string,
  flags?: FaqVisibilityFlags | null
): Array<{ question: string; answer: string }> {
  const isAr = locale !== 'en';
  const faq = isAr ? arMessages.faq : enMessages.faq;

  const showModel =
    flags === undefined ||
    (flags?.tickets === true && flags?.draws_section === true && flags?.referral === true);
  const showDraws = flags === undefined || flags?.draws_section === true;
  const showReferral = flags === undefined || flags?.referral === true;

  return [
    ...(showModel
      ? [
          { question: faq.q_model_1, answer: faq.a_model_1 },
          { question: faq.q_model_2, answer: faq.a_model_2 },
        ]
      : []),
    { question: faq.q_downloads_1, answer: faq.a_downloads_1 },
    ...(showDraws
      ? [
          { question: faq.q_draws_1, answer: faq.a_draws_1 },
          { question: faq.q_kyc_1, answer: faq.a_kyc_1 },
        ]
      : []),
    ...(showReferral ? [{ question: faq.q_referral_1, answer: faq.a_referral_1 }] : []),
  ].filter((item) => Boolean(item.question && item.answer));
}

/**
 * Builds the Schema.org JSON-LD @graph for the KNZiN Home / Catalog page:
 * - EducationalOrganization (global platform; Arabic/English learners welcome everywhere)
 * - WebSite + SearchAction (deep-linking to /[locale]/search?q={search_term_string})
 * - ItemList (all active vocational courses with required name, description, provider, and USD Offer)
 * - FAQPage (authoritative platform Q&A for Google Rich Results and AI Search engines)
 */
export function buildPlatformJsonLd(
  locale: string,
  courses: CourseData[] = [],
  faqFlags?: FaqVisibilityFlags | null
) {
  const isAr = locale !== 'en';
  const safeLocale = isAr ? 'ar' : 'en';
  const siteUrl = getSiteUrl();
  const localeHomeUrl = `${siteUrl}/${safeLocale}`;
  const faqItems = getAuthoritativeFaqItems(safeLocale, faqFlags);

  const organizationNode = {
    '@type': 'EducationalOrganization',
    '@id': `${siteUrl}/#organization`,
    name: isAr ? 'كنزين (KNZiN)' : 'KNZiN (كنزين)',
    alternateName: ['KNZiN', 'كنزين', 'كنزين'],
    url: siteUrl,
    sameAs: [`${siteUrl}/ar`, `${siteUrl}/en`],
    logo: {
      '@type': 'ImageObject',
      url: `${siteUrl}/icons/icon-512x512.png`,
      width: 512,
      height: 512,
    },
    description: isAr
      ? 'منصة كنزين للتدريب المهني التطبيقي واكتساب المهارات العملية عبر دورات عملية بأجزاء مستقلة، متاحة للمتعلمين في كل مكان.'
      : 'KNZiN is a practical vocational training platform offering hands-on trade courses in USD, open to learners everywhere.',
    knowsLanguage: ['ar', 'en'],
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: localeHomeUrl,
    name: isAr ? 'كنزين | منصة الدورات المهنية' : 'KNZiN | Practical Vocational Courses',
    inLanguage: isAr ? 'ar' : 'en',
    publisher: {
      '@id': `${siteUrl}/#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/${safeLocale}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  const itemListNode = {
    '@type': 'ItemList',
    '@id': `${localeHomeUrl}#course-catalog`,
    name: isAr ? 'دليل الدورات المهنية التطبيقية في كنزين' : 'KNZiN Practical Vocational Course Catalog',
    numberOfItems: courses.length,
    itemListElement: courses.map((course, idx) => {
      const courseTitle = (isAr ? course.title_ar : course.title_en) || course.title_ar || course.title_en;
      const courseDesc =
        (isAr ? course.description_ar : course.description_en) ||
        course.description_ar ||
        course.description_en;
      const priceUsd = ((course.bundle_price_cents ?? 1000) / 100).toFixed(2);
      const courseUrl = `${siteUrl}/${safeLocale}/courses/${course.slug}`;

      return {
        '@type': 'ListItem',
        position: idx + 1,
        url: courseUrl,
        item: {
          '@type': 'Course',
          '@id': `${courseUrl}#course`,
          name: courseTitle,
          description: courseDesc,
          courseCode: course.slug,
          url: courseUrl,
          image: toAbsoluteSiteUrl(course.cover_image_url),
          inLanguage: isAr ? 'ar' : 'en',
          provider: {
            '@type': 'EducationalOrganization',
            '@id': `${siteUrl}/#organization`,
            name: isAr ? 'كنزين (KNZiN)' : 'KNZiN (كنزين)',
            sameAs: siteUrl,
          },
          hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: 'online',
            inLanguage: isAr ? 'ar' : 'en',
          },
          offers: {
            '@type': 'Offer',
            url: courseUrl,
            priceCurrency: 'USD',
            price: priceUsd,
            availability: 'https://schema.org/InStock',
          },
        },
      };
    }),
  };

  const faqNode = {
    '@type': 'FAQPage',
    '@id': `${localeHomeUrl}#faq`,
    inLanguage: isAr ? 'ar' : 'en',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [organizationNode, websiteNode, itemListNode, faqNode],
  };
}

/**
 * Builds the Schema.org JSON-LD @graph for an individual Course Detail page (`/[locale]/courses/[slug]`):
 * - Course + Product with required Google Search Central properties (`name`, `description`, `provider.sameAs`, `courseCode`, `hasCourseInstance`, `teaches`, and USD `Offer`)
 * - BreadcrumbList (Home -> Course)
 */
export function buildCourseJsonLd(locale: string, course: DetailedCourse) {
  const isAr = locale !== 'en';
  const safeLocale = isAr ? 'ar' : 'en';
  const siteUrl = getSiteUrl();
  const courseUrl = `${siteUrl}/${safeLocale}/courses/${course.slug}`;
  const courseTitle = (isAr ? course.title_ar : course.title_en) || course.title_ar || course.title_en;
  const courseDesc =
    (isAr ? course.description_ar : course.description_en) ||
    course.description_ar ||
    course.description_en;
  const priceUsd = ((course.bundle_price_cents ?? 1000) / 100).toFixed(2);
  const partsCount = Array.isArray(course.parts) ? course.parts.length : course.parts_count || 5;

  const courseNode: Record<string, unknown> = {
    '@type': ['Course', 'Product'],
    '@id': `${courseUrl}#course`,
    name: courseTitle,
    description: courseDesc,
    courseCode: course.slug,
    url: courseUrl,
    sku: course.slug,
    image: [toAbsoluteSiteUrl(course.cover_image_url)],
    inLanguage: isAr ? 'ar' : 'en',
    provider: {
      '@type': 'EducationalOrganization',
      '@id': `${siteUrl}/#organization`,
      name: isAr ? 'كنزين (KNZiN)' : 'KNZiN (كنزين)',
      url: siteUrl,
      sameAs: siteUrl,
    },
    brand: {
      '@type': 'Brand',
      name: 'KNZiN',
    },
    numberOfCredits: partsCount,
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      inLanguage: isAr ? 'ar' : 'en',
    },
    offers: {
      '@type': 'Offer',
      url: courseUrl,
      priceCurrency: 'USD',
      price: priceUsd,
      availability: 'https://schema.org/InStock',
      category: 'Vocational Training Course',
      seller: {
        '@id': `${siteUrl}/#organization`,
      },
    },
  };

  if (Array.isArray(course.parts) && course.parts.length > 0) {
    courseNode.teaches = course.parts
      .map((part) => (isAr ? part.title_ar : part.title_en) || part.title_ar || part.title_en)
      .filter(Boolean);

    courseNode.syllabusSections = course.parts.map((part, index) => ({
      '@type': 'Syllabus',
      name:
        (isAr ? part.title_ar : part.title_en) ||
        part.title_ar ||
        part.title_en ||
        `Part ${part.part_number ?? index + 1}`,
      description:
        (isAr ? part.syllabus_ar : part.syllabus_en) ||
        part.syllabus_ar ||
        part.syllabus_en ||
        '',
    }));
  }

  const breadcrumbNode = {
    '@type': 'BreadcrumbList',
    '@id': `${courseUrl}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isAr ? 'الرئيسية — دليل الدورات' : 'Home — Course Catalog',
        item: `${siteUrl}/${safeLocale}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: courseTitle,
        item: courseUrl,
      },
    ],
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [courseNode, breadcrumbNode],
  };
}

/**
 * Builds the Schema.org JSON-LD @graph for the Draws & Raffle Arena (`/[locale]/raffle`).
 */
export function buildDrawsArenaJsonLd(locale: string) {
  const isAr = locale !== 'en';
  const safeLocale = isAr ? 'ar' : 'en';
  const siteUrl = getSiteUrl();
  const raffleUrl = `${siteUrl}/${safeLocale}/raffle`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${raffleUrl}#webpage`,
        url: raffleUrl,
        name: isAr ? 'ساحة السحوبات | كنزين' : 'Draws Arena | KNZiN',
        description: isAr
          ? 'تابع السحوبات المباشرة وسجل الفائزين في منصة كنزين.'
          : 'Follow live draws and verified winners on KNZiN.',
        inLanguage: isAr ? 'ar' : 'en',
        isPartOf: {
          '@id': `${siteUrl}/#website`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${raffleUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: isAr ? 'الرئيسية' : 'Home',
            item: `${siteUrl}/${safeLocale}`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: isAr ? 'ساحة السحوبات' : 'Draws Arena',
            item: raffleUrl,
          },
        ],
      },
    ],
  };
}

/**
 * Safely serializes JSON-LD data for embedding in a <script type="application/ld+json"> tag,
 * escaping "<", ">", and "&" to prevent script-breakout XSS.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

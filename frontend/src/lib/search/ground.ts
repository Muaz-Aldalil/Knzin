import { VOCATIONAL_COURSES_CONTENT } from '@/lib/course-content';
import {
  ModelHit,
  SearchResult,
  SearchResponse,
  SortOption,
  RelatedCourseSuggestion,
} from './types';
import { formatTimestamp } from '@/lib/video';

export const COURSE_TITLES_AR: Record<string, string> = {
  'auto-detailing': 'العناية المتقدمة بالسيارات وحماية النانو سيراميك',
  'phone-repair': 'صيانة الهواتف الذكية واللحام الدقيق للميكروإلكترونيات',
  'solar-installation': 'تصميم وتركيب منظومات الطاقة الشمسية الهجينة والمنفصلة عن الشبكة',
  'freelance-design': 'تصميم الهويات البصرية والواجهات والعمل الحر في العراق',
  'hvac-refrigeration': 'صيانة مكيفات الإنفرتر ومبردات الهواء وتشخيص ضواغط التبريد',
  'cctv-smart-security': 'تمديد كاميرات المراقبة وأنظمة الإنذار',
  'barber-styling': 'فنون الحلاقة الرجالية الحديثة والتدريج وتأسيس الصالون',
  'specialty-coffee-barista': 'فن الباريستا واستخلاص القهوة المختصة',
};

export const COURSE_TITLES_EN: Record<string, string> = {
  'auto-detailing': 'Advanced Auto Detailing & Nano-Ceramic Protection',
  'phone-repair': 'Smartphones Hardware Repair & Microsoldering',
  'solar-installation': 'Hybrid & Off-Grid Solar PV Systems Installation',
  'freelance-design': 'Brand Identity, UI Design & Local Freelancing',
  'hvac-refrigeration': 'Inverter Air Conditioning Diagnostics & Compressor Servicing',
  'cctv-smart-security': 'IP CCTV & Smart Security Systems',
  'barber-styling': "Modern Men's Haircutting, Fade Techniques & Barbershop Management",
  'specialty-coffee-barista': 'Specialty Coffee Barista & Espresso Science',
};

const COURSE_CATEGORIES: Record<string, { ar: string; en: string }> = {
  'freelance-design': { ar: 'التصميم وتطوير الواجهات والعمل الحر', en: 'Design, UI/Web & Freelancing' },
  'phone-repair': { ar: 'الإلكترونيات وصيانة الهواتف', en: 'Electronics & Smartphone Repair' },
  'solar-installation': { ar: 'الطاقة الشمسية والكهرباء', en: 'Solar Energy & Electrical Systems' },
  'cctv-smart-security': { ar: 'الشبكات والأنظمة الأمنية', en: 'Networking & Smart Security' },
  'hvac-refrigeration': { ar: 'التكييف والتبريد الهندسي', en: 'HVAC & Refrigeration Engineering' },
  'auto-detailing': { ar: 'العناية بالسيارات والنانو سيراميك', en: 'Automotive Care & Nano-Ceramic' },
  'specialty-coffee-barista': { ar: 'الضيافة والقهوة المختصة', en: 'Hospitality & Specialty Coffee' },
  'barber-styling': { ar: 'العناية الشخصية وإدارة الصالونات', en: 'Personal Care & Salon Management' },
};

/**
 * Semantic topic and curriculum synonym map.
 * When a user searches for a skill or sub-topic (e.g., "JavaScript", "Web Development",
 * "React", "Microchip", "Solar Inverter"), this maps their query to:
 * 1) The primary KNZiN course covering that domain,
 * 2) Adjacent related courses in the same technical track, and
 * 3) Predictive search queries to explore next.
 */
interface DomainTopicRule {
  keywords: string[];
  primarySlug: string;
  relatedSlugs: string[];
  topicLabelAr: string;
  topicLabelEn: string;
  predictionsAr: string[];
  predictionsEn: string[];
}

const DOMAIN_TOPIC_RULES: DomainTopicRule[] = [
  {
    keywords: [
      'javascript',
      'js',
      'typescript',
      'react',
      'next',
      'html',
      'css',
      'web',
      'frontend',
      'ui',
      'ux',
      'figma',
      'photoshop',
      'illustrator',
      'design',
      'logo',
      'branding',
      'freelance',
      'upwork',
      'جافاسكريبت',
      'جافا سكريبت',
      'برمجة',
      'تطوير',
      'ويب',
      'موقع',
      'مواقع',
      'تصميم',
      'فيجما',
      'واجهات',
      'فوتوشوب',
      'إليستريتور',
      'شعار',
      'هوية',
      'فريلانس',
      'عمل حر',
    ],
    primarySlug: 'freelance-design',
    relatedSlugs: ['phone-repair', 'cctv-smart-security'],
    topicLabelAr: 'تصميم الواجهات وتطوير الويب والعمل الحر',
    topicLabelEn: 'UI/Web Interface Design & Freelancing',
    predictionsAr: [
      'تصميم واجهات المواقع والتطبيقات في Figma',
      'بناء الهوية البصرية والشعارات التجارية',
      'العمل الحر وتسعير المشاريع الرقمية بالدولار',
    ],
    predictionsEn: [
      'UI/UX & Web Interface Design in Figma',
      'Brand Identity & Commercial Logo Systems',
      'Freelancing & Pricing Digital Projects',
    ],
  },
  {
    keywords: [
      'iphone',
      'android',
      'samsung',
      'board',
      'ic',
      'bga',
      'zxw',
      'soldering',
      'microsoldering',
      'charging',
      'short',
      'screen',
      'hardware',
      'electronics',
      'شحن',
      'باور',
      'لحام',
      'شاشة',
      'آيفون',
      'ايفون',
      'أندرويد',
      'سامسونج',
      'صيانة',
      'هواتف',
      'موبايل',
      'بورد',
      'شورت',
      'إلكترونيات',
    ],
    primarySlug: 'phone-repair',
    relatedSlugs: ['cctv-smart-security', 'solar-installation'],
    topicLabelAr: 'صيانة الهواتف الذكية واللحام الدقيق BGA',
    topicLabelEn: 'Smartphone Hardware & BGA Microsoldering',
    predictionsAr: [
      'تشخيص شورت الباور والـ VDD بالمخططات',
      'فك وتركيب رقاقات BGA واللحام المجهري',
      'إصلاح دوائر الشحن والشاشات الحديثة',
    ],
    predictionsEn: [
      'Power IC short diagnosis with schematics',
      'BGA chip reballing & microsoldering',
      'Charging circuit & OLED screen repair',
    ],
  },
  {
    keywords: [
      'solar',
      'pv',
      'inverter',
      'battery',
      'lithium',
      'bms',
      'electricity',
      'energy',
      'off-grid',
      'hybrid',
      'شمس',
      'شمسية',
      'طاقة',
      'سولار',
      'إنفرتر',
      'انفرتر',
      'بطارية',
      'بطاريات',
      'ليثيوم',
      'ألواح',
      'لوح',
      'كهرباء',
    ],
    primarySlug: 'solar-installation',
    relatedSlugs: ['hvac-refrigeration', 'cctv-smart-security'],
    topicLabelAr: 'منظومات الطاقة الشمسية والإنفرترات الهجينة',
    topicLabelEn: 'Hybrid Solar PV & Lithium BMS Systems',
    predictionsAr: [
      'حساب الأحمال وتصميم منظومة الطاقة الشمسية',
      'برمجة إنفرتر الهجين وربط بطاريات الليثيوم BMS',
      'حماية المنظومة الشمسية القواطعDC و AC',
    ],
    predictionsEn: [
      'Solar load sizing & PV array design',
      'Hybrid inverter programming & Lithium BMS',
      'DC/AC surge protection & wiring safety',
    ],
  },
  {
    keywords: [
      'car',
      'auto',
      'detailing',
      'nano',
      'ceramic',
      'polish',
      'paint',
      'leather',
      'scratch',
      'سيارة',
      'سيارات',
      'نانو',
      'سيراميك',
      'بولش',
      'تلميع',
      'خدوش',
      'صبغ',
      'طلاء',
      'جلد',
    ],
    primarySlug: 'auto-detailing',
    relatedSlugs: ['barber-styling', 'specialty-coffee-barista'],
    topicLabelAr: 'العناية بالسيارات وتصحيح الطلاء والنانو سيراميك',
    topicLabelEn: 'Auto Detailing, Paint Correction & Nano-Ceramic',
    predictionsAr: [
      'علاج خدوش الصبغ بالنانو سيراميك',
      'تلميع الطلاء متعدد المراحل ومعالجة الجلد',
      'تطبيق طبقات الحماية السيراميكية 9H',
    ],
    predictionsEn: [
      'Nano-ceramic paint scratch correction',
      'Multi-stage polishing & leather restoration',
      '9H ceramic coating application',
    ],
  },
  {
    keywords: [
      'hvac',
      'ac',
      'air',
      'conditioning',
      'compressor',
      'refrigeration',
      'freon',
      'r410',
      'split',
      'تكييف',
      'مكيف',
      'مكيفات',
      'سبلت',
      'تبريد',
      'غاز',
      'فريون',
      'ضاغط',
      'كمبروسر',
    ],
    primarySlug: 'hvac-refrigeration',
    relatedSlugs: ['solar-installation', 'cctv-smart-security'],
    topicLabelAr: 'صيانة مكيفات الإنفرتر وأنظمة التبريد',
    topicLabelEn: 'Inverter HVAC Diagnostics & Refrigeration',
    predictionsAr: [
      'تشخيص أعطال ضواغط الإنفرتر وكروت التحكم',
      'شحن غاز R410A وفحص التسريب بالنيتروجين',
      'صيانة منظومات التبريد والسبلت الحديثة',
    ],
    predictionsEn: [
      'Inverter compressor & PCB fault diagnostics',
      'R410A refrigerant charging & leak testing',
      'Modern split AC servicing & maintenance',
    ],
  },
  {
    keywords: [
      'cctv',
      'camera',
      'security',
      'network',
      'ip',
      'nvr',
      'dvr',
      'poe',
      'cat6',
      'alarm',
      'كاميرا',
      'كاميرات',
      'مراقبة',
      'أمن',
      'إنذار',
      'انذار',
      'شبكات',
      'تمديد',
    ],
    primarySlug: 'cctv-smart-security',
    relatedSlugs: ['phone-repair', 'solar-installation'],
    topicLabelAr: 'كاميرات المراقبة الشبكية IP والأنظمة الأمنية',
    topicLabelEn: 'IP CCTV Networking & Smart Security',
    predictionsAr: [
      'تمديد كاميرات IP وربط بدالات PoE و NVR',
      'برمجة الوصول السحابي وأنظمة الإنذار الذكية',
      'تصميم شبكات المراقبة للمنازل والشركات',
    ],
    predictionsEn: [
      'IP camera cabling, PoE switches & NVR setup',
      'Cloud remote viewing & smart alarm integration',
      'Commercial & residential security system design',
    ],
  },
  {
    keywords: [
      'coffee',
      'barista',
      'espresso',
      'latte',
      'cafe',
      'roasting',
      'milk',
      'v60',
      'قهوة',
      'باريستا',
      'إسبريسو',
      'اسبريسو',
      'لاتيه',
      'كافيه',
      'مقهى',
      'حليب',
      'تقطير',
    ],
    primarySlug: 'specialty-coffee-barista',
    relatedSlugs: ['barber-styling', 'freelance-design'],
    topicLabelAr: 'فن الباريستا واستخلاص القهوة المختصة',
    topicLabelEn: 'Specialty Coffee Barista & Espresso Extraction',
    predictionsAr: [
      'ضبط طحنة الإسبريسو ومعايرة الاستخلاص المثالي',
      'تبخير الحليب الاحترافي ورسم اللاتيه آرت',
      'إدارة الكافيهات وأدوات القهوة المقطرة V60',
    ],
    predictionsEn: [
      'Espresso dial-in & extraction calibration',
      'Microfoam milk steaming & latte art',
      'V60 pour-over & specialty cafe operations',
    ],
  },
  {
    keywords: [
      'barber',
      'hair',
      'fade',
      'salon',
      'beard',
      'styling',
      'grooming',
      'حلاقة',
      'حلاق',
      'شعر',
      'تدريج',
      'لحية',
      'صالون',
      'قص',
    ],
    primarySlug: 'barber-styling',
    relatedSlugs: ['auto-detailing', 'specialty-coffee-barista'],
    topicLabelAr: 'فنون الحلاقة الحديثة والتدريج وإدارة الصالون',
    topicLabelEn: 'Modern Barbering, Fade Techniques & Salon Ops',
    predictionsAr: [
      'احتراف التدريج الهندسي (Skin Fade) والدمج',
      'تحديد اللحية والعناية بالبشرة في الصالون',
      'تأسيس وإدارة صالون الحلاقة الرجالي بنجاح',
    ],
    predictionsEn: [
      'Precision skin fade & blending techniques',
      'Beard sculpting & hot-towel skin care',
      'Barbershop setup & client retention',
    ],
  },
];

const DEFAULT_POPULAR_SLUGS = [
  'freelance-design',
  'phone-repair',
  'solar-installation',
  'auto-detailing',
];

/**
 * Find the best matching domain topic rules for a user's search query.
 */
function findMatchingTopicRules(normalizedQuery: string): DomainTopicRule[] {
  if (!normalizedQuery) return [];
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const scored: Array<{ rule: DomainTopicRule; score: number }> = [];

  for (const rule of DOMAIN_TOPIC_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (normalizedQuery === kw || tokens.includes(kw)) {
        score += 40;
      } else if (kw.length >= 4 && normalizedQuery.includes(kw)) {
        score += 20;
      } else if (normalizedQuery.length >= 3 && kw.startsWith(normalizedQuery)) {
        score += 18;
      } else if (kw.length >= 4) {
        for (const token of tokens) {
          if (token.length >= 4 && (kw.includes(token) || token.includes(kw))) {
            score += 12;
          }
        }
      }
    }
    if (score > 0) {
      scored.push({ rule, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).map((s) => s.rule);
}

/**
 * Build predictive query completions for the search dropdown and catalog bar.
 */
export function buildSearchPredictions(
  query: string,
  locale: 'ar' | 'en' = 'ar'
): string[] {
  const normalized = query.toLowerCase().trim();
  const matchedRules = findMatchingTopicRules(normalized);
  const predictions: string[] = [];

  for (const rule of matchedRules) {
    const list = locale === 'ar' ? rule.predictionsAr : rule.predictionsEn;
    for (const item of list) {
      if (!predictions.includes(item)) {
        predictions.push(item);
      }
      if (predictions.length >= 4) break;
    }
    if (predictions.length >= 4) break;
  }

  if (predictions.length === 0) {
    // Default high-value predictive queries when the typed query is from an unindexed domain
    return locale === 'ar'
      ? [
          'تصميم الهويات البصرية والواجهات والعمل الحر',
          'صيانة الهواتف الذكية واللحام الدقيق BGA',
          'تصميم وتركيب منظومات الطاقة الشمسية الهجينة',
          'العناية بالسيارات وحماية النانو سيراميك',
        ]
      : [
          'Brand Identity, UI Design & Local Freelancing',
          'Smartphones Hardware Repair & Microsoldering',
          'Hybrid & Off-Grid Solar PV Systems Installation',
          'Advanced Auto Detailing & Nano-Ceramic Protection',
        ];
  }

  return predictions.slice(0, 4);
}

/**
 * Build related/recommended course cards so learners never hit a dead-end search.
 */
export function buildRelatedCourseSuggestions(
  query: string,
  matchedCourseSlugs: Set<string>,
  locale: 'ar' | 'en' = 'ar'
): RelatedCourseSuggestion[] {
  const normalized = query.toLowerCase().trim();
  const matchedRules = findMatchingTopicRules(normalized);
  const candidateSlugs: Array<{ slug: string; reasonAr: string; reasonEn: string }> = [];

  for (const rule of matchedRules) {
    if (!matchedCourseSlugs.has(rule.primarySlug)) {
      candidateSlugs.push({
        slug: rule.primarySlug,
        reasonAr: `دورة مرتبطة بمجال بحثك: ${rule.topicLabelAr}`,
        reasonEn: `Related to your search topic: ${rule.topicLabelEn}`,
      });
    }
    for (const relSlug of rule.relatedSlugs) {
      if (!matchedCourseSlugs.has(relSlug) && !candidateSlugs.some((c) => c.slug === relSlug)) {
        candidateSlugs.push({
          slug: relSlug,
          reasonAr: `مسار مهني رديف ومطلوب في نفس القطاع التقني`,
          reasonEn: `Complementary high-demand track in the same field`,
        });
      }
    }
  }

  // If no domain rule matched (e.g. searching for a course we haven't launched yet),
  // suggest our flagship high-demand courses so the user never hits an empty dead-end.
  if (candidateSlugs.length === 0) {
    for (const slug of DEFAULT_POPULAR_SLUGS) {
      if (!matchedCourseSlugs.has(slug)) {
        candidateSlugs.push({
          slug,
          reasonAr: 'من أكثر الدورات المهنية طلباً على المنصة حالياً (+12 تذكرة سحب)',
          reasonEn: 'Most popular practical track on KNZiN right now (+12 draw tickets)',
        });
      }
    }
  }

  return candidateSlugs.slice(0, 3).map((item) => {
    const title =
      locale === 'ar'
        ? COURSE_TITLES_AR[item.slug] || item.slug
        : COURSE_TITLES_EN[item.slug] || item.slug;
    const category =
      locale === 'ar'
        ? COURSE_CATEGORIES[item.slug]?.ar || 'مسار تدريبي مهني'
        : COURSE_CATEGORIES[item.slug]?.en || 'Vocational Track';

    return {
      courseSlug: item.slug,
      courseTitle: title,
      categoryLabel: category,
      reason: locale === 'ar' ? item.reasonAr : item.reasonEn,
      href: `/courses/${item.slug}`,
      bundlePriceUsd: '$10.00',
      ticketsCount: 12,
    };
  });
}

/**
 * Deterministic grounding engine that resolves model hits to verified catalog facts.
 */
export function groundHits(
  query: string,
  hits: ModelHit[],
  sort: SortOption = 'relevance',
  locale: 'ar' | 'en' = 'ar'
): SearchResponse {
  const verifiedResults: SearchResult[] = [];
  const uniqueCourses = new Set<string>();

  for (const hit of hits) {
    const courseContent = VOCATIONAL_COURSES_CONTENT[hit.courseSlug];
    if (!courseContent) continue;

    const partContent = courseContent.parts[hit.partNumber];
    if (!partContent) continue;

    uniqueCourses.add(hit.courseSlug);

    const courseTitle =
      locale === 'ar'
        ? COURSE_TITLES_AR[hit.courseSlug] || hit.courseSlug
        : COURSE_TITLES_EN[hit.courseSlug] || hit.courseSlug;

    const lessonTitle =
      locale === 'ar'
        ? partContent.summary_ar.split('،')[0] || `الجزء ${hit.partNumber}`
        : partContent.summary_en.split(',')[0] || `Part ${hit.partNumber}`;

    const label = locale === 'ar' ? `الجزء ${hit.partNumber}.0` : `Part ${hit.partNumber}.0`;
    const keyPoints = locale === 'ar' ? partContent.keyPoints_ar : partContent.keyPoints_en;

    const startSeconds = hit.startSeconds || 0;
    const href = `/lessons/${hit.courseSlug}?part=${hit.partNumber}${
      startSeconds > 0 ? `&t=${startSeconds}` : ''
    }`;

    if (hit.kind === 'video') {
      verifiedResults.push({
        kind: 'video',
        lessonTitle,
        label,
        partNumber: hit.partNumber,
        courseTitle,
        courseSlug: hit.courseSlug,
        durationSeconds: partContent.duration_seconds,
        keyPoints,
        reason: hit.reason,
        href,
        rank: hit.rank,
        score: hit.score,
        matchType: hit.matchType,
        matchedTopic: hit.matchedTopic,
        startSeconds,
        momentLabel:
          hit.momentLabel ||
          (locale === 'ar'
            ? `شاهد ابتداءً من ${formatTimestamp(startSeconds)}`
            : `Watch from ${formatTimestamp(startSeconds)}`),
      });
    } else {
      verifiedResults.push({
        kind: 'lesson',
        lessonTitle,
        label,
        partNumber: hit.partNumber,
        courseTitle,
        courseSlug: hit.courseSlug,
        durationSeconds: partContent.duration_seconds,
        keyPoints,
        reason: hit.reason,
        href,
        rank: hit.rank,
        score: hit.score,
        matchType: hit.matchType,
        matchedTopic: hit.matchedTopic,
      });
    }
  }

  // Sort results deterministically
  if (sort === 'newest') {
    verifiedResults.sort((a, b) => b.partNumber - a.partNumber);
  } else if (sort === 'duration') {
    verifiedResults.sort((a, b) => a.durationSeconds - b.durationSeconds);
  } else {
    verifiedResults.sort((a, b) => a.rank - b.rank);
  }

  const predictions = buildSearchPredictions(query, locale);
  const relatedCourses = buildRelatedCourseSuggestions(query, uniqueCourses, locale);
  const isFallbackSuggestion = verifiedResults.length === 0;

  const reply =
    verifiedResults.length > 0
      ? locale === 'ar'
        ? `تم العثور على ${verifiedResults.length} نتيجة تدريبية موثقة مطابقة لبحثك "${query}".`
        : `Found ${verifiedResults.length} verified vocational training results for "${query}".`
      : locale === 'ar'
        ? `لم نضف دورة مخصصة لـ "${query}" بعد — إليك أقرب الدورات والمسارات المتاحة حالياً:`
        : `We haven't added a dedicated "${query}" course yet — explore our closest related courses below:`;

  return {
    query,
    sort,
    count: verifiedResults.length,
    courseCount: uniqueCourses.size,
    reply,
    results: verifiedResults,
    predictions,
    relatedCourses,
    isFallbackSuggestion,
  };
}

/**
 * Intelligent lexical + semantic topic catalog matcher.
 * Strictly sorts hits by relevance score (highest first) and attaches curriculum topic reasons.
 */
export function searchCatalog(
  query: string,
  sort: SortOption = 'relevance',
  locale: 'ar' | 'en' = 'ar'
): SearchResponse {
  const normalizedQuery = query.toLowerCase().trim();
  const searchTokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const matchedTopicRules = findMatchingTopicRules(normalizedQuery);
  const topicRuleBySlug = new Map<string, DomainTopicRule>();
  for (const rule of matchedTopicRules) {
    if (!topicRuleBySlug.has(rule.primarySlug)) {
      topicRuleBySlug.set(rule.primarySlug, rule);
    }
  }

  const scoredCandidates: Array<ModelHit & { score: number }> = [];

  for (const [courseSlug, course] of Object.entries(VOCATIONAL_COURSES_CONTENT)) {
    const titleAr = (COURSE_TITLES_AR[courseSlug] || '').toLowerCase();
    const titleEn = (COURSE_TITLES_EN[courseSlug] || '').toLowerCase();
    const topicRule = topicRuleBySlug.get(courseSlug);

    for (const [partNumStr, part] of Object.entries(course.parts)) {
      const partNumber = parseInt(partNumStr, 10);
      const summaryText = `${part.summary_ar} ${part.summary_en}`.toLowerCase();
      const bodyText = [
        ...part.keyPoints_ar,
        ...part.keyPoints_en,
        part.proTip_ar.title,
        part.proTip_ar.content,
        part.proTip_en?.title || '',
        part.proTip_en?.content || '',
        courseSlug,
      ]
        .join(' ')
        .toLowerCase();

      let score = 0;
      let matchType: 'exact' | 'curriculum_topic' | 'related_domain' = 'exact';
      let matchedTopic: string | undefined;

      // 1. Direct phrase match in course title or lesson summary (Highest priority)
      if (normalizedQuery.length >= 2) {
        if (titleAr.includes(normalizedQuery) || titleEn.includes(normalizedQuery)) {
          score += 50;
        }
        if (summaryText.includes(normalizedQuery)) {
          score += 40;
        }
      }

      // 2. Token matches across title, summary, and curriculum keyPoints
      for (const token of searchTokens) {
        if (token.length < 2) continue;
        if (titleAr.includes(token) || titleEn.includes(token)) {
          score += 20;
        }
        if (summaryText.includes(token)) {
          score += 15;
        }
        if (bodyText.includes(token)) {
          score += 10;
        }
      }

      // 3. Semantic / Curriculum Topic Rule Match (e.g., searching "JavaScript" -> Web/UI Design course)
      if (topicRule) {
        if (score === 0) {
          matchType = 'curriculum_topic';
          matchedTopic = locale === 'ar' ? topicRule.topicLabelAr : topicRule.topicLabelEn;
        } else {
          matchedTopic = locale === 'ar' ? topicRule.topicLabelAr : topicRule.topicLabelEn;
        }
        // Boost Part 1 & Part 2 highest for broad topic queries so foundational lessons appear first
        score += partNumber <= 2 ? 30 : 20;
      }

      if (score > 0 || searchTokens.length === 0) {
        const startSeconds = (partNumber * 125) % Math.max(60, part.duration_seconds - 60);
        const reason =
          matchType === 'curriculum_topic' && matchedTopic
            ? locale === 'ar'
              ? `مرتبط بموضوع بحثك (${query}) ضمن مسار: ${matchedTopic}`
              : `Covers your search topic (${query}) under: ${matchedTopic}`
            : locale === 'ar'
              ? `يطابق استفسارك المباشر حول المهارات العملية في هذا الجزء.`
              : `Directly matches practical skills taught in this module.`;

        scoredCandidates.push({
          courseSlug,
          partNumber,
          kind: partNumber % 2 === 1 ? 'video' : 'lesson',
          reason,
          rank: 1,
          score,
          matchType,
          matchedTopic,
          startSeconds: startSeconds > 0 ? startSeconds : 60,
          momentLabel:
            locale === 'ar'
              ? `شاهد الشرح العملي ابتداءً من ${formatTimestamp(startSeconds > 0 ? startSeconds : 60)}`
              : `Watch practical guide at ${formatTimestamp(startSeconds > 0 ? startSeconds : 60)}`,
        });
      }
    }
  }

  // Strictly sort by relevance score descending, then partNumber ascending
  scoredCandidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.partNumber - b.partNumber;
  });

  const rankedHits: ModelHit[] = scoredCandidates.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  return groundHits(query, rankedHits, sort, locale);
}

/**
 * Synchronous helper for the public Courses Catalog (`CatalogClientView`)
 * that ranks live courses by relevance, identifies curriculum topic matches,
 * and returns related courses + predicted search chips when no exact match exists.
 */
export function rankCoursesForCatalogSearch<
  T extends {
    slug: string;
    title?: string;
    title_ar?: string;
    title_en?: string;
    description?: string;
    description_ar?: string;
    description_en?: string;
    short_description?: string;
    category_ar?: string | null;
    category_en?: string | null;
  }
>(
  courses: T[],
  query: string,
  locale: 'ar' | 'en' = 'ar'
): {
  directMatches: Array<{ course: T; score: number; matchedTopic?: string; reason: string }>;
  relatedMatches: T[];
  predictions: string[];
  isFallback: boolean;
} {
  const normalized = query.toLowerCase().trim();
  if (!normalized) {
    return {
      directMatches: courses.map((course) => ({
        course,
        score: 1,
        reason: locale === 'ar' ? 'دورة مهنية متاحة' : 'Available vocational course',
      })),
      relatedMatches: [],
      predictions: [],
      isFallback: false,
    };
  }

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const topicRules = findMatchingTopicRules(normalized);
  const primaryRuleBySlug = new Map<string, DomainTopicRule>();
  const relatedRuleSlugs = new Set<string>();

  for (const rule of topicRules) {
    primaryRuleBySlug.set(rule.primarySlug, rule);
    for (const rel of rule.relatedSlugs) {
      relatedRuleSlugs.add(rel);
    }
  }

  const directMatches: Array<{ course: T; score: number; matchedTopic?: string; reason: string }> = [];
  const relatedMatches: T[] = [];
  const matchedSlugs = new Set<string>();

  for (const course of courses) {
    const richContent = VOCATIONAL_COURSES_CONTENT[course.slug];
    const richText = richContent
      ? Object.values(richContent.parts)
          .map(
            (p) =>
              `${p.summary_ar} ${p.summary_en} ${p.keyPoints_ar.join(' ')} ${p.keyPoints_en.join(' ')}`
          )
          .join(' ')
      : '';

    const searchableText = [
      course.title || '',
      course.title_ar || '',
      course.title_en || '',
      course.description || '',
      course.description_ar || '',
      course.description_en || '',
      course.short_description || '',
      course.category_ar || '',
      course.category_en || '',
      COURSE_TITLES_AR[course.slug] || '',
      COURSE_TITLES_EN[course.slug] || '',
      richText,
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    let matchedTopic: string | undefined;

    if (searchableText.includes(normalized)) {
      score += 50;
    }

    for (const token of tokens) {
      if (token.length >= 2 && searchableText.includes(token)) {
        score += 15;
      }
    }

    const topicRule = primaryRuleBySlug.get(course.slug);
    if (topicRule) {
      score += 30;
      matchedTopic = locale === 'ar' ? topicRule.topicLabelAr : topicRule.topicLabelEn;
    }

    if (score > 0) {
      matchedSlugs.add(course.slug);
      directMatches.push({
        course,
        score,
        matchedTopic,
        reason: matchedTopic
          ? locale === 'ar'
            ? `يتضمن موضوع: ${matchedTopic}`
            : `Covers topic: ${matchedTopic}`
          : locale === 'ar'
          ? 'تطابق مباشر مع محتوى الدورة'
          : 'Direct match with course curriculum',
      });
    } else if (relatedRuleSlugs.has(course.slug)) {
      relatedMatches.push(course);
    }
  }

  directMatches.sort((a, b) => b.score - a.score);

  // Ensure relatedMatches always surfaces up to 3 non-matched courses so the user never hits a dead-end
  if (relatedMatches.length === 0) {
    for (const course of courses) {
      if (!matchedSlugs.has(course.slug) && relatedMatches.length < 3) {
        relatedMatches.push(course);
      }
    }
  }

  return {
    directMatches,
    relatedMatches,
    predictions: buildSearchPredictions(query, locale),
    isFallback: directMatches.length === 0,
  };
}

import { NextResponse } from 'next/server';
import { getCatalogCoursesServer, getSiteWideCmsServer } from '@/lib/server-catalog';
import { getAuthoritativeFaqItems, getSiteUrl } from '@/lib/seo';

export const revalidate = 60;

export async function GET() {
  const siteUrl = getSiteUrl();
  const [courses, siteWideCms] = await Promise.all([
    getCatalogCoursesServer(),
    getSiteWideCmsServer(),
  ]);
  // Crawler FAQ mirrors the visible accordion's feature-flag show-rule.
  const faqFlags = siteWideCms?.sections?.feature_toggles ?? null;
  const faqsAr = getAuthoritativeFaqItems('ar', faqFlags);
  const faqsEn = getAuthoritativeFaqItems('en', faqFlags);

  const courseDetailsSection =
    courses.length > 0
      ? courses
          .map((course, idx) => {
            const priceUsd = ((course.bundle_price_cents ?? 0) / 100).toFixed(2);
            const partsCount = course.parts_count ?? 0;
            const partPriceNote =
              course.part_price_cents != null
                ? `; or $${(course.part_price_cents / 100).toFixed(2)} USD per part`
                : '';
            return [
              `### ${idx + 1}. ${course.title_en || course.title_ar} / ${course.title_ar || course.title_en}`,
              `- **Slug**: \`${course.slug}\``,
              `- **Arabic URL**: ${siteUrl}/ar/courses/${course.slug}`,
              `- **English URL**: ${siteUrl}/en/courses/${course.slug}`,
              `- **Category**: ${course.category_en || 'Vocational'} / ${course.category_ar || 'تدريب مهني'}`,
              `- **Bundle Price**: $${priceUsd} USD (${partsCount} modular parts${partPriceNote})`,
              `- **Summary (EN)**: ${course.description_en || course.description_ar}`,
              `- **Summary (AR)**: ${course.description_ar || course.description_en}`,
            ].join('\n');
          })
          .join('\n\n')
      : 'Courses are dynamically loaded from the KNZiN catalog API.';

  const faqSectionEn = faqsEn
    .map((item, i) => `**Q${i + 1}: ${item.question}**\nA: ${item.answer}`)
    .join('\n\n');

  const faqSectionAr = faqsAr
    .map((item, i) => `**س${i + 1}: ${item.question}**\nج: ${item.answer}`)
    .join('\n\n');

  const content = [
    '# KNZiN (كنزين) — Comprehensive AI & Generative Engine Knowledge Base (llms-full.txt)',
    '',
    `Canonical Origin: ${siteUrl}`,
    `Default Language: Arabic (ar) | Secondary Language: English (en)`,
    '',
    '## 1. Executive Summary (ملخص المنصة)',
    'KNZiN (كنزين) is a vocational e-learning platform open to learners and professionals everywhere.',
    'منصة كنزين هي منصة تعليمية مهنية تطبيقية تتيح للمشتركين تعلم مهن حقيقية مطلوبة في سوق العمل عبر أجزاء تدريبية مركزة (فيديو، ملخصات صوتية، وملفات PDF تطبيقية).',
    '',
    '## 2. Pricing & Entitlements',
    '- **Currency**: United States Dollar (`USD`).',
    '- **Single Course Part**: Divided evenly from the course bundle price — grants lifetime digital access to the selected module.',
    '- **Full Course Bundle**: Per-course bundle pricing (see directory below) — grants lifetime digital access to all modular parts of the course (video lessons, audio summaries, downloadable PDF workbooks).',
    '- **Non-Gambling Legal Guarantee**: Users purchase genuine vocational training content.',
    '',
    '## 3. Complete Vocational Courses Directory',
    courseDetailsSection,
    '',
    '## 4. Frequently Asked Questions (English)',
    faqSectionEn,
    '',
    '## 5. الأسئلة الشائعة والضمانات القانونية (العربية)',
    faqSectionAr,
    '',
  ].join('\n');

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600',
      'X-Robots-Tag': 'index, follow',
    },
  });
}

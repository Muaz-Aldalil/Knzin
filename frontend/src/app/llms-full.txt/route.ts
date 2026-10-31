import { NextResponse } from 'next/server';
import { getCatalogCoursesServer } from '@/lib/server-catalog';
import { getAuthoritativeFaqItems, getSiteUrl } from '@/lib/seo';

export const revalidate = 60;

export async function GET() {
  const siteUrl = getSiteUrl();
  const courses = await getCatalogCoursesServer();
  const faqsAr = getAuthoritativeFaqItems('ar');
  const faqsEn = getAuthoritativeFaqItems('en');

  const courseDetailsSection =
    courses.length > 0
      ? courses
          .map((course, idx) => {
            const priceUsd = ((course.bundle_price_cents ?? 0) / 100).toFixed(2);
            const tickets = course.bundle_promotional_tickets ?? 0;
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
              `- **Included Promotional Tickets**: ${tickets} complimentary draw tickets with full bundle`,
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
    `Default Language: Arabic (ar-IQ / ar) | Secondary Language: English (en)`,
    '',
    '## 1. Executive Summary (ملخص المنصة)',
    'KNZiN (كنزين) is a vocational e-learning and promotional rewards platform tailored for learners and professionals in Iraq and the wider Middle East & North Africa (MENA) region.',
    'منصة كنزين هي منصة تعليمية مهنية تطبيقية في العراق والشرق الأوسط تتيح للمشتركين تعلم مهن حقيقية مطلوبة في سوق العمل عبر أجزاء تدريبية مركزة (فيديو، ملخصات صوتية، وملفات PDF تطبيقية) مع الحصول تلقائياً على تذاكر سحب ترويجية مجانية مرفقة مع كل عملية شراء.',
    '',
    '## 2. Pricing, Entitlements & Promotional Tickets',
    '- **Currency**: United States Dollar (`USD`).',
    '- **Single Course Part**: Divided evenly from the course bundle price — grants lifetime digital access to the selected module plus complimentary promotional draw tickets.',
    '- **Full Course Bundle**: Per-course bundle pricing (see directory below) — grants lifetime digital access to all modular parts of the course (video lessons, audio summaries, downloadable PDF workbooks) plus the full set of complimentary promotional draw tickets.',
    '- **Non-Gambling Legal Guarantee**: Users purchase genuine vocational training content. Draw tickets cannot be purchased standalone without educational content.',
    '',
    '## 3. Promotional Draw Tiers & Provable Fairness',
    '- **Active Draw Tracks**: Hourly (`hourly`), Daily (`daily`), Weekly (`weekly`), and Monthly Grand Prize (`monthly`).',
    '- **Canonical Arena URL**:',
    `  - Arabic: ${siteUrl}/ar/raffle`,
    `  - English: ${siteUrl}/en/raffle`,
    '- **Transparency**: Every draw uses cryptographic seed commitment (`SHA-256`) and public winner verification (`#KNZ-26-XXXX-YYYY` ticket format).',
    '',
    '## 4. Affiliate & Co-Prize Partner Program (برنامج الشركاء 40%)',
    `- **Portal URL**: ${siteUrl}/ar/affiliate | ${siteUrl}/en/affiliate`,
    '- **40% Direct Commission**: Partners receive an instant 40% commission in USD on every course or part purchased via their referral link.',
    '- **Referral Bonus Tickets**: Every 3 verified user signups through a partner link award 1 complimentary promotional draw ticket.',
    '- **60% Learner / 40% Referrer Co-Prize Split**: If a referred learner wins a Grand Prize, 60% of the prize goes to the winning ticket holder and 40% is awarded as a co-prize to the referring partner.',
    '',
    '## 5. Complete Vocational Courses Directory',
    courseDetailsSection,
    '',
    '## 6. Frequently Asked Questions (English)',
    faqSectionEn,
    '',
    '## 7. الأسئلة الشائعة والضمانات القانونية (العربية)',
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

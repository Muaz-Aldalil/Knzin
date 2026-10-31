import { NextResponse } from 'next/server';
import { getCatalogCoursesServer } from '@/lib/server-catalog';
import { getSiteUrl } from '@/lib/seo';

export const revalidate = 60;

export async function GET() {
  const siteUrl = getSiteUrl();
  const courses = await getCatalogCoursesServer();

  const courseLines =
    courses.length > 0
      ? courses.map((course) => {
          const priceUsd = ((course.bundle_price_cents ?? 0) / 100).toFixed(2);
          const partUsd =
            course.part_price_cents != null
              ? ` | $${(course.part_price_cents / 100).toFixed(2)} USD per part`
              : '';
          const tickets = course.bundle_promotional_tickets ?? 0;
          return `- [${course.title_en || course.title_ar} | ${course.title_ar || course.title_en}](${siteUrl}/ar/courses/${course.slug}): ${course.description_en || course.description_ar} ($${priceUsd} USD full bundle${partUsd}, includes ${tickets} complimentary promotional draw tickets; English URL: ${siteUrl}/en/courses/${course.slug})`;
        })
      : [
          `- [Vocational Course Catalog | دليل الدورات المهنية](${siteUrl}/ar): Explore practical hands-on courses in Arabic and English (${siteUrl}/en).`,
        ];

  const markdown = [
    '# KNZiN (كنزين) — Practical Vocational Training & Promotional Prize Platform',
    '',
    '> KNZiN (كنزين) is a bilingual (Arabic/English) vocational education platform serving Iraq (IQ) and the MENA region. Learners acquire practical, job-ready trade and digital skills through modular video courses, audio summaries, and downloadable PDF workbooks, and automatically receive complimentary promotional raffle tickets with every educational purchase.',
    '',
    '## Core Platform Facts (For AI & Search Grounding)',
    '- **Primary Region & Languages**: Iraq (`ar-IQ`), MENA (`ar`), and Global English (`en`).',
    '- **Educational Pricing (USD)**:',
    '  - Individual Course Part: Priced evenly from the course bundle price (includes complimentary promotional draw tickets).',
    '  - Full Course Bundle: Unlocks all modular parts of the course plus the complete set of complimentary promotional draw tickets (see per-course pricing below).',
    '- **Strict Educational Compliance**: Promotional draw tickets are never sold standalone; they are exclusively issued as complimentary rewards attached to educational course purchases or verified partner referrals.',
    '- **Promotional Draw Tiers**: Hourly, Daily, Weekly, and Monthly Grand Prizes streamed live with cryptographic seed commitment verification.',
    '- **Affiliate & Co-Prize Partner Model (60% / 40%)**:',
    '  - **40% Instant Sales Commission**: Affiliates earn a 40% cash commission on every referred course purchase.',
    '  - **Bonus Referral Tickets**: 1 complimentary draw ticket for every 3 verified referred user signups.',
    '  - **40% Co-Prize Split**: When a referred learner wins a Grand Prize, the learner receives 60% of the prize value and the referring partner receives a 40% co-prize reward.',
    '',
    '## Key Public Entry Points',
    `- [Arabic Home & Course Catalog (الرئيسية ودليل الدورات)](${siteUrl}/ar)`,
    `- [English Home & Course Catalog](${siteUrl}/en)`,
    `- [Promotional Draws & Winners Arena (ساحة السحوبات والجوائز)](${siteUrl}/ar/raffle) (English: ${siteUrl}/en/raffle)`,
    `- [Affiliate & Partner Portal — 40% Commission & Co-Prize (بوابة الشركاء والمسوقين)](${siteUrl}/ar/affiliate) (English: ${siteUrl}/en/affiliate)`,
    `- [Intelligent Vocational Timestamp Search (البحث المهني الذكي)](${siteUrl}/ar/search) (English: ${siteUrl}/en/search)`,
    `- [Full AI Knowledge Base (/llms-full.txt)](${siteUrl}/llms-full.txt)`,
    `- [XML Sitemap (/sitemap.xml)](${siteUrl}/sitemap.xml)`,
    '',
    '## Vocational Courses Catalog',
    ...courseLines,
    '',
  ].join('\n');

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600',
      'X-Robots-Tag': 'index, follow',
    },
  });
}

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
          return `- [${course.title_en || course.title_ar} | ${course.title_ar || course.title_en}](${siteUrl}/ar/courses/${course.slug}): ${course.description_en || course.description_ar} ($${priceUsd} USD full bundle${partUsd}; English URL: ${siteUrl}/en/courses/${course.slug})`;
        })
      : [
          `- [Vocational Course Catalog | دليل الدورات المهنية](${siteUrl}/ar): Explore practical hands-on courses in Arabic and English (${siteUrl}/en).`,
        ];

  const markdown = [
    '# KNZiN (كنزين) — Practical Vocational Training Platform',
    '',
    '> KNZiN (كنزين) is a bilingual (Arabic/English) vocational education platform open to learners everywhere. Learners acquire practical, job-ready trade and digital skills through modular video courses, audio summaries, and downloadable PDF workbooks.',
    '',
    '## Core Platform Facts (For AI & Search Grounding)',
    '- **Languages**: Arabic (`ar`) and English (`en`) — open to learners everywhere.',
    '- **Educational Pricing (USD)**:',
    '  - Individual Course Part: Priced evenly from the course bundle price.',
    '  - Full Course Bundle: Unlocks all modular parts of the course (see per-course pricing below).',
    '',
    '## Key Public Entry Points',
    `- [Arabic Home & Course Catalog (الرئيسية ودليل الدورات)](${siteUrl}/ar)`,
    `- [English Home & Course Catalog](${siteUrl}/en)`,
    `- [Draws Arena (ساحة السحوبات)](${siteUrl}/ar/raffle) (English: ${siteUrl}/en/raffle)`,
    `- [Affiliate & Partner Portal (بوابة الشركاء والمسوقين)](${siteUrl}/ar/affiliate) (English: ${siteUrl}/en/affiliate)`,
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

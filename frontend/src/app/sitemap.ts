import type { MetadataRoute } from 'next';
import { getCatalogCoursesServer } from '@/lib/server-catalog';
import { buildLanguageAlternates, getSiteUrl } from '@/lib/seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: Array<{
    pathname: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { pathname: '', changeFrequency: 'daily', priority: 1.0 },
    { pathname: '/raffle', changeFrequency: 'hourly', priority: 0.9 },
    { pathname: '/affiliate', changeFrequency: 'weekly', priority: 0.8 },
    { pathname: '/search', changeFrequency: 'weekly', priority: 0.7 },
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const route of staticRoutes) {
    for (const locale of ['ar', 'en'] as const) {
      const alternates = buildLanguageAlternates(locale, route.pathname);
      entries.push({
        url: `${siteUrl}/${locale}${route.pathname}`,
        lastModified: now,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates: {
          languages: alternates.languages,
        },
      });
    }
  }

  const courses = await getCatalogCoursesServer();

  for (const course of courses) {
    if (!course?.slug) continue;
    const coursePath = `/courses/${course.slug}`;

    for (const locale of ['ar', 'en'] as const) {
      const alternates = buildLanguageAlternates(locale, coursePath);
      entries.push({
        url: `${siteUrl}/${locale}${coursePath}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.9,
        alternates: {
          languages: alternates.languages,
        },
      });
    }
  }

  return entries;
}

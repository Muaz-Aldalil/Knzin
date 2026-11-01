import type { Metadata } from 'next';
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query';
import { setRequestLocale } from 'next-intl/server';
import {
  getActiveDrawsServer,
  getCatalogCoursesServer,
  getConcludedDrawsServer,
  getSiteWideCmsServer,
} from '@/lib/server-catalog';
import CatalogClientView from '@/components/catalog/CatalogClientView';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { buildLocalizedMetadata, buildPlatformJsonLd } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return buildLocalizedMetadata({
    locale,
    pathname: '',
    titleAr: 'كنزين | منصة الدورات المهنية والجوائز الترويجية في العراق',
    titleEn: 'KNZiN | Practical Vocational Courses & Promotional Prizes in Iraq & MENA',
    descriptionAr:
      'تعلم مهناً عملية مطلوبة في السوق العراقي والعربي عبر دورات تطبيقية مركزة (بنظام الأجزاء المستقلة أو الباقة الكاملة) واحصل تلقائياً على تذاكر سحب ترويجية مجانية وعمولة شراكة 40%.',
    descriptionEn:
      'Learn high-demand practical trades in Iraq and MENA through modular courses (individual parts or full bundles) with complimentary promotional prize draw tickets and 40% partner commissions.',
  });
}

export default async function CatalogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [courses, siteWideCms, activeDraws, concludedDraws] = await Promise.all([
    getCatalogCoursesServer(),
    getSiteWideCmsServer(),
    getActiveDrawsServer(),
    getConcludedDrawsServer(),
  ]);

  const queryClient = new QueryClient();
  if (courses.length > 0) {
    queryClient.setQueryData(['courses'], courses);
  }
  if (siteWideCms) {
    queryClient.setQueryData(['public', 'site-wide', 'cms'], siteWideCms);
  }
  if (activeDraws) {
    queryClient.setQueryData(['draws', 'active'], {
      ...activeDraws,
      server_time_utc: new Date().toISOString(),
    });
  }
  if (concludedDraws) {
    queryClient.setQueryData(['draws', 'concluded'], concludedDraws);
  }

  const jsonLd = buildPlatformJsonLd(locale, courses);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <JsonLdScript id="knzin-platform-jsonld" data={jsonLd} />
      <CatalogClientView initialCourses={courses} />
    </HydrationBoundary>
  );
}

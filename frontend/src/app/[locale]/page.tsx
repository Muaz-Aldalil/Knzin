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
    titleAr: 'كنزين | منصة الدورات المهنية',
    titleEn: 'KNZiN | Practical Vocational Courses',
    descriptionAr:
      'تعلم مهناً عملية مطلوبة في سوق العمل عبر دورات تطبيقية مركزة (بنظام الأجزاء المستقلة أو الباقة الكاملة)، متاحة للمتعلمين في كل مكان.',
    descriptionEn:
      'Learn high-demand practical trades through modular courses (individual parts or full bundles), open to learners everywhere.',
  });
}

export default async function CatalogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [courses, siteWideCms] = await Promise.all([
    getCatalogCoursesServer(),
    getSiteWideCmsServer(),
  ]);

  const drawsEnabled = siteWideCms?.sections?.feature_toggles?.draws_section === true;
  const [activeDraws, concludedDraws] = drawsEnabled
    ? await Promise.all([getActiveDrawsServer(), getConcludedDrawsServer()])
    : [null, null];

  const queryClient = new QueryClient();
  if (Array.isArray(courses)) {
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

  // FAQ crawler entries follow the same visibility rule as the FAQ accordion.
  const jsonLd = buildPlatformJsonLd(
    locale,
    courses,
    siteWideCms?.sections?.feature_toggles ?? null
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <JsonLdScript id="knzin-platform-jsonld" data={jsonLd} />
      <CatalogClientView />
    </HydrationBoundary>
  );
}

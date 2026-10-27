import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getCatalogCoursesServer } from '@/lib/server-catalog';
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
    titleAr: 'كَنزين | منصة الدورات المهنية والجوائز الترويجية في العراق',
    titleEn: 'KNZiN | Practical Vocational Courses & Promotional Prizes in Iraq & MENA',
    descriptionAr:
      'تعلم مهناً عملية مطلوبة في السوق العراقي والعربي عبر دورات تطبيقية مركزة (2$ للجزء أو 10$ للباقة الكاملة) واحصل تلقائياً على تذاكر سحب ترويجية مجانية وعمولة شراكة 40%.',
    descriptionEn:
      'Learn high-demand practical trades in Iraq and MENA through modular courses ($2 per part or $10 full bundle) with complimentary promotional prize draw tickets and 40% partner commissions.',
  });
}

export default async function CatalogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const courses = await getCatalogCoursesServer();
  const jsonLd = buildPlatformJsonLd(locale, courses);

  return (
    <>
      <JsonLdScript id="knzin-platform-jsonld" data={jsonLd} />
      <CatalogClientView initialCourses={courses} />
    </>
  );
}

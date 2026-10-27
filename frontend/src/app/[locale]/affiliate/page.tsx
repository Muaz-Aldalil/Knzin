import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { AffiliateDashboardView } from '@/components/affiliate/AffiliateDashboardView';
import { buildLocalizedMetadata } from '@/lib/seo';

interface AffiliatePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AffiliatePageProps): Promise<Metadata> {
  const { locale } = await params;

  return buildLocalizedMetadata({
    locale,
    pathname: '/affiliate',
    titleAr: 'بوابة الشركاء والمسوّقين | كَنزين',
    titleEn: 'Affiliate & Partner Portal | KNZiN',
    descriptionAr:
      'بوابة شركاء كَنزين: شارك رابط إحالتك واكسب عمولة مبيعات مباشرة بالإضافة إلى 40% من قيمة الجائزة الكبرى عند فوز المشترك المدعو.',
    descriptionEn:
      'KNZiN Affiliate Portal: Share your referral link to earn direct sales commission and a 40% co-share of the grand prize when your referred student wins.',
  });
}

export default async function AffiliatePage({ params }: AffiliatePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="min-h-[80vh]">
      <AffiliateDashboardView />
    </main>
  );
}

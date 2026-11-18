import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { AffiliateDashboardView } from '@/components/affiliate/AffiliateDashboardView';
import { buildLocalizedMetadata } from '@/lib/seo';
import { getSiteWideCmsServer } from '@/lib/server-catalog';

interface AffiliatePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AffiliatePageProps): Promise<Metadata> {
  const { locale } = await params;

  return buildLocalizedMetadata({
    locale,
    pathname: '/affiliate',
    titleAr: 'بوابة الشركاء والمسوّقين | كنزين',
    titleEn: 'Affiliate & Partner Portal | KNZiN',
    descriptionAr:
      'بوابة شركاء كنزين: شارك رابط إحالتك واكسب عمولة مبيعات مباشرة بالإضافة إلى 40% من قيمة الجائزة الكبرى عند فوز المشترك المدعو.',
    descriptionEn:
      'KNZiN Affiliate Portal: Share your referral link to earn direct sales commission and a 40% co-share of the grand prize when your referred student wins.',
  });
}

export default async function AffiliatePage({ params }: AffiliatePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Feature 042: the referral/affiliate surface is hidden unless the admin
  // switch is exactly true (null/failure CMS state → hidden by default).
  const siteWideCms = await getSiteWideCmsServer();
  if (siteWideCms?.sections?.feature_toggles?.referral !== true) {
    redirect('/');
  }

  return (
    <main className="min-h-[80vh]">
      <AffiliateDashboardView />
    </main>
  );
}

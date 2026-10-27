import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { DrawsArena } from '@/components/draws/DrawsArena';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { buildDrawsArenaJsonLd, buildLocalizedMetadata } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return buildLocalizedMetadata({
    locale,
    pathname: '/raffle',
    canonicalPathname: '/raffle',
    titleAr: 'ساحة السحوبات والجوائز الترويجية المباشرة | كَنزين',
    titleEn: 'Live Promotional Draws & Prizes Arena | KNZiN',
    descriptionAr:
      'تابع السحوبات الترويجية المباشرة (الساعية، اليومية، الأسبوعية، والجائزة الشهرية الكبرى) وسجل الفائزين الموثقين في منصة كَنزين.',
    descriptionEn:
      'Track live promotional prize draws (Hourly, Daily, Weekly, and Monthly Grand Prizes) and verified winners on KNZiN.',
  });
}

export default async function RafflePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const drawsJsonLd = buildDrawsArenaJsonLd(locale);

  return (
    <div className="max-w-6xl mx-auto pb-16">
      <JsonLdScript id="knzin-draws-jsonld" data={drawsJsonLd} />
      <DrawsArena />
    </div>
  );
}

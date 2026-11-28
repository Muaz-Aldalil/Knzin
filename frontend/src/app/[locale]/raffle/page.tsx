import type { Metadata } from 'next';
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { DrawsArena } from '@/components/draws/DrawsArena';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import {
  getActiveDrawsServer,
  getConcludedDrawsServer,
  getFeatureTogglesFreshServer,
  getSiteWideCmsServer,
} from '@/lib/server-catalog';
import { buildDrawsArenaJsonLd, buildLocalizedMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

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
    titleAr: 'ساحة السحوبات والجوائز الترويجية المباشرة | كنزين',
    titleEn: 'Live Promotional Draws & Prizes Arena | KNZiN',
    descriptionAr:
      'تابع السحوبات الترويجية المباشرة (الساعية، اليومية، الأسبوعية، والجائزة الشهرية الكبرى) وسجل الفائزين الموثقين في منصة كنزين.',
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

  const [activeDraws, concludedDraws, siteWideCms, freshToggles] = await Promise.all([
    getActiveDrawsServer(),
    getConcludedDrawsServer(),
    getSiteWideCmsServer(),
    getFeatureTogglesFreshServer(),
  ]);

  const effectiveToggles = freshToggles ?? siteWideCms?.sections?.feature_toggles ?? null;

  // Feature 042: the entire draws section is hidden unless the admin switch
  // is exactly true (null/failure CMS state → hidden by default).
  if (effectiveToggles?.draws_section !== true) {
    redirect(`/${locale}`);
  }

  const queryClient = new QueryClient();
  if (activeDraws && Array.isArray(activeDraws.draws) && activeDraws.draws.length > 0) {
    const hydratedActive = {
      ...activeDraws,
      server_time_utc: new Date().toISOString(),
    };
    queryClient.setQueryData(['draws', 'active'], hydratedActive);
    queryClient.setQueryData(['draws'], hydratedActive);
  }
  if (concludedDraws && Array.isArray(concludedDraws.draws) && concludedDraws.draws.length > 0) {
    queryClient.setQueryData(['draws', 'concluded'], concludedDraws);
    queryClient.setQueryData(['draws-winners'], concludedDraws);
  }
  if (siteWideCms) {
    queryClient.setQueryData(['public', 'site-wide', 'cms'], siteWideCms);
  }

  const drawsJsonLd = buildDrawsArenaJsonLd(locale);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="max-w-6xl mx-auto pb-16">
        <JsonLdScript id="knzin-draws-jsonld" data={drawsJsonLd} />
        <DrawsArena />
      </div>
    </HydrationBoundary>
  );
}

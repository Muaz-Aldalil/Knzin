import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { Tajawal } from 'next/font/google';
import { routing } from '@/i18n/routing';
import QueryProvider from '@/components/providers/QueryProvider';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import NavigationProgressBar from '@/components/layout/NavigationProgressBar';
import { AnalyticsTracker } from '@/components/analytics/AnalyticsTracker';
import { TourProvider } from '@/components/tour/TourProvider';
import { SiteFrame } from '@/components/layout/SiteFrame';
import { Toaster } from '@/components/ui/sonner';
import { PwaProvider, PWA_FEATURE_ENABLED } from '@/components/pwa/PwaProvider';
import { InstallPwaModal } from '@/components/pwa/InstallPwaModal';
import { TopInstallPromptBanner } from '@/components/pwa/TopInstallPromptBanner';
import { buildLocalizedMetadata } from '@/lib/seo';

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-tajawal',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#1877f2',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale !== 'en';
  const baseMeta = buildLocalizedMetadata({
    locale,
    pathname: '',
    titleAr: 'كَنزين | منصة الدورات المهنية والجوائز الترويجية',
    titleEn: 'KNZiN | Practical Vocational Courses & Promotional Prizes',
    descriptionAr:
      'منصة كَنزين للتدريب المهني التطبيقي واكتساب المهارات العملية في السوق العراقي والعربي مع تذاكر سحب ترويجية مجانية مرفقة.',
    descriptionEn:
      'KNZiN practical vocational training platform: master real-world trade & digital skills in Iraq and MENA with complimentary promotional prize draw tickets.',
  });

  return {
    ...baseMeta,
    ...(PWA_FEATURE_ENABLED
      ? {
          manifest: '/manifest.webmanifest',
          appleWebApp: {
            capable: true,
            statusBarStyle: 'black-translucent',
            title: isAr ? 'كَنزين' : 'KNZiN',
          },
        }
      : {}),
    icons: {
      icon: [
        { url: '/icons/icon.svg', type: 'image/svg+xml' },
        { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
      apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const isRtl = locale === 'ar';

  return (
    <html lang={locale} dir={isRtl ? 'rtl' : 'ltr'} className={tajawal.variable} suppressHydrationWarning>
      <head>
        <Script
          id="knzin-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('knzin_theme');
                  var isDark = stored === 'dark' || (stored === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                    document.documentElement.style.colorScheme = 'dark';
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.style.colorScheme = 'light';
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className={`${tajawal.className} min-h-screen bg-app-bg text-content-primary antialiased flex flex-col font-sans transition-colors duration-200`}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
            <QueryProvider>
              <PwaProvider>
                <TourProvider>
                  <NavigationProgressBar />
                  <AnalyticsTracker />
                  <Toaster dir={isRtl ? 'rtl' : 'ltr'} position="top-center" />
                  <TopInstallPromptBanner />
                  <InstallPwaModal />
                  <SiteFrame>
                    {children}
                  </SiteFrame>
                </TourProvider>
              </PwaProvider>
            </QueryProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

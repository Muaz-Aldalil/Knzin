'use client';

import { useContext, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { QueryClientContext } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { AlertTriangle, RefreshCw, Home, WifiOff } from 'lucide-react';
import { SiteWideCmsData } from '@/types/cms';
import { isChunkLoadError, resolveUserFacingError } from '@/lib/user-error';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const queryClient = useContext(QueryClientContext);
  const cmsData = queryClient?.getQueryData<SiteWideCmsData>(['public', 'site-wide', 'cms']);
  const notices = cmsData?.sections?.system_notices;

  useEffect(() => {
    // Log technical exception strictly to developer console / telemetry — never render raw error in UI
    console.error('[Application Crash Boundary Caught Error]:', error);
  }, [error]);

  const chunkOutdated = isChunkLoadError(error);
  const resolved = resolveUserFacingError(error, {
    locale: isAr ? 'ar' : 'en',
    action: 'load',
  });
  const isNetworkIssue = resolved.category === 'network' || resolved.category === 'timeout';

  const errorTitle = chunkOutdated
    ? resolved.title
    : isNetworkIssue
      ? resolved.title
      : (isAr ? notices?.error_title_ar : notices?.error_title_en) ||
        (isAr ? 'حدث خلل مؤقت في الصفحة' : 'Something went wrong');

  const errorDesc = chunkOutdated
    ? resolved.message
    : isNetworkIssue
      ? resolved.message
      : (isAr ? notices?.error_desc_ar : notices?.error_desc_en) ||
        (isAr
          ? 'نعتذر، واجهت هذه الصفحة مشكلة مؤقتة أثناء التحميل. يرجى إعادة المحاولة أو العودة إلى الصفحة الرئيسية.'
          : 'Sorry, this page ran into a temporary issue while loading. Please try again or return to the home page.');

  const retryBtn =
    (isAr ? notices?.error_retry_btn_ar : notices?.error_retry_btn_en) ||
    (isAr ? 'إعادة المحاولة' : 'Try Again');

  const homeBtn =
    (isAr ? notices?.error_home_btn_ar : notices?.error_home_btn_en) ||
    (isAr ? 'الرئيسية' : 'Go Home');

  const handleRetry = () => {
    if (chunkOutdated && typeof window !== 'undefined') {
      window.location.reload();
      return;
    }
    reset();
  };

  const StatusIcon = isNetworkIssue ? WifiOff : AlertTriangle;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center"
    >
      <div className="max-w-md w-full p-8 bg-surface border border-border-subtle rounded-2xl shadow-xl space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-surface-secondary border border-border-subtle text-amber-500 flex items-center justify-center mx-auto">
          <StatusIcon className="w-8 h-8" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-black text-content-primary tracking-tight">
            {errorTitle}
          </h1>
          <p className="text-sm text-content-secondary leading-relaxed">
            {errorDesc}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={handleRetry}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-2xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>{retryBtn}</span>
          </button>

          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-primary font-semibold text-sm transition-all active:scale-[0.98] border border-border-subtle"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>{homeBtn}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { isChunkLoadError, normalizeErrorLocale, type UserErrorLocale } from '@/lib/user-error';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [locale, setLocale] = useState<UserErrorLocale>('ar');

  useEffect(() => {
    setLocale(normalizeErrorLocale());
    console.error('[Root Global Error Boundary Caught Error]:', error);
  }, [error]);

  const isAr = locale === 'ar';
  const chunkOutdated = isChunkLoadError(error);

  const title = chunkOutdated
    ? isAr
      ? 'يلزم تحديث الصفحة'
      : 'Page Refresh Needed'
    : isAr
      ? 'حدث خلل مؤقت في الصفحة'
      : 'Something went wrong';

  const description = chunkOutdated
    ? isAr
      ? 'تم تحديث منصة كنزين مؤخراً أو تعثّر تحميل أحد ملفات الصفحة. يرجى الضغط على إعادة المحاولة للمتابعة.'
      : 'KNZiN was recently updated or a page resource failed to load. Please click Try Again to refresh.'
    : isAr
      ? 'نعتذر، واجهت منصة كنزين مشكلة مؤقتة أثناء فتح هذه الصفحة. يرجى إعادة المحاولة أو العودة إلى الصفحة الرئيسية.'
      : 'Sorry, KNZiN ran into a temporary issue while opening this page. Please try again or return to the home page.';

  const handleRetry = () => {
    if (chunkOutdated && typeof window !== 'undefined') {
      window.location.reload();
      return;
    }
    reset();
  };

  return (
    <html lang={locale} dir={isAr ? 'rtl' : 'ltr'}>
      <body
        style={{ fontFamily: "'Tajawal', system-ui, -apple-system, sans-serif" }}
        className="min-h-screen bg-slate-50 dark:bg-[#05060b] text-slate-900 dark:text-[#F4F6FB] flex items-center justify-center p-6 antialiased"
      >
        <div className="max-w-md w-full p-8 rounded-2xl bg-white dark:bg-[#0d1018] border border-slate-200 dark:border-[#18202d] shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 dark:bg-[#121622] border border-slate-200 dark:border-[#18202d] flex items-center justify-center text-amber-500">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-8 h-8"
              aria-hidden="true"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-[#F4F6FB]">
              {title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#A3ADC2] leading-relaxed">
              {description}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={handleRetry}
              className="flex-1 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              {isAr ? 'إعادة المحاولة' : 'Try Again'}
            </button>
            <a
              href={isAr ? '/ar' : '/en'}
              className="flex-1 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#121622] dark:hover:bg-[#18202d] text-slate-900 dark:text-[#F4F6FB] border border-slate-200 dark:border-[#18202d] font-semibold text-sm transition-colors"
            >
              {isAr ? 'الرئيسية' : 'Go Home'}
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}

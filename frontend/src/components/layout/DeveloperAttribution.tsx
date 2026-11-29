'use client';

import { useLocale } from 'next-intl';
import { AppImage } from '@/components/ui/AppImage';

interface DeveloperAttributionProps {
  className?: string;
  logoSize?: number;
  textColor?: string;
}

export function DeveloperAttribution({
  className = '',
  logoSize = 64,
  textColor = 'text-slate-800 dark:text-slate-200',
}: DeveloperAttributionProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const currentYear = new Date().getFullYear();
  const arabicYear = currentYear.toLocaleString('ar-IQ', { useGrouping: false });

  const companyUrl = 'https://digagesolutions.com/';
  const textTypographyClass = 'text-xs sm:text-sm font-semibold tracking-wide';
  const hiddenMirrorClass = 'invisible block h-0 overflow-hidden select-none pointer-events-none';

  /* Logo Link (individual link, not wrapping whole box) */
  const logoLink = (
    <a
      href={companyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="pointer-events-auto relative block shrink-0 rounded-2xl transition-transform duration-300 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#00bcd4]/50"
      style={{ width: `${logoSize}px`, height: `${logoSize}px` }}
      aria-label={isAr ? 'ديجتال أيج للحلول التقنية' : 'DigAge for Tech Solutions'}
    >
      <AppImage
        src="/images/digage-logo.webp"
        alt={isAr ? 'ديجتال أيج للحلول التقنية' : 'DigAge for Tech Solutions'}
        width={logoSize}
        height={logoSize}
        className="object-contain drop-shadow-sm"
        style={{ width: `${logoSize}px`, height: `${logoSize}px` }}
      />
    </a>
  );

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`flex flex-col items-center justify-center gap-1 ${className}`}
    >
      {/* Logo alignment track: centers the logo directly over "ديجتال" (AR) / "Dig" (EN) */}
      <div
        data-testid="digage-logo-alignment-track"
        className={`inline-flex items-end gap-1.5 whitespace-nowrap ${textTypographyClass}`}
      >
        <span aria-hidden="true" className={hiddenMirrorClass}>
          © {isAr ? arabicYear : currentYear}
        </span>

        {isAr ? (
          <>
            <span
              className="relative inline-flex items-end justify-center"
              style={{ height: `${logoSize}px` }}
            >
              <span aria-hidden="true" className={hiddenMirrorClass}>
                ديجتال
              </span>
              <span className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
                {logoLink}
              </span>
            </span>
            <span aria-hidden="true" className={hiddenMirrorClass}>
              أيج
            </span>
            <span aria-hidden="true" className={hiddenMirrorClass}>
              للحلول التقنية
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-end font-extrabold tracking-tight">
              <span
                className="relative inline-flex items-end justify-center"
                style={{ height: `${logoSize}px` }}
              >
                <span aria-hidden="true" className={hiddenMirrorClass}>
                  Dig
                </span>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
                  {logoLink}
                </span>
              </span>
              <span aria-hidden="true" className={hiddenMirrorClass}>
                Age
              </span>
            </span>
            <span aria-hidden="true" className={hiddenMirrorClass}>
              for Tech Solutions
            </span>
          </>
        )}
      </div>

      {/* Text Link (individual link, not wrapping whole box) */}
      <a
        href={companyUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`${textTypographyClass} ${textColor} hover:opacity-90 hover:underline decoration-[#00bcd4]/40 underline-offset-4 transition-all focus:outline-none focus:ring-2 focus:ring-[#00bcd4]/50 rounded-sm`}
      >
        {isAr ? (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap" dir="rtl">
            <span>© {arabicYear}</span>
            <span style={{ color: '#00bcd4' }}>ديجتال</span>
            <span style={{ color: '#e91e63' }}>أيج</span>
            <span>للحلول التقنية</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap" dir="ltr">
            <span>© {currentYear}</span>
            <span className="font-extrabold tracking-tight">
              <span style={{ color: '#00bcd4' }}>Dig</span>
              <span style={{ color: '#e91e63' }}>Age</span>
            </span>
            <span>for Tech Solutions</span>
          </span>
        )}
      </a>
    </div>
  );
}

export default DeveloperAttribution;

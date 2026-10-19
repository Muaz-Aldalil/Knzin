'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { ActivityEventType, ActivityEvent } from '@/types/activity';

export function countryCodeToFlagEmoji(code?: string | null): string {
  if (!code || typeof code !== 'string' || code.trim().length !== 2) {
    return '🌐';
  }
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) {
    return '🌐';
  }
  return String.fromCodePoint(
    ...clean.split('').map((char) => 127397 + char.charCodeAt(0))
  );
}

function getBadgeStyles(type: ActivityEventType): string {
  switch (type) {
    case 'enrollment':
      return 'text-emerald-400 font-bold';
    case 'countdown_alert':
      return 'text-amber-400 font-bold';
    case 'bulletin':
    default:
      return 'text-primary font-bold';
  }
}

interface ActivityTickerProps {
  variant?: 'default' | 'hero';
}

export function ActivityTicker({ variant = 'default' }: ActivityTickerProps = {}) {
  const locale = useLocale();
  const t = useTranslations('ticker');
  const { events } = useActivityFeed();
  const { data: cmsData } = useSiteWideCms();
  const siteShell = cmsData?.sections?.site_shell;

  if (siteShell && siteShell.ticker_enabled === false) {
    return null;
  }

  // Only include custom admin-created CMS announcements (ignoring default ticker-1..3 placeholders)
  const DEFAULT_CMS_TICKER_IDS = new Set(['ticker-1', 'ticker-2', 'ticker-3']);
  const customCmsEvents: ActivityEvent[] = (siteShell?.ticker_announcements || [])
    .filter(
      (item) =>
        item &&
        !DEFAULT_CMS_TICKER_IDS.has(String(item.id)) &&
        !item.text_ar?.includes('تويوتا هايلاندر') &&
        !item.text_en?.toLowerCase().includes('highlander')
    )
    .map((item) => ({
      id: `cms_${item.id}`,
      type: 'bulletin' as ActivityEventType,
      country_code: null,
      text_ar: item.text_ar,
      text_en: item.text_en,
      highlight_label_ar:
        (locale === 'ar' ? item.highlight_label_ar : item.highlight_label_en) ||
        (locale === 'ar' ? 'إعلان المنصة' : 'Announcement'),
      highlight_label_en: item.highlight_label_en || 'Announcement',
      timestamp: new Date().toISOString(),
    }));

  const combinedEvents = [...events, ...customCmsEvents];
  const displayEvents = combinedEvents.length > 0 ? combinedEvents : [];
  const isHeroVariant = variant === 'hero';

  return (
    <div
      role="region"
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      data-testid="activity-ticker"
      data-variant={variant}
      aria-label={locale === 'ar' ? 'شريط النشاط المباشر' : 'Live Activity Ticker'}
      className={`h-10 w-full overflow-hidden relative flex items-center group z-30 select-none ${
        isHeroVariant
          ? 'bg-slate-950/45 backdrop-blur-md border-b border-white/10 text-white'
          : 'bg-surface-secondary/85 backdrop-blur-xs border-b border-border-subtle'
      }`}
    >
      {/* Visual pulse & Live indicator tag */}
      <div
        className={`shrink-0 flex items-center gap-1.5 px-3 py-1 border-e text-primary font-bold text-xs uppercase tracking-wider z-10 shadow-xs ${
          isHeroVariant
            ? 'bg-slate-950/70 border-white/10'
            : 'bg-surface-primary border-border-subtle'
        }`}
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
        </span>
        <span className="text-[11px] font-semibold">{t('badge')}</span>
      </div>

      {/* Marquee Track with hover/focus pause & bdi isolation */}
      <div className="flex-1 overflow-hidden relative ticker-viewport">
        <div
          tabIndex={0}
          aria-label={locale === 'ar' ? 'إعلانات النشاط الجارية' : 'Ongoing activity announcements'}
          className="animate-marquee flex items-center whitespace-nowrap group-hover:[animation-play-state:paused] focus:[animation-play-state:paused] focus-within:[animation-play-state:paused] focus-visible:outline-hidden"
        >
          {/* Duplicate items twice to guarantee seamless infinite looping */}
          {[...displayEvents, ...displayEvents].map((event, idx) => {
            const isAr = locale === 'ar';
            const label = isAr ? event.highlight_label_ar : event.highlight_label_en;
            const text = isAr ? event.text_ar : event.text_en;
            const flagEmoji = countryCodeToFlagEmoji(event.country_code);

            return (
              <div
                key={`${event.id}-${idx}`}
                className={`inline-flex items-center gap-2 mx-5 text-xs ${
                  isHeroVariant ? 'text-white' : 'text-content-primary'
                }`}
              >
                <span aria-hidden="true" className="text-sm leading-none select-none">
                  {flagEmoji}
                </span>
                <span
                  className={`inline-flex items-center bg-transparent border-0 p-0 text-[11px] ${getBadgeStyles(
                    event.type
                  )}`}
                >
                  {label}
                </span>
                <bdi
                  className={`font-medium hover:text-primary transition-colors ${
                    isHeroVariant ? 'text-slate-100' : 'text-content-primary'
                  }`}
                >
                  {text}
                </bdi>
                <span
                  className={`mx-2 select-none ${
                    isHeroVariant ? 'text-white/35' : 'text-content-muted/40'
                  }`}
                  aria-hidden="true"
                >
                  •
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  useActivityFeed,
  REALISTIC_TICKER_ANNOUNCEMENTS,
} from '@/hooks/useActivityFeed';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { ActivityEventType, ActivityEvent } from '@/types/activity';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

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

function normalizeEventType(rawType?: string | null): ActivityEventType {
  switch (rawType) {
    case 'winner':
    case 'enrollment':
    case 'joined':
    case 'countdown_alert':
    case 'bulletin':
      return rawType;
    default:
      return 'bulletin';
  }
}

function getBadgeStyles(type: ActivityEventType, isHeroVariant: boolean): string {
  switch (type) {
    case 'winner':
      return isHeroVariant ? 'text-amber-300 font-extrabold' : 'text-amber-600 dark:text-amber-400 font-extrabold';
    case 'enrollment':
      return isHeroVariant ? 'text-emerald-400 font-bold' : 'text-emerald-600 dark:text-emerald-400 font-bold';
    case 'joined':
      return isHeroVariant ? 'text-sky-300 font-bold' : 'text-sky-600 dark:text-sky-400 font-bold';
    case 'countdown_alert':
      return isHeroVariant ? 'text-amber-400 font-bold' : 'text-amber-600 dark:text-amber-400 font-bold';
    case 'bulletin':
    default:
      return 'text-primary font-bold';
  }
}

export function computeTickerDurationSeconds(itemCount: number, speedPreset?: string | null): number {
  const safeCount = Math.max(1, itemCount);
  switch (speedPreset) {
    case 'slow':
      return Math.max(105, Math.round(safeCount * 10));
    case 'fast':
      return Math.max(50, Math.round(safeCount * 5));
    case 'normal':
    default:
      return Math.max(80, Math.round(safeCount * 7.5));
  }
}

interface ActivityTickerProps {
  variant?: 'default' | 'hero';
}

export function ActivityTicker({ variant = 'default' }: ActivityTickerProps = {}) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = useTranslations('ticker');
  const [isPaused, setIsPaused] = React.useState(false);
  const { events } = useActivityFeed();
  const { data: cmsData } = useSiteWideCms();
  const siteShell = cmsData?.sections?.site_shell;

  // News-belt dual control: visible only when BOTH the switchboard flag is on
  // AND the legacy site-shell control is not explicitly off. Either off hides it.
  const featureFlags = useFeatureFlags();

  const displayEvents = useMemo(() => {
    const rawAnnouncements =
      siteShell?.ticker_announcements && siteShell.ticker_announcements.length > 0
        ? siteShell.ticker_announcements
        : REALISTIC_TICKER_ANNOUNCEMENTS;

    // Upgrade legacy 3-item placeholder array on client if backend hasn't synced yet
    const isLegacyThree =
      rawAnnouncements.length <= 3 &&
      rawAnnouncements[0]?.id === 'ticker-1' &&
      rawAnnouncements[0]?.text_ar?.includes('مشترك جديد انضم إلى الكورس الكامل');

    const effectiveCmsItems = isLegacyThree ? REALISTIC_TICKER_ANNOUNCEMENTS : rawAnnouncements;

    const customCmsEvents: ActivityEvent[] = effectiveCmsEventsMap(effectiveCmsItems, isAr);

    const includeLiveFeed = siteShell?.ticker_include_live_feed !== false;
    if (!includeLiveFeed && customCmsEvents.length > 0) {
      return customCmsEvents;
    }

    // Merge Admin CMS items with live feed items, deduplicating identical texts
    const seenTexts = new Set<string>();
    const merged: ActivityEvent[] = [];

    for (const item of [...customCmsEvents, ...(events || [])]) {
      const key = `${(item.text_ar || '').trim()}|${(item.text_en || '').trim()}`;
      if (!key || key === '|' || seenTexts.has(key)) continue;
      seenTexts.add(key);
      merged.push(item);
    }

    return merged.length > 0 ? merged : customCmsEvents;
  }, [siteShell?.ticker_announcements, siteShell?.ticker_include_live_feed, events, isAr]);

  if (!featureFlags.news_belt) {
    return null;
  }

  if (siteShell && siteShell.ticker_enabled === false) {
    return null;
  }

  if (displayEvents.length === 0) {
    return null;
  }

  const isHeroVariant = variant === 'hero';
  const durationSeconds = computeTickerDurationSeconds(
    displayEvents.length,
    siteShell?.ticker_speed
  );

  const renderTrackItems = (copyKey: string) =>
    displayEvents.map((event, idx) => {
      const label = isAr ? event.highlight_label_ar : event.highlight_label_en;
      const text = isAr ? event.text_ar : event.text_en;
      const flagEmoji = countryCodeToFlagEmoji(event.country_code);

      return (
        <div
          key={`${copyKey}-${event.id}-${idx}`}
          className={`inline-flex items-center gap-2 mx-5 text-xs shrink-0 ${
            isHeroVariant ? 'text-white' : 'text-content-primary'
          }`}
        >
          <span aria-hidden="true" className="text-sm leading-none select-none">
            {flagEmoji}
          </span>
          <span
            className={`inline-flex items-center bg-transparent border-0 p-0 text-[11px] ${getBadgeStyles(
              event.type,
              isHeroVariant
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
    });

  return (
    <div
      role="region"
      dir={isAr ? 'rtl' : 'ltr'}
      data-testid="activity-ticker"
      data-variant={variant}
      data-speed={siteShell?.ticker_speed || 'normal'}
      data-paused={isPaused ? 'true' : 'false'}
      aria-label={isAr ? 'شريط الأخبار والنشاط' : 'Activity News Belt'}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      onTouchCancel={() => setIsPaused(false)}
      className={`h-10 w-full overflow-hidden relative flex items-center group z-30 select-none ${
        isHeroVariant
          ? 'bg-slate-950/45 backdrop-blur-md border-b border-white/10 text-white'
          : 'bg-surface-secondary/85 backdrop-blur-xs border-b border-border-subtle'
      }`}
    >
      {/* Marquee Track with desktop hover & mobile touch-hold pause, twin w-max sub-tracks for zero-gap infinite loop & bdi isolation */}
      <div className="flex-1 overflow-hidden relative ticker-viewport">
        <div
          tabIndex={0}
          data-testid="activity-ticker-track"
          data-paused={isPaused ? 'true' : 'false'}
          aria-label={isAr ? 'إعلانات النشاط الجارية' : 'Ongoing activity announcements'}
          style={
            {
              '--ticker-duration': `${durationSeconds}s`,
              animationPlayState: isPaused ? 'paused' : 'running',
            } as React.CSSProperties
          }
          className="animate-marquee flex items-center w-max whitespace-nowrap focus-visible:outline-hidden"
        >
          <div data-marquee-track="primary" className="flex items-center w-max shrink-0">
            {renderTrackItems('primary')}
          </div>
          <div
            data-marquee-track="duplicate"
            aria-hidden="true"
            className="flex items-center w-max shrink-0"
          >
            {renderTrackItems('duplicate')}
          </div>
        </div>
      </div>
    </div>
  );
}

function effectiveCmsEventsMap(
  items: typeof REALISTIC_TICKER_ANNOUNCEMENTS,
  isAr: boolean
): ActivityEvent[] {
  return (items || [])
    .filter(
      (item) =>
        item &&
        Boolean(item.text_ar?.trim() || item.text_en?.trim()) &&
        !item.text_ar?.includes('تويوتا هايلاندر') &&
        !item.text_en?.toLowerCase().includes('highlander')
    )
    .map((item, index) => ({
      id: `cms_${item.id || index}`,
      type: normalizeEventType(item.type),
      country_code: item.country_code || null,
      text_ar: item.text_ar,
      text_en: item.text_en,
      highlight_label_ar:
        item.highlight_label_ar || (isAr ? 'إعلان المنصة' : 'Announcement'),
      highlight_label_en: item.highlight_label_en || 'Announcement',
      timestamp: new Date().toISOString(),
    }));
}

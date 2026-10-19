'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { useCountdown } from '@/hooks/useCountdown';

interface CountdownClockProps {
  targetDate: string; // ISO 8601 UTC
  serverTimeUtc?: string;
  onExpire?: () => void;
  size?: 'sm' | 'md' | 'lg';
  showDays?: boolean;
  variant?: 'default' | 'overlay';
}

export function CountdownClock({
  targetDate,
  serverTimeUtc,
  onExpire,
  size = 'md',
  showDays = true,
  variant = 'default',
}: CountdownClockProps) {
  const t = useTranslations('draws');
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const {
    days,
    formattedDays,
    formattedHours,
    formattedMinutes,
    formattedSeconds,
    isLocked,
  } = useCountdown({
    targetDate,
    serverTimeUtc,
    onExpire,
  });

  if (mounted && isLocked) {
    return null;
  }

  // Size variations
  const slotWidth = size === 'lg' ? 'min-w-[3.25rem] py-2 px-2.5 text-2xl md:text-3xl' : size === 'sm' ? 'min-w-[1.75rem] py-1 px-1.5 text-sm' : 'min-w-[2.4rem] py-1.5 px-2 text-lg md:text-xl';
  const isOverlay = variant === 'overlay';
  const labelSize = isOverlay ? 'text-[11px]' : size === 'lg' ? 'text-xs' : 'text-[10px]';
  const digitSlotClasses = isOverlay
    ? 'bg-slate-950/95 border border-white/25 text-white font-black shadow-md'
    : 'bg-surface font-bold text-content-primary';
  const secondsSlotClasses = isOverlay
    ? 'bg-slate-950/95 border border-amber-400/70 text-amber-300 font-black shadow-md'
    : 'bg-surface font-bold text-primary';
  const unitLabelClasses = isOverlay
    ? 'text-white font-extrabold tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]'
    : 'font-medium text-content-muted';
  const colonClasses = isOverlay
    ? 'text-white font-black text-lg mb-4 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]'
    : 'text-content-muted font-bold text-lg mb-4';

  return (
    <div
      className="inline-flex items-center gap-1.5 md:gap-2 select-none"
      role="timer"
      aria-live="polite"
      suppressHydrationWarning
    >
      {/* Days Slot (only if showDays is true or days > 0) */}
      {(showDays || days > 0) && (
        <>
          <div className="flex flex-col items-center">
            <div
              className={`flex items-center justify-center rounded-md font-mono tracking-tight ${digitSlotClasses} ${slotWidth}`}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              <bdi dir="ltr" suppressHydrationWarning>{formattedDays}</bdi>
            </div>
            <span className={`mt-1 uppercase ${unitLabelClasses} ${labelSize}`}>
              {t('days')}
            </span>
          </div>
          <span className={colonClasses}>:</span>
        </>
      )}

      {/* Hours Slot */}
      <div className="flex flex-col items-center">
        <div
          className={`flex items-center justify-center rounded-md font-mono tracking-tight ${digitSlotClasses} ${slotWidth}`}
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <bdi dir="ltr" suppressHydrationWarning>{formattedHours}</bdi>
        </div>
        <span className={`mt-1 uppercase ${unitLabelClasses} ${labelSize}`}>
          {t('hours')}
        </span>
      </div>

      <span className={colonClasses}>:</span>

      {/* Minutes Slot */}
      <div className="flex flex-col items-center">
        <div
          className={`flex items-center justify-center rounded-md font-mono tracking-tight ${digitSlotClasses} ${slotWidth}`}
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <bdi dir="ltr" suppressHydrationWarning>{formattedMinutes}</bdi>
        </div>
        <span className={`mt-1 uppercase ${unitLabelClasses} ${labelSize}`}>
          {t('minutes')}
        </span>
      </div>

      <span className={colonClasses}>:</span>

      {/* Seconds Slot */}
      <div className="flex flex-col items-center">
        <div
          className={`flex items-center justify-center rounded-md font-mono tracking-tight ${secondsSlotClasses} ${slotWidth}`}
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <bdi dir="ltr" suppressHydrationWarning>{formattedSeconds}</bdi>
        </div>
        <span className={`mt-1 uppercase ${unitLabelClasses} ${labelSize}`}>
          {t('seconds')}
        </span>
      </div>
    </div>
  );
}

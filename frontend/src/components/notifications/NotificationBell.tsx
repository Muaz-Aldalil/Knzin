'use client';

import React, { useEffect, useRef, useState } from 'react';
import { HairlineBellIcon } from '@/components/ui/hairline-icons';
import { useLocale } from 'next-intl';

interface NotificationBellProps {
  unreadCount: number;
  onClick: () => void;
  isOpen?: boolean;
}

export function NotificationBell({ unreadCount, onClick }: NotificationBellProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const prevCountRef = useRef<number>(unreadCount);
  const [isRinging, setIsRinging] = useState(false);

  useEffect(() => {
    if (unreadCount > prevCountRef.current) {
      setIsRinging(true);
      const timer = setTimeout(() => setIsRinging(false), 2400);
      prevCountRef.current = unreadCount;
      return () => clearTimeout(timer);
    }
    prevCountRef.current = unreadCount;
  }, [unreadCount]);

  const badgeText = unreadCount > 99 ? '99+' : unreadCount.toString();
  const ariaLabel = isRtl
    ? `الإشعارات (${unreadCount} غير مقروءة)`
    : `Notifications (${unreadCount} unread)`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      title={isRtl ? 'الإشعارات' : 'Notifications'}
      className={`relative inline-flex items-center justify-center w-9 h-9 rounded-xl transition-all cursor-pointer ${
        isRinging
          ? 'bg-primary/15 text-primary ring-2 ring-primary/40 scale-105'
          : 'bg-muted/60 hover:bg-muted text-foreground'
      }`}
    >
      <HairlineBellIcon isRinging={isRinging} className={`w-4 h-4 ${isRinging ? 'animate-bounce' : ''}`} />

      {unreadCount > 0 && (
        <span
          aria-hidden="true"
          className={`absolute -top-1 ${
            isRtl ? '-left-1' : '-right-1'
          } min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold leading-none flex items-center justify-center shadow-xs pointer-events-none`}
        >
          <bdi>{badgeText}</bdi>
        </span>
      )}
    </button>
  );
}

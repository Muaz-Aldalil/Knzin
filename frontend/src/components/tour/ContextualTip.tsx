'use client';

import React, { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { Lightbulb, X } from 'lucide-react';

interface ContextualTipProps {
  tipId: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  icon?: React.ElementType;
  className?: string;
}

export function ContextualTip({
  tipId,
  titleAr,
  titleEn,
  descAr,
  descEn,
  icon: Icon = Lightbulb,
  className = '',
}: ContextualTipProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const isRtl = isAr;

  const storageKey = `knzin_tip_${tipId}`;
  const [isDismissed, setIsDismissed] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const dismissed = localStorage.getItem(storageKey);
      if (!dismissed) {
        setIsDismissed(false);
      }
    }
  }, [storageKey]);

  const handleDismiss = () => {
    setIsDismissed(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem(storageKey, 'true');
    }
  };

  if (isDismissed) return null;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`p-3.5 rounded-xl border border-border-subtle bg-surface-secondary/80 text-content-primary flex items-start gap-3 relative transition-all ${className}`}
      role="note"
      aria-label={isAr ? titleAr : titleEn}
    >
      <div className="p-1.5 rounded-lg bg-surface text-brand-gold shrink-0 mt-0.5">
        <Icon className="w-4 h-4" />
      </div>

      <div className="flex-1 min-w-0 pe-6 space-y-0.5">
        <h4 className="text-xs font-bold text-content-primary tracking-tight">
          {isAr ? titleAr : titleEn}
        </h4>
        <p className="text-xs text-content-secondary leading-relaxed">
          {isAr ? descAr : descEn}
        </p>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        title={isAr ? 'إخفاء هذه النصيحة' : 'Dismiss tip'}
        aria-label={isAr ? 'إخفاء هذه النصيحة' : 'Dismiss tip'}
        className="absolute top-2.5 end-2.5 p-1 rounded-md text-content-muted hover:text-content-primary hover:bg-surface-elevated transition-colors cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

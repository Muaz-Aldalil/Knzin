'use client';

import { useEffect } from 'react';
import { useLocale } from 'next-intl';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  X,
} from 'lucide-react';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { getUserErrorMessage, isTechnicalOrUnsafeMessage } from '@/lib/user-error';

export type FeedbackType = 'success' | 'error' | 'warning' | 'info';

export interface FeedbackDialogProps {
  isOpen: boolean;
  type: FeedbackType;
  title?: string;
  message: string;
  confirmText?: string;
  onClose: () => void;
}

export function FeedbackDialog({
  isOpen,
  type,
  title,
  message,
  confirmText,
  onClose,
}: FeedbackDialogProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { shouldRender, dataState } = useAnimatedPresence(isOpen, 180);

  // Keyboard accessibility: Escape or Enter closes dialog
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const defaultTitles: Record<FeedbackType, { ar: string; en: string }> = {
    success: { ar: 'تم الحفظ بنجاح', en: 'Success — Saved' },
    error: { ar: 'تعذر الحفظ', en: 'Unable to Save' },
    warning: { ar: 'تنبيه هام', en: 'Notice' },
    info: { ar: 'معلومات', en: 'Information' },
  };

  const dialogTitle = title || (isAr ? defaultTitles[type].ar : defaultTitles[type].en);
  const safeDialogMessage =
    type === 'error' && isTechnicalOrUnsafeMessage(message, isAr ? 'ar' : 'en')
      ? getUserErrorMessage(
          message,
          isAr ? 'ar' : 'en',
          'حدث خطأ غير متوقع أثناء محاولة الحفظ. يرجى المحاولة مرة أخرى.',
          'An unexpected error occurred while trying to save. Please try again.',
          'save'
        )
      : message;

  const config = {
    success: {
      icon: CheckCircle2,
      iconWrapper: 'bg-surface-secondary text-emerald-500',
      button: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-2xs',
    },
    error: {
      icon: XCircle,
      iconWrapper: 'bg-surface-secondary text-rose-500',
      button: 'bg-rose-600 hover:bg-rose-500 text-white shadow-2xs',
    },
    warning: {
      icon: AlertTriangle,
      iconWrapper: 'bg-surface-secondary text-amber-500',
      button: 'bg-amber-500 hover:bg-amber-600 text-white shadow-2xs',
    },
    info: {
      icon: Info,
      iconWrapper: 'bg-surface-secondary text-blue-500',
      button: 'bg-primary hover:bg-primary-hover text-white shadow-2xs',
    },
  }[type];

  const IconComponent = config.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      dir={isAr ? 'rtl' : 'ltr'}
      data-state={dataState}
      data-testid="admin-feedback-dialog"
      data-feedback-type={type}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:duration-200 data-[state=closed]:duration-150"
      onClick={onClose}
    >
      <div
        data-state={dataState}
        onClick={(e) => e.stopPropagation()}
        className="bg-surface border border-border-subtle rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 relative data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:slide-out-to-bottom-2 data-[state=open]:duration-200 data-[state=closed]:duration-150"
      >
        {/* Close Button Top Corner */}
        <button
          onClick={onClose}
          className="absolute top-4 end-4 p-1.5 rounded-xl text-content-muted hover:text-content-primary hover:bg-surface-elevated transition-colors cursor-pointer"
          aria-label={isAr ? 'إغلاق' : 'Close'}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Content Body with Glowing Icon */}
        <div className="flex items-start gap-4 pt-1">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${config.iconWrapper}`}>
            <IconComponent className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0 pe-4">
            <h3
              className="text-base font-bold text-content-primary tracking-tight"
              data-testid="admin-feedback-dialog-title"
            >
              {dialogTitle}
            </h3>
            <p
              className="text-xs sm:text-sm text-content-secondary mt-1.5 leading-relaxed break-words"
              data-testid="admin-feedback-dialog-message"
            >
              {safeDialogMessage}
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-end pt-3 border-t border-border-subtle">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            data-testid="admin-feedback-dialog-confirm"
            className={`px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer active:scale-95 ${config.button}`}
          >
            {confirmText || (isAr ? 'حسناً، فهمت' : 'OK')}
          </button>
        </div>
      </div>
    </div>
  );
}

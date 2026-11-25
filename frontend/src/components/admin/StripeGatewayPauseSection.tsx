'use client';

/**
 * Purpose: Isolated Stripe payment gateway Pause/Resume action zone and ConfirmDialog confirmation modal.
 * Reused In: StripeKeyVaultCard.tsx (/admin/settings).
 * Key Props/Inputs: isPaused, isBusy, isTogglingPause, pendingPauseTarget, locale, onRequestToggle, onConfirmToggle, onCloseDialog.
 */

import React from 'react';
import { Loader2, PauseCircle, PlayCircle } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';

interface StripeGatewayPauseSectionProps {
  isPaused: boolean;
  isBusy: boolean;
  isTogglingPause: boolean;
  pendingPauseTarget: boolean | null;
  locale: string;
  onRequestToggle: () => void;
  onConfirmToggle: () => void;
  onCloseDialog: () => void;
}

export function StripeGatewayPauseSection({
  isPaused,
  isBusy,
  isTogglingPause,
  pendingPauseTarget,
  locale,
  onRequestToggle,
  onConfirmToggle,
  onCloseDialog,
}: StripeGatewayPauseSectionProps) {
  const isAr = locale === 'ar';

  return (
    <>
      <div
        className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        data-testid="stripe-gateway-pause-zone"
      >
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-content-primary">
            {isAr ? 'التحكم بتشغيل بوابة الدفع' : 'Payment Gateway Availability'}
          </h4>
          <p className="text-xs text-content-secondary leading-relaxed">
            {isPaused
              ? isAr
                ? 'استأنف بوابة الدفع لفتح عمليات الشراء الجديدة فوراً باستخدام المفتاح المحفوظ.'
                : 'Resume the payment gateway to immediately reopen checkouts using your saved key.'
              : isAr
                ? 'أوقف عمليات الشراء الجديدة مؤقتاً دون حذف مفتاح Stripe أو تعطيل المدفوعات الجارية.'
                : 'Temporarily stop new checkouts without deleting your saved Stripe key or interrupting in-flight payments.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestToggle}
          disabled={isBusy}
          data-testid="toggle-stripe-pause-button"
          className={
            isPaused
              ? 'inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors disabled:opacity-50 shrink-0 cursor-pointer'
              : 'inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 rounded-xl bg-surface-elevated border border-border-subtle text-amber-500 hover:bg-surface-secondary font-bold text-sm transition-colors disabled:opacity-50 shrink-0 cursor-pointer'
          }
        >
          {isTogglingPause ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isPaused ? (
            <PlayCircle className="w-4 h-4 shrink-0" />
          ) : (
            <PauseCircle className="w-4 h-4 shrink-0" />
          )}
          <span>
            {isPaused
              ? isAr
                ? 'استئناف بوابة الدفع'
                : 'Resume Payment Gateway'
              : isAr
                ? 'إيقاف بوابة الدفع مؤقتاً'
                : 'Pause Payment Gateway'}
          </span>
        </button>
      </div>

      <ConfirmDialog
        isOpen={pendingPauseTarget !== null}
        title={
          pendingPauseTarget
            ? isAr
              ? 'تأكيد إيقاف بوابة الدفع مؤقتاً'
              : 'Confirm Pausing Payment Gateway'
            : isAr
              ? 'تأكيد استئناف بوابة الدفع'
              : 'Confirm Resuming Payment Gateway'
        }
        description={
          pendingPauseTarget
            ? isAr
              ? 'سيتم إيقاف إنشاء طلبات الدفع الجديدة فوراً وعرض رسالة صيانة للمتعلمين. لن يُحذف مفتاح Stripe المحفوظ، وستكتمل المدفوعات التي بدأت بالفعل على Stripe بشكل طبيعي.'
              : 'New checkouts will be paused immediately with a maintenance notice for learners. Your saved Stripe key will remain untouched and customers already paying on Stripe will still complete normally.'
            : isAr
              ? 'سيتم إعادة تفعيل بوابة الدفع Stripe وفتح عمليات الشراء الجديدة فوراً لجميع المتعلمين.'
              : 'Stripe payments will be re-enabled immediately and learners will be able to start new checkouts again.'
        }
        confirmText={
          pendingPauseTarget
            ? isAr
              ? 'نعم، إيقاف الدفع مؤقتاً'
              : 'Yes, Pause Payments'
            : isAr
              ? 'نعم، استئناف الدفع الآن'
              : 'Yes, Resume Payments'
        }
        cancelText={isAr ? 'إلغاء' : 'Cancel'}
        isDestructive={pendingPauseTarget === true}
        isLoading={isTogglingPause}
        onConfirm={onConfirmToggle}
        onClose={onCloseDialog}
      />
    </>
  );
}

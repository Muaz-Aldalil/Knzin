'use client';

import React, { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import { 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Sparkles, 
  Ticket, 
  RotateCw, 
  ArrowRight,
  WalletCards,
  PlayCircle
} from 'lucide-react';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { getUserErrorMessage } from '@/lib/user-error';

interface PaymentStatusMonitorProps {
  orderNumber: string;
  courseSlug?: string;
  initialGateway?: string;
  initialStatus?: 'pending' | 'completed' | 'failed' | 'refunded';
  initialPromotionalTickets?: number;
  onGatewayChange?: () => void;
}

export default function PaymentStatusMonitor({
  orderNumber,
  courseSlug,
  initialGateway = 'stripe',
  initialStatus,
  initialPromotionalTickets,
  onGatewayChange,
}: PaymentStatusMonitorProps) {
  const t = useTranslations('payment');
  const locale = useLocale();
  const router = useRouter();
  const isRtl = locale === 'ar';
  const queryClient = useQueryClient();

  const [isRetrying, setIsRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulateError, setSimulateError] = useState<string | null>(null);

  const isDemoOrPreview =
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true' ||
    (typeof window !== 'undefined' && (
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1'
    ));

  const handleSimulatePayment = async () => {
    try {
      setIsSimulating(true);
      setSimulateError(null);
      await apiClient(`/checkout/orders/${orderNumber}/simulate-success`, {
        method: 'POST',
      });
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['order'] });
      await refetch();
    } catch (err: any) {
      setSimulateError(
        getUserErrorMessage(
          err,
          locale,
          'تعذّر إتمام محاكاة الدفع حالياً. يرجى المحاولة مرة أخرى.',
          'Payment simulation could not be completed. Please try again.',
          'checkout'
        )
      );
    } finally {
      setIsSimulating(false);
    }
  };

  const {
    data,
    isCompleted: polledIsCompleted,
    isFailed,
    isExpired,
    isTimedOut,
    refetch,
  } = usePaymentStatus(orderNumber, initialStatus !== 'completed');

  const isCompleted = polledIsCompleted || initialStatus === 'completed';

  // Invalidate learner dashboard and tickets cache immediately when payment completes
  React.useEffect(() => {
    if (isCompleted) {
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['order'] });
    }
  }, [isCompleted, queryClient]);

  const handleRetryPayment = async (gatewayChoice: string) => {
    try {
      setIsRetrying(true);
      setRetryError(null);

      let emailParam = '';
      if (typeof window !== 'undefined') {
        const searchParams = new URLSearchParams(window.location.search);
        emailParam = searchParams.get('email') || localStorage.getItem('knzin_guest_email') || '';
      }

      const payData = await apiClient<{
        checkout_url?: string;
        gateway_transaction_id?: string;
        data?: {
          checkout_url?: string;
          gateway_transaction_id?: string;
        };
      }>(`/checkout/orders/${orderNumber}/pay`, {
        method: 'POST',
        body: JSON.stringify({
          gateway: gatewayChoice,
          locale,
          ...(emailParam ? { email: emailParam } : {}),
        }),
      });

      const checkoutUrl = payData?.checkout_url || payData?.data?.checkout_url;

      if (checkoutUrl) {
        window.location.href = checkoutUrl;
      } else {
        refetch();
      }
    } catch (err: any) {
      setRetryError(
        getUserErrorMessage(
          err,
          locale,
          'تعذّر إعادة محاولة الدفع حالياً. يرجى المحاولة مرة أخرى.',
          'Unable to retry payment right now. Please try again.',
          'checkout'
        )
      );
    } finally {
      setIsRetrying(false);
    }
  };

  // 1. Success State: Celebration, Tickets, Course Unlock CTA
  if (isCompleted) {
    const promotionalTickets = data?.promotional_tickets_granted ?? initialPromotionalTickets ?? 1;

    return (
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-2xl bg-surface-secondary text-center animate-in zoom-in-95 duration-300">
        <div className="absolute top-2 end-2 sm:top-4 sm:end-4 text-emerald-500/30">
          <Sparkles className="w-8 h-8 animate-pulse" />
        </div>

        <div className="inline-flex items-center justify-center text-emerald-500 mb-4">
          <CheckCircle2 className="w-14 h-14" />
        </div>

        <h3 className="text-xl sm:text-2xl font-black text-content-primary mb-2">
          {t('paymentSuccessTitle')}
        </h3>

        <p className="text-sm text-content-secondary max-w-md mx-auto mb-6">
          {t('paymentSuccessDesc')}
        </p>

        {/* Tickets Badge */}
        <div className="inline-flex items-center gap-2 text-accent font-bold text-sm mb-6">
          <Ticket className="w-5 h-5" />
          <span>
            {isRtl 
              ? `تم تفعيل ${promotionalTickets} تذكرة سحب ترويجية مجانية لحسابك`
              : `${promotionalTickets} promotional sweepstakes ticket(s) granted`
            }
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={async () => {
              await queryClient.invalidateQueries({ queryKey: ['learner'] });
              if (courseSlug) {
                router.push(`/courses/${courseSlug}/learn` as any);
              } else {
                router.push('/dashboard' as any);
              }
            }}
            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base shadow-xs transition-all transform hover:-translate-y-0.5 cursor-pointer"
          >
            <PlayCircle className="w-5 h-5" />
            <span>{t('startCourse')}</span>
            <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={async () => {
              await queryClient.invalidateQueries({ queryKey: ['tickets'] });
              router.push('/tickets' as any);
            }}
            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3.5 rounded-xl bg-surface hover:bg-surface-elevated text-content-primary font-bold text-sm transition-all cursor-pointer"
          >
            <Ticket className="w-4 h-4 text-accent" />
            <span>{isRtl ? 'عرض تذاكر السحب' : 'View My Tickets'}</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. Failed / Expired / Canceled State: Recovery Actions (Decision D-7)
  const isCanceledParam = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('canceled') === 'true';

  if (isFailed || isExpired || isCanceledParam) {
    const latestGateway = data?.latest_transaction?.gateway || initialGateway;
    const failureDesc = isCanceledParam && !data?.latest_transaction?.error_message
      ? (isRtl 
          ? 'تم إلغاء جلسة الدفع عبر البطاقة. بيانات طلبك محفوظة، ويمكنك إعادة المحاولة أو تجربة طريقة دفع أخرى.' 
          : 'Payment session was cancelled. Your order is preserved; you can retry below or switch payment methods.')
      : isExpired && !data?.latest_transaction?.error_message
        ? (isRtl
            ? 'انتهت صلاحية جلسة الدفع السابقة. بيانات طلبك محفوظة، ويمكنك بدء جلسة دفع جديدة فوراً.'
            : 'The previous payment session expired. Your order is preserved; you can start a fresh payment session below.')
        : (data?.latest_transaction?.error_message || t('paymentFailedDesc'));

    return (
      <div className="p-6 rounded-2xl bg-surface-secondary text-center animate-in fade-in duration-200">
        <div className="inline-flex items-center justify-center text-danger mb-3">
          <AlertCircle className="w-12 h-12" />
        </div>

        <h3 className="text-lg font-black text-content-primary mb-1">
          {isCanceledParam
            ? (isRtl ? 'تم إلغاء عملية الدفع' : 'Payment Cancelled')
            : isExpired
              ? (isRtl ? 'انتهت صلاحية جلسة الدفع' : 'Payment Session Expired')
              : t('paymentFailedTitle')}
        </h3>

        <p className="text-xs sm:text-sm text-content-secondary max-w-md mx-auto mb-5">
          {failureDesc}
        </p>

        {retryError && (
          <div className="p-3 mb-4 rounded-xl bg-surface text-danger text-xs font-semibold">
            {retryError}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {/* Retry current gateway */}
          <button
            type="button"
            disabled={isRetrying}
            onClick={() => handleRetryPayment(latestGateway)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-xs transition-all disabled:opacity-50 cursor-pointer"
          >
            {isRetrying ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCw className="w-4 h-4" />
            )}
            <span>{t('retryPayment')}</span>
          </button>

          {/* Switch gateway */}
          {onGatewayChange && (
            <button
              type="button"
              onClick={onGatewayChange}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-surface hover:bg-surface-elevated text-content-primary font-bold text-sm transition-all cursor-pointer"
            >
              <WalletCards className="w-4 h-4 text-content-secondary" />
              <span>{t('switchGateway')}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // 3. Pending / Polling State
  return (
    <div className="p-6 rounded-2xl bg-surface-secondary text-center animate-in fade-in duration-200">
      <div className="inline-flex items-center justify-center text-amber-500 mb-3">
        <Loader2 className="w-10 h-10 animate-spin" />
      </div>

      <h3 className="text-base font-bold text-content-primary mb-1">
        {t('checkingPayment')}
      </h3>

      <p className="text-xs text-content-secondary max-w-sm mx-auto mb-3">
        {t('paymentPendingDesc')}
      </p>

      {isTimedOut && (
        <div className="p-3 mt-3 rounded-xl bg-surface text-content-secondary text-xs text-start">
          {t('timeoutNotice')}
        </div>
      )}

      {/* 1-Click Instant Mock Payment for Devs & Demo */}
      {isDemoOrPreview && (
        <div className="mt-4 p-4 rounded-xl bg-surface text-start space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary shrink-0" />
            <span className="text-xs font-bold text-content-primary">
              {isRtl ? 'بيئة تجريبية: محاكاة الدفع وتفعيل المحتوى' : 'Demo Mode: Instant Payment & Unlock'}
            </span>
          </div>
          <p className="text-[11px] text-content-secondary">
            {isRtl
              ? 'تأكيد الدفع التجريبي فوراً لتفعيل اشتراك الدورة، فتح جميع الأجزاء المغلقة، وإصدار تذاكر السحب الترويجية في حسابك مباشرة دون انتظار البوابة.'
              : 'Instantly simulate successful payment to unlock all course parts and mint promotional tickets immediately without waiting for external gateway.'}
          </p>
          {simulateError && (
            <div className="p-2.5 rounded-lg bg-surface-secondary text-danger text-xs font-semibold">
              {simulateError}
            </div>
          )}
          <button
            type="button"
            disabled={isSimulating}
            onClick={handleSimulatePayment}
            className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSimulating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>
              {isRtl
                ? 'تأكيد الدفع التجريبي وتفعيل الدورة والتذاكر الآن ⚡'
                : 'Confirm Mock Payment & Unlock Everything Now ⚡'}
            </span>
          </button>
        </div>
      )}

      <div className="mt-4 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => refetch()}
          className="text-xs font-semibold text-content-secondary hover:text-content-primary inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{isRtl ? 'تحديث يدوي للحالة' : 'Refresh status'}</span>
        </button>
      </div>
    </div>
  );
}

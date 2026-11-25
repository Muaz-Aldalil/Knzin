'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import { X, Ticket, Loader2, PauseCircle } from 'lucide-react';
import LegalShieldCheckbox from './LegalShieldCheckbox';
import { QuizAnswers } from './AntiPiracyQuizModal';
import { PaymentGatewayType } from './PaymentGatewaySelector';
import { useCheckout } from '@/hooks/useCheckout';
import { useAuth } from '@/hooks/useAuth';
import { getPreferredLoginPath } from '@/lib/admin/device';
import { apiClient, ApiError } from '@/lib/api-client';
import { getUserErrorMessage } from '@/lib/user-error';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

export interface CheckoutItemData {
  courseId: string;
  courseTitle: string;
  itemType: 'bundle' | 'part';
  partId?: string;
  partNumber?: number;
  partTitle?: string;
  priceCents: number;
  promotionalTickets: number;
  displayPriceLabel: string;
}

interface CheckoutBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  item: CheckoutItemData;
  alreadyEntitled?: boolean;
}

export default function CheckoutBottomSheet({
  isOpen,
  onClose,
  item,
  alreadyEntitled = false,
}: CheckoutBottomSheetProps) {
  const t = useTranslations('checkout');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const router = useRouter();

  // Presentation-level visibility switchboard (hidden-by-default; strict === true).
  const featureFlags = useFeatureFlags();

  const { shouldRender, dataState } = useAnimatedPresence(isOpen, 200);

  const { user, isLoggedIn } = useAuth();

  const [legalAgreed, setLegalAgreed] = useState(false);
  const [legalError, setLegalError] = useState<string | null>(null);

  const [selectedGateway, setSelectedGateway] = useState<PaymentGatewayType>('stripe');
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
  const [paymentPausedError, setPaymentPausedError] = useState<string | null>(null);
  const isSubmittingRef = useRef<boolean>(false);
  const [checkoutIdempotencyKey, setCheckoutIdempotencyKey] = useState<string>(() => {
    return typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  });

  const { createOrder, isLoading, error: apiError } = useCheckout();
  const [mounted, setMounted] = useState(false);

  const { data: availability } = useQuery<{ payments_paused: boolean }>({
    queryKey: ['payments', 'availability'],
    queryFn: () => apiClient<{ payments_paused: boolean }>('/payments/availability'),
    enabled: isOpen,
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  const paymentsPaused = availability?.payments_paused === true;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset idempotency key per checkout session on open
  useEffect(() => {
    if (isOpen) {
      isSubmittingRef.current = false;
      setPaymentPausedError(null);
      setCheckoutIdempotencyKey(
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
      );
    }
  }, [isOpen, item?.courseId, item?.partId, item?.itemType]);

  // Lock body scroll when dialog is open to prevent underlying page from scrolling
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  // Dismiss on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!shouldRender || !mounted) return null;

  const handleSignInRedirect = () => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('knzin_pending_checkout', JSON.stringify(item));
      }
    } catch {}
    onClose();
    const baseLoginPath = getPreferredLoginPath(); // '/admin/login' on Admin Devices, '/auth/login' for learners
    router.push(
      `${baseLoginPath}?redirect=${encodeURIComponent(
        typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/'
      )}` as any
    );
  };

  const executeCheckout = async (answersToUse: QuizAnswers) => {
    if (isSubmittingRef.current || isLoading || isInitiatingPayment) {
      return;
    }
    if (alreadyEntitled) {
      setLegalError(
        isRtl
          ? 'أنت تمتلك هذه الدورة أو هذا الجزء بالفعل ولا داعي لإعادة الشراء.'
          : 'You already own this course or lesson part.'
      );
      return;
    }

    setLegalError(null);

    if (!isLoggedIn || !user) {
      handleSignInRedirect();
      return;
    }

    isSubmittingRef.current = true;
    const cleanEmail = (user.email || '').trim().toLowerCase();

    try {
      const order = await createOrder({
        email: cleanEmail,
        course_id: item.courseId,
        item_type: item.itemType,
        course_part_id: item.partId || null,
        quiz_answers: answersToUse,
        idempotency_key: checkoutIdempotencyKey,
      });

      if (cleanEmail) {
        localStorage.setItem('knzin_guest_email', cleanEmail);
      }

      // Immediately initiate gateway checkout session (Feature 007 - US5)
      try {
        setIsInitiatingPayment(true);
        const payResult = await apiClient<{
          checkout_url?: string;
          gateway_transaction_id?: string;
          data?: {
            checkout_url?: string;
            gateway_transaction_id?: string;
          };
        }>(`/checkout/orders/${order.order_number}/pay`, {
          method: 'POST',
          body: JSON.stringify({
            gateway: selectedGateway,
            locale,
            ...(cleanEmail ? { email: cleanEmail } : {}),
          }),
        });

        const checkoutUrl = payResult?.checkout_url || payResult?.data?.checkout_url;

        // For live external gateways (e.g. Stripe, ZainCash, AsiaHawala), redirect to provider portal
        if (selectedGateway !== 'simulator' && checkoutUrl && !checkoutUrl.startsWith('/')) {
          onClose();
          window.location.href = checkoutUrl;
          return;
        }
      } catch (payErr: unknown) {
        const apiErr = payErr instanceof ApiError ? payErr : null;
        if (apiErr?.code === 'ERR_PAYMENTS_PAUSED') {
          setPaymentPausedError(
            getUserErrorMessage(
              apiErr,
              locale,
              'بوابة الدفع متوقفة مؤقتاً للصيانة. يرجى المحاولة لاحقاً.',
              'Payments are temporarily paused for maintenance. Please try again later.',
              'checkout'
            )
          );
          return;
        }
        console.error('Failed to initiate payment gateway, navigating to summary:', payErr);
      } finally {
        setIsInitiatingPayment(false);
      }

      // Close bottom sheet, scroll to top, and navigate to order summary
      onClose();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      router.push(`/order-summary/${order.order_number}` as any);
    } catch {
      // Error handled by useCheckout hook
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current || isLoading || isInitiatingPayment || paymentsPaused) {
      return;
    }
    setLegalError(null);
    setPaymentPausedError(null);

    if (alreadyEntitled) {
      setLegalError(
        isRtl
          ? 'أنت تمتلك هذه الدورة أو هذا الجزء بالفعل ولا داعي لإعادة الشراء.'
          : 'You already own this course or lesson part.'
      );
      return;
    }

    if (!isLoggedIn || !user) {
      handleSignInRedirect();
      return;
    }

    if (!legalAgreed) {
      setLegalError(t('legalShieldRequired'));
      return;
    }

    const defaultAnswers: QuizAnswers = {
      experience_level: 'beginner',
      learning_goal: 'career_growth',
      weekly_hours: '3_to_5',
    };

    await executeCheckout(defaultAnswers);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-dialog-title"
      data-slot="dialog-overlay"
      data-state={dataState}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:duration-200 data-[state=closed]:duration-150"
    >
      <div
        data-slot="dialog-content"
        data-state={dataState}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-surface border-t sm:border border-border-subtle rounded-t-3xl sm:rounded-2xl shadow-2xl p-6 max-h-[90dvh] overflow-y-auto data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:slide-in-from-bottom sm:data-[state=open]:slide-in-from-bottom-2 sm:data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-bottom sm:data-[state=closed]:slide-out-to-bottom-2 sm:data-[state=closed]:zoom-out-95 data-[state=open]:duration-240 data-[state=closed]:duration-180"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
          <h2 id="checkout-dialog-title" className="text-lg font-extrabold text-content-primary">
            {t('title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="mt-4 space-y-5">
          {/* 1. Course / Part Summary & USD Price */}
          <div data-testid="checkout-step-summary" className="p-4 rounded-xl bg-surface-secondary">
            <div className="text-xs text-content-secondary font-semibold mb-1">
              {item.itemType === 'bundle' ? t('bundleLabel') : t('partLabel', { number: item.partNumber ?? 1 })}
            </div>
            <div className="text-sm font-bold text-content-primary">
              {item.courseTitle}
            </div>
            {item.partTitle && (
              <div className="text-xs text-primary font-medium mt-0.5">
                {item.partTitle}
              </div>
            )}

            {/* USD-Only Price & Borderless Ticket Incentive (Law 1: NO-TEXT-BADGES).
                Ticket incentive hides while tickets-from-courses is deactivated. */}
            <div className="mt-3 pt-3 border-t border-border-subtle flex items-center justify-between text-xs">
              <div className="tabular-nums">
                <span className="text-content-secondary">{t('totalUsd')} </span>
                <bdi dir="ltr" className="font-extrabold text-content-primary font-mono text-sm">
                  ${(item.priceCents / 100).toFixed(2)} USD
                </bdi>
              </div>
              {featureFlags.tickets_from_courses && (
                <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-brand-gold font-bold tabular-nums">
                  <Ticket className="w-3.5 h-3.5" />
                  <span>{item.promotionalTickets} {tCommon('ticket')}</span>
                </span>
              )}
            </div>
          </div>

          {/* 2. Required Legal Shield Acknowledgment & Terms/Privacy Checkbox (Single Payment Method — No Gateway Selector) */}
          <div data-testid="checkout-step-acknowledgment">
            <LegalShieldCheckbox
              checked={legalAgreed}
              onChange={setLegalAgreed}
              error={legalError}
            />
          </div>

          {/* Paused Gateway Maintenance Notice */}
          {paymentsPaused && (
            <div
              data-testid="checkout-payments-paused-notice"
              className="p-3.5 rounded-xl bg-surface-secondary border border-border-subtle flex items-start gap-2.5 text-xs text-content-primary leading-relaxed"
            >
              <PauseCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                {isRtl
                  ? 'بوابة الدفع متوقفة مؤقتاً للصيانة. يرجى المحاولة لاحقاً.'
                  : 'Payments are temporarily paused for maintenance. Please try again later.'}
              </span>
            </div>
          )}

          {/* Global API Error */}
          {(paymentPausedError || apiError) && (
            <div className="p-3 rounded-xl bg-surface-secondary text-danger text-xs font-medium">
              {paymentPausedError || apiError || t('checkoutFailed')}
            </div>
          )}

          {/* 4. Primary Action Button (المتابعة للدفع / Proceed to Pay) */}
          <button
            type="submit"
            data-testid="checkout-submit-button"
            disabled={isLoading || isInitiatingPayment || paymentsPaused}
            className="w-full py-3.5 px-4 min-h-11 rounded-xl bg-primary hover:bg-primary-hover text-white font-extrabold text-sm transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {paymentsPaused ? (
              <span>{isRtl ? 'الدفع متوقف مؤقتاً' : 'Payments Temporarily Paused'}</span>
            ) : isLoading || isInitiatingPayment ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {isInitiatingPayment
                    ? (isRtl ? 'جاري توجيهك لبوابة الدفع...' : 'Redirecting to payment...')
                    : (isRtl ? 'جاري معالجة الطلب...' : 'Processing Order...')}
                </span>
              </>
            ) : (
              <span>
                {isRtl ? 'المتابعة للدفع' : 'Proceed to Pay'}
              </span>
            )}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}

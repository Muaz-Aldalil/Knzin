'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import { X, Ticket, Loader2 } from 'lucide-react';
import LegalShieldCheckbox from './LegalShieldCheckbox';
import { QuizAnswers } from './AntiPiracyQuizModal';
import PaymentGatewaySelector, { PaymentGatewayType } from './PaymentGatewaySelector';
import { useCheckout } from '@/hooks/useCheckout';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api-client';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';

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
  const { shouldRender, dataState } = useAnimatedPresence(isOpen, 200);

  const { user, isLoggedIn } = useAuth();

  const [legalAgreed, setLegalAgreed] = useState(false);
  const [legalError, setLegalError] = useState<string | null>(null);

  const isSimulatorAllowed =
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_PAYMENT_SIMULATOR === 'true';

  const [selectedGateway, setSelectedGateway] = useState<PaymentGatewayType>(() => {
    return isSimulatorAllowed ? 'simulator' : 'stripe';
  });
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
  const isSubmittingRef = useRef<boolean>(false);
  const [checkoutIdempotencyKey, setCheckoutIdempotencyKey] = useState<string>(() => {
    return typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  });

  const { createOrder, isLoading, error: apiError } = useCheckout();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset idempotency key per checkout session on open
  useEffect(() => {
    if (isOpen) {
      isSubmittingRef.current = false;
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
    router.push(
      `/auth/login?redirect=${encodeURIComponent(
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
      } catch (payErr) {
        console.error('Failed to initiate payment gateway, navigating to summary:', payErr);
      } finally {
        setIsInitiatingPayment(false);
      }

      // Close bottom sheet, scroll to top, and navigate to order summary
      onClose();
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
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
    if (isSubmittingRef.current || isLoading || isInitiatingPayment) {
      return;
    }
    setLegalError(null);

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

            {/* USD-Only Price & Borderless Ticket Incentive (Law 1: NO-TEXT-BADGES) */}
            <div className="mt-3 pt-3 border-t border-border-subtle flex items-center justify-between text-xs">
              <div className="tabular-nums">
                <span className="text-content-secondary">{t('totalUsd')} </span>
                <bdi dir="ltr" className="font-extrabold text-content-primary font-mono text-sm">
                  ${(item.priceCents / 100).toFixed(2)} USD
                </bdi>
              </div>
              <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-brand-gold font-bold tabular-nums">
                <Ticket className="w-3.5 h-3.5" />
                <span>{item.promotionalTickets} {tCommon('ticket')}</span>
              </span>
            </div>
          </div>

          {/* 2. Payment Method Selection (100% USD) */}
          <div data-testid="checkout-step-payment-methods">
            <PaymentGatewaySelector
              selectedGateway={selectedGateway}
              onSelectGateway={setSelectedGateway}
              amountIqd={item.itemType === 'bundle' ? 10 : 2}
              amountUsdCents={item.itemType === 'bundle' ? 1000 : 200}
              disabled={isLoading || isInitiatingPayment}
            />
          </div>

          {/* 3. Required Legal Shield Acknowledgment Checkbox */}
          <div data-testid="checkout-step-acknowledgment">
            <LegalShieldCheckbox
              checked={legalAgreed}
              onChange={setLegalAgreed}
              error={legalError}
            />
          </div>

          {/* Global API Error */}
          {apiError && (
            <div className="p-3 rounded-xl bg-surface-secondary text-danger text-xs font-medium">
              {apiError || t('checkoutFailed')}
            </div>
          )}

          {/* 4. Primary Action Button (المتابعة للدفع / Proceed to Pay) */}
          <button
            type="submit"
            data-testid="checkout-submit-button"
            disabled={isLoading || isInitiatingPayment}
            className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-extrabold text-sm transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading || isInitiatingPayment ? (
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

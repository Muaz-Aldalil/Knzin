'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import { X, Ticket, Mail, ShieldAlert, Sparkles, Loader2, LogIn, UserCheck } from 'lucide-react';
import LegalShieldCheckbox from './LegalShieldCheckbox';
import AntiPiracyQuizModal, { QuizAnswers } from './AntiPiracyQuizModal';
import PaymentGatewaySelector, { PaymentGatewayType } from './PaymentGatewaySelector';
import { useCheckout } from '@/hooks/useCheckout';
import { useAuth } from '@/hooks/useAuth';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { apiClient } from '@/lib/api-client';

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
}

export default function CheckoutBottomSheet({
  isOpen,
  onClose,
  item,
}: CheckoutBottomSheetProps) {
  const t = useTranslations('checkout');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const isAr = locale === 'ar';
  const router = useRouter();

  const { data: cmsData } = useSiteWideCms();
  const cartCms = cmsData?.sections?.checkout_cart;

  const { user, isLoggedIn } = useAuth();

  const [email, setEmail] = useState('');
  const [legalAgreed, setLegalAgreed] = useState(false);
  const [legalError, setLegalError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswers | null>(null);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  const isSimulatorAllowed =
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_PAYMENT_SIMULATOR === 'true';

  const [selectedGateway, setSelectedGateway] = useState<PaymentGatewayType>(() => {
    return isSimulatorAllowed ? 'simulator' : 'stripe';
  });
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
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

  // Pre-fill email with authenticated user email
  useEffect(() => {
    if (user?.email) {
      setEmail(user.email);
    }
  }, [user]);

  // Reset idempotency key per checkout session on open
  useEffect(() => {
    if (isOpen) {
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

  if (!isOpen || !mounted) return null;

  const handleSignInRedirect = () => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('knzin_pending_checkout', JSON.stringify(item));
      }
    } catch { }
    onClose();
    router.push(`/auth/login?redirect=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : '/')}` as any);
  };

  const executeCheckout = async (answersToUse: QuizAnswers) => {
    setLegalError(null);
    setEmailError(null);
    setQuizError(null);

    const cleanEmail = (isLoggedIn && user?.email ? user.email : email).trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setEmailError(isRtl ? 'يرجى إدخال بريد إلكتروني صالح' : 'Please enter a valid email address');
      return;
    }

    try {
      const order = await createOrder({
        email: cleanEmail,
        course_id: item.courseId,
        item_type: item.itemType,
        course_part_id: item.partId || null,
        quiz_answers: answersToUse,
        idempotency_key: checkoutIdempotencyKey,
      });

      // Save email for session continuity
      localStorage.setItem('knzin_guest_email', cleanEmail);

      // Immediately initiate gateway checkout session (Feature 007 - US5)
      try {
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
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLegalError(null);
    setEmailError(null);
    setQuizError(null);

    // 1. Email check
    const cleanEmail = (isLoggedIn && user?.email ? user.email : email).trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setEmailError(isRtl ? 'يرجى إدخال بريد إلكتروني صالح' : 'Please enter a valid email address');
      return;
    }

    // 2. Legal Shield affirmative checkbox check
    if (!legalAgreed) {
      setLegalError(t('legalShieldRequired'));
      return;
    }

    const defaultAnswers: QuizAnswers = quizAnswers || {
      experience_level: 'beginner',
      learning_goal: 'career_growth',
      weekly_hours: '3_to_5',
    };

    await executeCheckout(defaultAnswers);
  };

  const usdPriceFormatted = `$${((item.itemType === 'bundle' ? 1000 : 200) / 100).toFixed(2)}`;

  return createPortal(
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-dialog-title"
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg bg-surface border-t sm:border border-border-subtle rounded-t-3xl sm:rounded-2xl shadow-2xl p-6 max-h-[90dvh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
            <h2 id="checkout-dialog-title" className="text-lg font-extrabold text-content-primary">
              {t('title')}
            </h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form noValidate onSubmit={handleSubmit} className="mt-4 space-y-5">
            {/* Item Summary Card */}
            <div className="p-4 rounded-xl bg-surface-secondary">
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

            {/* CMS Included Ticket Reassurance & Trust Notice */}
            {cartCms && cartCms.is_visible !== false && (
              <div className="p-3.5 rounded-xl bg-surface-secondary/70 flex items-start gap-2.5">
                <Ticket className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5 text-start">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-content-primary">
                      {(isAr ? cartCms.trust_headline_ar : cartCms.trust_headline_en) || (isRtl ? 'ضمان كَنزين الرقمي الموثق' : 'KNZiN Verified Digital Guarantee')}
                    </span>
                  </div>
                  <p className="text-brand-gold font-medium leading-relaxed text-[11px] pt-0.5">
                    {isRtl
                      ? 'تُودع تذاكر السحب المرفقة فوراً في محفظتك وتدخل تلقائياً في السحب اليومي والأسبوعي والشهري.'
                      : 'Included draw tickets are credited immediately to your wallet and enter the Daily, Weekly, and Monthly draws.'}
                  </p>
                </div>
              </div>
            )}

            {/* Authentication Gate or Verified User Card (Law 1 & Law 2 compliant) */}
            {isLoggedIn && user ? (
              <div className="p-3.5 rounded-xl bg-surface-secondary flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div className="min-w-0 truncate text-start">
                    <span className="text-xs font-bold text-content-primary block truncate">
                      {user.displayName || user.email}
                    </span>
                    <span className="text-[11px] text-content-secondary block truncate">
                      {user.email}
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-[11px] font-bold text-emerald-400 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  <span>{isRtl ? 'حساب معتمد' : 'Verified'}</span>
                </span>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-surface-secondary space-y-3">
                <div className="flex items-start gap-2.5 text-start">
                  <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-content-primary">
                      {isRtl ? 'تسجيل الدخول مطلوب لربط مشترياتك وتذاكرك' : 'Sign in to link your purchase & tickets'}
                    </h4>
                    <p className="text-[11px] text-content-secondary mt-0.5">
                      {isRtl
                        ? 'يرجى تسجيل الدخول أو إدخال بريدك لضمان إيداع تذاكر السحب المرفقة ومحتوى الدورة باسمك.'
                        : 'Sign in to ensure your included draw tickets and course access are credited to your account.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignInRedirect}
                  className="w-full py-2.5 px-3 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isRtl ? 'تسجيل الدخول / إنشاء حساب' : 'Sign In / Register'}</span>
                </button>
              </div>
            )}

            {/* Email Field (Only editable if not logged in) */}
            {!isLoggedIn && (
              <div>
                <label htmlFor="checkout_email" className="block text-xs font-bold text-content-primary mb-1.5">
                  {t('emailLabel')}
                </label>
                <div className="relative" dir="ltr">
                  <Mail className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted pointer-events-none" />
                  <input
                    id="checkout_email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('emailPlaceholder')}
                    required
                    className={`w-full py-2.5 ps-9 pe-3.5 text-xs rounded-xl border bg-surface text-content-primary placeholder-content-muted focus:outline-none focus:ring-2 transition-colors ${emailError
                        ? 'border-danger focus:ring-danger/40'
                        : 'border-border-subtle focus:ring-primary/40'
                      }`}
                  />
                </div>
                {emailError && (
                  <p className="text-danger text-[11px] mt-1 font-semibold">{emailError}</p>
                )}
              </div>
            )}

            {/* Payment Gateway Selector (100% USD) */}
            <div>
              <PaymentGatewaySelector
                selectedGateway={selectedGateway}
                onSelectGateway={setSelectedGateway}
                amountIqd={item.itemType === 'bundle' ? 10 : 2}
                amountUsdCents={item.itemType === 'bundle' ? 1000 : 200}
                disabled={isLoading || isInitiatingPayment}
              />
            </div>

            {/* Canonical Legal Shield Checkbox */}
            <div>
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

            {/* Submit Button (100% USD-Only) */}
            <button
              type="submit"
              disabled={isLoading || isInitiatingPayment}
              className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-extrabold text-sm transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading || isInitiatingPayment ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {isInitiatingPayment
                      ? (isRtl ? 'جاري توجيهك لبوابة الدفع...' : 'Redirecting to payment...')
                      : (isRtl ? 'جاري معالجة الطلب...' : 'Processing Order...')
                    }
                  </span>
                </>
              ) : (
                <span className="font-mono tabular-nums">
                  {isRtl
                    ? `الانتقال للدفع الآن (${usdPriceFormatted} USD)`
                    : `Proceed to Pay (${usdPriceFormatted} USD)`}
                </span>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Anti-Piracy Diagnostic Quiz Modal */}
      <AntiPiracyQuizModal
        isOpen={isQuizModalOpen}
        onClose={() => setIsQuizModalOpen(false)}
        onComplete={async (answers) => {
          setQuizAnswers(answers);
          setQuizError(null);
          setIsQuizModalOpen(false);
          setLegalAgreed(true);

          const cleanEmail = (isLoggedIn && user?.email ? user.email : email).trim().toLowerCase();
          if (cleanEmail && cleanEmail.includes('@') && cleanEmail.includes('.')) {
            await executeCheckout(answers);
          }
        }}
      />
    </>,
    document.body
  );
}

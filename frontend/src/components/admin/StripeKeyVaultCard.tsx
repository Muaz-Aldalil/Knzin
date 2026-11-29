'use client';

/**
 * Purpose: Protected-Owner-only Stripe API Key Vault & Gateway Pause/Resume card behind a Security Question gate.
 * Reused In: frontend/src/app/[locale]/admin/settings/page.tsx (rendered strictly when user.is_protected_owner === true).
 * Key Props/Inputs: None (reads authoritative status from /api/v1/admin/settings/payment-gateway).
 */

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { useAdminPaymentGateway } from '@/hooks/admin/useAdminPaymentGateway';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { StripeGatewayPauseSection } from '@/components/admin/StripeGatewayPauseSection';
import { StripeVaultStatusSummary } from '@/components/admin/StripeVaultStatusSummary';
import { FieldError, extractApiFieldErrors, fieldInputClass } from '@/components/ui/field-error';
import { getUserErrorMessage } from '@/lib/user-error';

export function StripeKeyVaultCard() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();
  const {
    status,
    isLoading,
    isError,
    error,
    refetch,
    rotateStripeKey,
    isRotating,
    toggleStripePause,
    isTogglingPause,
  } = useAdminPaymentGateway(true);

  const securityInputRef = useRef<HTMLInputElement | null>(null);
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [stripeApiKey, setStripeApiKey] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingPauseTarget, setPendingPauseTarget] = useState<boolean | null>(null);

  const isBusy = isRotating || isTogglingPause;

  const clearField = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setBannerError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!status?.security_question || isBusy) return;

    const nextErrors: Record<string, string> = {};
    const cleanAnswer = securityAnswer.trim();
    const cleanKey = stripeApiKey.trim();

    if (!cleanAnswer) {
      nextErrors.security_answer = isAr
        ? 'يرجى الإجابة على السؤال الأمني أولاً للتحقق من هويتك.'
        : 'Please answer your security question first to verify your identity.';
    }

    if (!cleanKey) {
      nextErrors.stripe_api_key = isAr
        ? 'يرجى إدخال مفتاح Stripe API (يُفضّل المفتاح المقيّد rk_live_...).'
        : 'Please enter a Stripe API key (Restricted Key rk_live_... recommended).';
    } else if (cleanKey.startsWith('pk_')) {
      nextErrors.stripe_api_key = isAr
        ? 'هذا مفتاح عام (pk_...). يرجى إدخال المفتاح المقيّد (rk_live_...) أو السري (sk_live_...).'
        : 'This is a Publishable Key (pk_...). Please enter a Restricted Key (rk_live_...) or Secret Key (sk_live_...).';
    } else if (!/^(rk|sk)_(live|test)_[A-Za-z0-9]{16,}$/.test(cleanKey)) {
      nextErrors.stripe_api_key = isAr
        ? 'صيغة المفتاح غير صالحة. يجب أن يبدأ بـ rk_live_ أو sk_live_.'
        : 'Invalid Stripe key format. Expected rk_live_... or sk_live_....';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSuccessMessage(null);
      return;
    }

    setFieldErrors({});
    setBannerError(null);
    setSuccessMessage(null);

    try {
      const updated = await rotateStripeKey({
        question_index: status.security_question.index,
        security_answer: cleanAnswer,
        stripe_api_key: cleanKey,
      });

      // Immediately clear sensitive inputs from memory after persistence
      setSecurityAnswer('');
      setStripeApiKey('');
      setShowAnswer(false);
      setShowKey(false);

      const suffix = updated.key_last4 ? `••••${updated.key_last4}` : '';
      const msg = updated.is_paused
        ? isAr
          ? `تم التحقق المباشر من مفتاح Stripe وتشفيره بنجاح (${suffix}). لا تزال البوابة متوقفة مؤقتاً حتى تضغط "استئناف بوابة الدفع".`
          : `Stripe API key verified live and encrypted (${suffix}). The gateway remains paused until you click Resume.`
        : isAr
          ? `تم التحقق المباشر من مفتاح Stripe وتشفيره وتفعيله بنجاح (${suffix}).`
          : `Stripe API key verified live, encrypted, and activated (${suffix}).`;
      setSuccessMessage(msg);
      showSuccess(msg);
    } catch (err: unknown) {
      const fallbackAr = 'تعذّر التحقق من مفتاح Stripe أو حفظه. لم يتم تعديل المفتاح الحالي.';
      const fallbackEn = 'Failed to verify or save the Stripe API key. Existing credentials were not changed.';
      const resolvedMsg = getUserErrorMessage(err, locale, fallbackAr, fallbackEn, 'save');
      const { fieldErrors: parsedFieldErrors } = extractApiFieldErrors(err, 'stripe_api_key', resolvedMsg);

      if (parsedFieldErrors.security_answer || parsedFieldErrors.stripe_api_key) {
        setFieldErrors(parsedFieldErrors);
      } else {
        setBannerError(resolvedMsg);
      }
      showError(err);
    }
  };

  const handleRequestPauseToggle = () => {
    if (!status?.security_question || isBusy) return;

    if (!securityAnswer.trim()) {
      setFieldErrors((prev) => ({
        ...prev,
        security_answer: isAr
          ? 'يرجى الإجابة على السؤال الأمني أعلاه أولاً قبل إيقاف أو استئناف بوابة الدفع.'
          : 'Please answer your security question above first before pausing or resuming payments.',
      }));
      setSuccessMessage(null);
      securityInputRef.current?.focus();
      return;
    }

    setFieldErrors((prev) => {
      if (!prev.security_answer) return prev;
      const next = { ...prev };
      delete next.security_answer;
      return next;
    });
    setPendingPauseTarget(!status.is_paused);
  };

  const handleConfirmPauseToggle = async () => {
    if (!status?.security_question || pendingPauseTarget === null || isBusy) return;

    const targetPaused = pendingPauseTarget;
    setBannerError(null);
    setSuccessMessage(null);

    try {
      await toggleStripePause({
        question_index: status.security_question.index,
        security_answer: securityAnswer.trim(),
        paused: targetPaused,
      });

      setPendingPauseTarget(null);
      setSecurityAnswer('');
      setShowAnswer(false);

      const msg = targetPaused
        ? isAr
          ? 'تم إيقاف بوابة الدفع Stripe مؤقتاً. تم منع الطلبات الجديدة مع الحفاظ على مفتاحك واستكمال المدفوعات الجارية.'
          : 'Stripe payment gateway is now paused. New checkouts are blocked while your key stays saved and in-flight payments still finish.'
        : isAr
          ? 'تم استئناف بوابة الدفع Stripe بنجاح وأصبحت عمليات الشراء الجديدة متاحة الآن.'
          : 'Stripe payment gateway has been resumed and new checkouts are now active.';
      setSuccessMessage(msg);
      showSuccess(msg);
    } catch (err: unknown) {
      setPendingPauseTarget(null);
      const fallbackAr = 'تعذّر تحديث حالة بوابة الدفع Stripe حالياً.';
      const fallbackEn = 'Failed to update Stripe payment gateway status right now.';
      const resolvedMsg = getUserErrorMessage(err, locale, fallbackAr, fallbackEn, 'save');
      const { fieldErrors: parsedFieldErrors } = extractApiFieldErrors(err, 'security_answer', resolvedMsg);

      if (parsedFieldErrors.security_answer) {
        setFieldErrors(parsedFieldErrors);
      } else {
        setBannerError(resolvedMsg);
      }
      showError(err);
    }
  };

  const statusDotClass = status?.is_paused
    ? 'bg-amber-500'
    : status?.configured
      ? 'bg-emerald-500'
      : 'bg-amber-500';
  const statusTextClass = status?.is_paused
    ? 'text-amber-500'
    : status?.configured
      ? 'text-emerald-500'
      : 'text-amber-500';
  const statusLabel = status?.is_paused
    ? isAr
      ? 'متوقف مؤقتاً (الدفع معطّل)'
      : 'Paused (Payments Disabled)'
    : status?.configured
      ? isAr
        ? 'مفعّل ومشفر'
        : 'Configured'
      : isAr
        ? 'غير مهيأ بعد'
        : 'Not Configured';

  return (
    <section
      className="max-w-3xl p-6 rounded-2xl bg-surface-card border border-border-subtle shadow-xs space-y-6"
      data-testid="stripe-key-vault-card"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-content-primary flex items-center gap-2">
            <Lock className="w-5 h-5 text-primary shrink-0" />
            <span>{isAr ? 'خزينة مفتاح بوابة الدفع Stripe' : 'Stripe Payment Key Vault'}</span>
          </h3>
          <p className="text-xs text-content-secondary leading-relaxed">
            {isAr
              ? 'متاح لمالك المنصة الأساسي والمشرفين المصرّح لهم منه فقط. يتم التحقق من المفتاح مباشرة مع Stripe قبل تشفيره (AES-256) وحفظه دون إعادة عرضه في المتصفح مطلقاً.'
              : 'Restricted to the Protected Owner and owner-authorized payment admins only. Keys are verified live against Stripe, encrypted at rest (AES-256), and never echoed back to the browser.'}
          </p>
        </div>

        {status && (
          <div
            className="inline-flex items-center gap-2 bg-transparent border-0 p-0 text-xs font-bold"
            data-testid="stripe-vault-status-indicator"
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass}`} />
            <span className={statusTextClass}>{statusLabel}</span>
          </div>
        )}
      </div>

      {isLoading && (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-content-secondary">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>{isAr ? 'جارِ فحص حالة خزينة Stripe...' : 'Checking Stripe vault status...'}</span>
        </div>
      )}

      {!isLoading && isError && (
        <div className="p-4 rounded-xl bg-surface border border-border-subtle flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-content-primary">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>
              {getUserErrorMessage(
                error,
                locale,
                'تعذّر تحميل حالة خزينة Stripe حالياً.',
                'Unable to load Stripe vault status right now.',
                'load'
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-11 rounded-xl bg-surface-elevated border border-border-subtle text-xs font-semibold text-content-primary hover:bg-surface-secondary transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      )}

      {!isLoading && !isError && status && (
        <>
          <StripeVaultStatusSummary status={status} locale={locale} />

          {successMessage && (
            <div
              className="p-4 rounded-xl bg-surface border border-border-subtle text-content-primary text-xs sm:text-sm flex items-center gap-3"
              data-testid="stripe-vault-success"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500" />
              <span>{successMessage}</span>
            </div>
          )}

          {bannerError && (
            <div
              className="p-4 rounded-xl bg-surface border border-border-subtle text-content-primary text-xs sm:text-sm flex items-center gap-3"
              data-testid="stripe-vault-error"
            >
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-500" />
              <span>{bannerError}</span>
            </div>
          )}

          {!status.has_security_questions || !status.security_question ? (
            <div className="p-4 rounded-xl bg-surface border border-border-subtle space-y-3 text-xs sm:text-sm">
              <p className="text-content-primary font-semibold">
                {isAr
                  ? 'يلزم تفعيل الأسئلة الأمنية الثلاثة لحسابك أولاً قبل إدخال مفتاح Stripe أو التحكم في إيقاف البوابة.'
                  : 'You must configure your 3 Admin Security Questions before rotating a Stripe key or pausing payments.'}
              </p>
              <Link
                href={`/${locale}/profile`}
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-11 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs transition-colors"
              >
                {isAr ? 'إعداد الأسئلة الأمنية من الملف الشخصي' : 'Set Up Security Questions in Profile'}
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {/* 1. Shared Security Question Gate Above Both Actions */}
              <div className="space-y-2">
                <label
                  htmlFor="stripe-vault-security-answer"
                  className="text-sm font-bold text-content-primary flex items-start gap-2"
                >
                  <HelpCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{status.security_question.question_text}</span>
                </label>

                <div className="relative">
                  <input
                    ref={securityInputRef}
                    id="stripe-vault-security-answer"
                    type={showAnswer ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    value={securityAnswer}
                    onChange={(e) => {
                      setSecurityAnswer(e.target.value);
                      clearField('security_answer');
                    }}
                    placeholder={
                      isAr ? 'أدخل إجابة السؤال الأمني للمتابعة...' : 'Enter your security question answer...'
                    }
                    className={fieldInputClass(
                      Boolean(fieldErrors.security_answer),
                      'w-full ps-4 pe-11 py-2.5 min-h-11 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden'
                    )}
                    data-testid="input-stripe-security-answer"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAnswer((prev) => !prev)}
                    aria-label={showAnswer ? (isAr ? 'إخفاء الإجابة' : 'Hide answer') : (isAr ? 'إظهار الإجابة' : 'Show answer')}
                    className="absolute inset-y-0 end-0 px-3 flex items-center text-content-muted hover:text-content-primary transition-colors cursor-pointer"
                  >
                    {showAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <FieldError message={fieldErrors.security_answer} />
              </div>

              {/* Zone A: Single Write-Only Stripe API Key Rotation Form */}
              <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-4 border-t border-border-subtle" data-testid="stripe-key-vault-form">
                <div className="space-y-2">
                  <label
                    htmlFor="stripe-vault-api-key"
                    className="text-sm font-bold text-content-primary flex items-center gap-2"
                  >
                    <KeyRound className="w-4 h-4 text-primary shrink-0" />
                    <span>{isAr ? 'مفتاح Stripe API' : 'Stripe API Key'}</span>
                  </label>

                  <div className="relative" dir="ltr">
                    <input
                      id="stripe-vault-api-key"
                      type={showKey ? 'text' : 'password'}
                      dir="ltr"
                      autoComplete="off"
                      spellCheck={false}
                      value={stripeApiKey}
                      onChange={(e) => {
                        setStripeApiKey(e.target.value);
                        clearField('stripe_api_key');
                      }}
                      placeholder="rk_live_... or sk_live_..."
                      className={fieldInputClass(
                        Boolean(fieldErrors.stripe_api_key),
                        'w-full ps-4 pe-11 py-2.5 min-h-11 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary font-mono text-sm text-start focus:border-primary focus:outline-hidden'
                      )}
                      data-testid="input-stripe-api-key"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      aria-label={showKey ? (isAr ? 'إخفاء المفتاح' : 'Hide key') : (isAr ? 'إظهار المفتاح' : 'Show key')}
                      className="absolute inset-y-0 end-0 px-3 flex items-center text-content-muted hover:text-content-primary transition-colors cursor-pointer"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <FieldError message={fieldErrors.stripe_api_key} />

                  <p className="text-xs text-content-secondary leading-relaxed">
                    {isAr
                      ? 'يُوصى باستخدام مفتاح مقيّد (rk_live_...) بصلاحية Checkout Sessions (Write) فقط. لا تُدخل المفتاح العام (pk_...). يتم التفعيل فوراً بعد نجاح الفحص المباشر مع Stripe.'
                      : 'Recommended: use a Stripe Restricted Key (rk_live_...) scoped strictly to Checkout Sessions (Write). Do not enter a Publishable Key (pk_...). Activates immediately after live verification.'}
                  </p>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={isBusy || !securityAnswer.trim() || !stripeApiKey.trim()}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-11 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-colors disabled:opacity-50 cursor-pointer"
                    data-testid="submit-stripe-api-key"
                  >
                    {isRotating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{isAr ? 'جارِ التحقق المباشر والتشفير...' : 'Verifying Live & Encrypting...'}</span>
                      </>
                    ) : (
                      <span>{isAr ? 'تحقق وحفظ مفتاح Stripe' : 'Verify & Save Stripe Key'}</span>
                    )}
                  </button>
                </div>
              </form>

              {/* Zone B: Isolated Gateway Pause / Resume Control (Outside Key Form to Prevent Enter Ambiguity) */}
              <StripeGatewayPauseSection
                isPaused={status.is_paused}
                isBusy={isBusy}
                isTogglingPause={isTogglingPause}
                pendingPauseTarget={pendingPauseTarget}
                locale={locale}
                onRequestToggle={handleRequestPauseToggle}
                onConfirmToggle={() => void handleConfirmPauseToggle()}
                onCloseDialog={() => {
                  if (!isTogglingPause) {
                    setPendingPauseTarget(null);
                  }
                }}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}

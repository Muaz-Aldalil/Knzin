'use client';

/**
 * Purpose: Protected-Owner-only write-only Stripe API Key Vault card with Security Question gate above the single key input.
 * Reused In: frontend/src/app/[locale]/admin/settings/page.tsx (rendered strictly when user.is_protected_owner === true).
 * Key Props/Inputs: None (reads authoritative status from /api/v1/admin/settings/payment-gateway).
 */

import React, { useState } from 'react';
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
import { FieldError, extractApiFieldErrors, fieldInputClass } from '@/components/ui/field-error';
import { getUserErrorMessage } from '@/lib/user-error';
import { formatDate } from '@/lib/admin/format';

export function StripeKeyVaultCard() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();
  const { status, isLoading, isError, error, refetch, rotateStripeKey, isRotating } =
    useAdminPaymentGateway(true);

  const [securityAnswer, setSecurityAnswer] = useState('');
  const [stripeApiKey, setStripeApiKey] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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
    if (!status?.security_question) return;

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
      const msg = isAr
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
            <span>{isAr ? 'خزينة مفتاح بوابة الدفع Stripe (مالك المنصة فقط)' : 'Stripe Payment Key Vault (Owner Only)'}</span>
          </h3>
          <p className="text-xs text-content-secondary leading-relaxed">
            {isAr
              ? 'متاح حصرياً لحساب مالك المنصة الرئيسي. يتم التحقق من المفتاح مباشرة مع Stripe قبل تشفيره (AES-256) وحفظه دون إعادة عرضه في المتصفح مطلقاً.'
              : 'Restricted exclusively to the Protected Owner account. Keys are verified live against Stripe, encrypted at rest (AES-256), and never echoed back to the browser.'}
          </p>
        </div>

        {status && (
          <div className="inline-flex items-center gap-2 bg-transparent border-0 p-0 text-xs font-bold">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                status.configured ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className={status.configured ? 'text-emerald-500' : 'text-amber-500'}>
              {status.configured
                ? isAr
                  ? 'مفعّل ومشفر'
                  : 'Configured'
                : isAr
                  ? 'غير مهيأ بعد'
                  : 'Not Configured'}
            </span>
          </div>
        )}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-content-secondary">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>{isAr ? 'جارِ فحص حالة خزينة Stripe...' : 'Checking Stripe vault status...'}</span>
        </div>
      )}

      {/* Load Error State */}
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

      {/* Loaded State */}
      {!isLoading && !isError && status && (
        <>
          {/* Masked Read-Only Status Summary (Never Exposes Raw Secret) */}
          <div className="p-4 rounded-xl bg-surface border border-border-subtle grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="space-y-1">
              <span className="text-content-muted block">{isAr ? 'المفتاح الفعّال' : 'Active Key'}</span>
              <span className="font-bold text-content-primary block">
                {status.key_last4 ? (
                  <bdi dir="ltr" className="font-mono tabular-nums">
                    {status.key_type === 'restricted' ? 'rk' : 'sk'}_{status.mode ?? 'live'}_••••{status.key_last4}
                  </bdi>
                ) : (
                  isAr ? 'غير مضاف' : 'Not set'
                )}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-content-muted block">{isAr ? 'مصدر الإعداد' : 'Credential Source'}</span>
              <span className="font-bold text-content-primary block">
                {status.source === 'vault'
                  ? isAr
                    ? 'خزينة لوحة الإدارة (مشفر)'
                    : 'Admin Vault (Encrypted)'
                  : status.source === 'env'
                    ? isAr
                      ? 'ملف بيئة الخادم (.env)'
                      : 'Server Environment (.env)'
                    : isAr
                      ? 'غير متصل'
                      : 'Unconfigured'}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-content-muted block">{isAr ? 'آخر تحقق مباشر' : 'Last Live Check'}</span>
              <span className="font-semibold text-content-primary block">
                {status.last_verified_at
                  ? formatDate(status.last_verified_at, locale)
                  : isAr
                    ? '—'
                    : '—'}
              </span>
            </div>
          </div>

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

          {/* Fail-Closed State When Owner Has Not Yet Configured 3 Security Questions */}
          {!status.has_security_questions || !status.security_question ? (
            <div className="p-4 rounded-xl bg-surface border border-border-subtle space-y-3 text-xs sm:text-sm">
              <p className="text-content-primary font-semibold">
                {isAr
                  ? 'يلزم تفعيل الأسئلة الأمنية الثلاثة لحسابك أولاً قبل إدخال أو تحديث مفتاح Stripe.'
                  : 'You must configure your 3 Admin Security Questions before adding or rotating a Stripe API key.'}
              </p>
              <Link
                href={`/${locale}/profile`}
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-11 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs transition-colors"
              >
                {isAr ? 'إعداد الأسئلة الأمنية من الملف الشخصي' : 'Set Up Security Questions in Profile'}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5" data-testid="stripe-key-vault-form">
              {/* 1. Security Question Above the API Key Input */}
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

              {/* 2. Single Write-Only Stripe API Key Input */}
              <div className="space-y-2 pt-2 border-t border-border-subtle">
                <label
                  htmlFor="stripe-vault-api-key"
                  className="text-sm font-bold text-content-primary flex items-center gap-2"
                >
                  <KeyRound className="w-4 h-4 text-primary shrink-0" />
                  <span>{isAr ? 'مفتاح Stripe API' : 'Stripe API Key'}</span>
                </label>

                <div className="relative">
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

              <div className="flex items-center justify-end pt-1">
                <button
                  type="submit"
                  disabled={isRotating || !securityAnswer.trim() || !stripeApiKey.trim()}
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
          )}
        </>
      )}
    </section>
  );
}

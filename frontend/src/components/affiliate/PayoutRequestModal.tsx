'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Wallet, ShieldAlert, CheckCircle2, Loader2, ArrowRight, Info } from 'lucide-react';
import { useAffiliatePayouts, PayoutMethod } from '@/hooks/useAffiliatePayouts';
import { ApiError } from '@/lib/api-client';
import {
  FieldError,
  fieldInputClass,
  scrollToFieldError,
  extractApiFieldErrors,
} from '@/components/ui/field-error';
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalBody,
} from '@/components/ui/responsive-modal';

interface PayoutRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  unpaidAvailableCents: number;
  minimumPayoutCents: number;
  minimumPayoutFormatted: string;
}

export function PayoutRequestModal({
  isOpen,
  onClose,
  unpaidAvailableCents,
  minimumPayoutCents,
  minimumPayoutFormatted,
}: PayoutRequestModalProps) {
  const t = useTranslations('affiliate');
  const locale = useLocale();
  const isRtl = locale === 'ar';

  const { requestPayout, isSubmitting, resetSubmission } = useAffiliatePayouts();

  const isEligible = unpaidAvailableCents >= minimumPayoutCents && unpaidAvailableCents > 0;
  const maxAvailableDollars = (unpaidAvailableCents / 100).toFixed(2);

  const [amountDollars, setAmountDollars] = useState(maxAvailableDollars);
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>('manual_contact');
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successPayoutNumber, setSuccessPayoutNumber] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAmountDollars((unpaidAvailableCents / 100).toFixed(2));
    }
  }, [isOpen, unpaidAvailableCents]);

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setErrorMessage(null);
  };

  const handleClose = () => {
    setFieldErrors({});
    setErrorMessage(null);
    setSuccessPayoutNumber(null);
    resetSubmission();
    onClose();
  };

  const handleSetMax = () => {
    setAmountDollars(maxAvailableDollars);
    clearFieldError('amount_cents');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setErrorMessage(null);

    const amountFloat = parseFloat(amountDollars);
    if (isNaN(amountFloat) || amountFloat <= 0) {
      const msg = isRtl
        ? 'يرجى إدخال مبلغ صالح أكبر من الصفر (مثال: 10.00).'
        : 'Please enter a valid amount greater than zero (e.g., 10.00).';
      setFieldErrors({ amount_cents: msg });
      scrollToFieldError('payout-field-amount_cents');
      return;
    }

    const amountCents = Math.round(amountFloat * 100);
    if (amountCents > unpaidAvailableCents) {
      const msg = isRtl
        ? `المبلغ المطلوب يتجاوز رصيدك المتاح حالياً ($${maxAvailableDollars}).`
        : `Requested amount exceeds your currently available balance ($${maxAvailableDollars}).`;
      setFieldErrors({ amount_cents: msg });
      scrollToFieldError('payout-field-amount_cents');
      return;
    }

    if (!fullName.trim()) {
      const msg = isRtl
        ? 'يرجى إدخال الاسم الكامل للمستلم كما في الوثيقة الرسمية.'
        : 'Please enter the recipient full legal name.';
      setFieldErrors({ full_name: msg });
      scrollToFieldError('payout-field-full_name');
      return;
    }

    if (!accountIdentifier.trim()) {
      const msg = isRtl
        ? 'يرجى إدخال رقم الهاتف أو البريد الإلكتروني أو رقم البطاقة / المحفظة للتواصل مع الإدارة.'
        : 'Please enter your phone number, email, card, or wallet identifier for admin coordination.';
      setFieldErrors({ account_identifier: msg });
      scrollToFieldError('payout-field-account_identifier');
      return;
    }

    try {
      const res = await requestPayout({
        amount_cents: amountCents,
        payout_method: payoutMethod,
        recipient_details: {
          phone_number: accountIdentifier.trim(),
          account_identifier: accountIdentifier.trim(),
          account_name: fullName.trim(),
          notes: notes.trim() || undefined,
        },
      });

      setSuccessPayoutNumber(res.payout_number);
    } catch (err: any) {
      const { fieldErrors: apiFields, firstFieldKey } = extractApiFieldErrors(
        err,
        'amount_cents',
        isRtl ? 'حدث خطأ أثناء معالجة الطلب.' : 'An error occurred.',
        {
          'recipient_details.account_name': 'full_name',
          'recipient_details.phone_number': 'account_identifier',
          'recipient_details.account_identifier': 'account_identifier',
        }
      );
      setFieldErrors(apiFields);
      scrollToFieldError(`payout-field-${firstFieldKey}`);
    }
  };

  return (
    <ResponsiveModal open={isOpen} onOpenChange={(open) => (!open ? handleClose() : null)}>
      <ResponsiveModalContent className="sm:max-w-lg bg-surface border border-border-subtle p-0 sm:p-6 sm:rounded-3xl shadow-xl">
        {/* Header */}
        <ResponsiveModalHeader className="border-b border-border-subtle pb-4 sm:pb-4">
          <div className="flex items-center gap-3">
            <div className="text-emerald-500 flex items-center justify-center">
              <Wallet className="w-6 h-6" />
            </div>
            <ResponsiveModalTitle className="text-lg font-bold text-content-primary">
              {isRtl ? 'طلب سحب الرصيد النقدي والتواصل مع الإدارة' : 'Request Cash Withdrawal & Contact Admin'}
            </ResponsiveModalTitle>
          </div>
        </ResponsiveModalHeader>

        {/* Content */}
        <ResponsiveModalBody className="pt-4 sm:pt-4">
          {successPayoutNumber ? (
            <div className="text-center py-6 space-y-4" data-testid="payout-request-success">
              <div className="text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <h4 className="text-lg font-bold text-content-primary">
                {isRtl ? 'تم إرسال طلب السحب إلى الإدارة بنجاح!' : 'Withdrawal Request Sent to Admin!'}
              </h4>
              <p className="text-xs text-content-secondary max-w-sm mx-auto leading-relaxed">
                {isRtl
                  ? 'تم إشعار الإدارة فوراً عبر صندوق الإشعارات والبريد الإلكتروني. سيقوم فريق الإدارة بالتواصل معك وإرسال المبلغ عبر القنوات الموثوقة المعتمدة.'
                  : 'The Administration has been notified in-app and via email. Our team will contact you and transfer your funds through the trusted channel.'}
              </p>
              <div className="p-3 bg-surface-secondary rounded-xl font-mono text-sm font-bold text-content-primary">
                <bdi dir="ltr">{successPayoutNumber}</bdi>
              </div>
              <button
                onClick={handleClose}
                className="mt-4 px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-hover transition-colors active:scale-[0.98] cursor-pointer"
                type="button"
              >
                {isRtl ? 'إغلاق' : 'Close'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4" data-testid="payout-request-form">
              {/* Admin-Coordinated Withdrawal Notice */}
              <div className="p-3.5 rounded-2xl bg-primary/10 border border-primary/25 flex items-start gap-2.5 text-xs text-content-secondary leading-relaxed">
                <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-content-primary block mb-0.5">
                    {isRtl
                      ? 'آلية استلام الجوائز والأرصدة النقدية عبر الإدارة'
                      : 'Admin-Coordinated Cash Withdrawal Process'}
                  </span>
                  {isRtl
                    ? 'لا يتم السحب الآلي المباشر من التطبيق؛ عند إرسال هذا الطلب سيصل إشعار فوري للإدارة في صندوق الإشعارات وعبر البريد الإلكتروني للتواصل معك وتحويل المبلغ عبر القنوات الموثوقة. (الحد الأدنى المتاح للسحب: '
                    : 'Funds are not auto-withdrawn directly from the app; submitting this request notifies the Admin in-app and via email to coordinate and send your money through trusted channels. (Active minimum: '}
                  <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                    {minimumPayoutFormatted}
                  </bdi>
                  {')'}
                </div>
              </div>

              {/* Ineligibility Warning */}
              {!isEligible && (
                <div className="p-4 rounded-2xl bg-surface-secondary flex items-start gap-3 text-xs text-content-secondary">
                  <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-content-primary block mb-1">
                      {isRtl ? 'الرصيد غير مؤهل للسحب حالياً' : 'Balance Ineligible for Withdrawal'}
                    </span>
                    {t('insufficientBalance')}
                    <div className="mt-1 font-semibold text-content-primary tabular-nums">
                      {isRtl ? 'رصيدك المتاح:' : 'Your available:'}{' '}
                      <bdi dir="ltr">${(unpaidAvailableCents / 100).toFixed(2)} USD</bdi>
                    </div>
                  </div>
                </div>
              )}

              {/* General Error Alert */}
              {errorMessage && (
                <div role="alert" className="p-3 rounded-xl bg-surface-secondary text-xs text-rose-500 font-medium">
                  {errorMessage}
                </div>
              )}

              {/* Amount Input */}
              <div id="payout-field-amount_cents">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-content-secondary">
                    {t('amountToWithdraw')}
                  </label>
                  <button
                    type="button"
                    onClick={handleSetMax}
                    className="text-xs text-primary font-bold hover:underline tabular-nums cursor-pointer"
                    disabled={!isEligible}
                  >
                    <bdi dir="ltr">{isRtl ? `الكل ($${maxAvailableDollars})` : `Max ($${maxAvailableDollars})`}</bdi>
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute start-3.5 top-1/2 -translate-y-1/2 text-content-muted font-bold pointer-events-none">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={maxAvailableDollars}
                    disabled={!isEligible}
                    value={amountDollars}
                    onChange={(e) => {
                      setAmountDollars(e.target.value);
                      clearFieldError('amount_cents');
                    }}
                    aria-invalid={!!fieldErrors.amount_cents}
                    className={fieldInputClass(
                      !!fieldErrors.amount_cents,
                      'w-full ps-9 pe-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm font-semibold tabular-nums focus:outline-hidden focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed'
                    )}
                    required
                  />
                </div>
                <FieldError id="payout-error-amount_cents" message={fieldErrors.amount_cents} />
              </div>

              {/* Payout Method */}
              <div id="payout-field-payout_method">
                <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                  {isRtl ? 'قناة الاستلام أو التواصل المفضلة' : 'Preferred Trusted Payout / Contact Channel'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    {
                      id: 'manual_contact',
                      label: isRtl ? 'تواصل مباشر مع الإدارة (هاتف / بريد)' : 'Direct Admin Contact (Phone / Email)',
                    },
                    {
                      id: 'stripe',
                      label: isRtl ? 'Stripe / بطاقة بنكية' : 'Stripe / Bank Card',
                    },
                    { id: 'western_union', label: t('payoutMethodWesternUnion') },
                    { id: 'mastercard', label: isRtl ? 'ماستركارد / فيزا' : 'MasterCard / Visa' },
                    { id: 'zain_cash', label: t('payoutMethodZainCash') },
                    { id: 'asia_hawala', label: t('payoutMethodAsiaHawala') },
                    { id: 'usdt', label: 'USDT (TRC20)' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!isEligible}
                      onClick={() => {
                        setPayoutMethod(m.id as PayoutMethod);
                        clearFieldError('payout_method');
                      }}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer active:scale-[0.98] ${
                        payoutMethod === m.id
                          ? 'border-primary bg-surface text-content-primary shadow-2xs'
                          : 'border-border-subtle bg-surface-secondary text-content-secondary hover:text-content-primary'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <FieldError id="payout-error-payout_method" message={fieldErrors.payout_method} />
              </div>

              {/* Recipient Full Name */}
              <div id="payout-field-full_name">
                <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                  {t('recipientFullName')}
                </label>
                <input
                  type="text"
                  disabled={!isEligible}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError('full_name');
                  }}
                  placeholder={isRtl ? 'الاسم الثلاثي للمستلم كما في الوثيقة الرسمية' : 'Full legal recipient name'}
                  aria-invalid={!!fieldErrors.full_name}
                  className={fieldInputClass(
                    !!fieldErrors.full_name,
                    'w-full px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm focus:outline-hidden focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  required
                />
                <FieldError id="payout-error-full_name" message={fieldErrors.full_name} />
              </div>

              {/* Universal Contact / Account / Card / Wallet Identifier */}
              <div id="payout-field-account_identifier">
                <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                  {payoutMethod === 'western_union' || payoutMethod === 'manual_contact'
                    ? isRtl
                      ? 'رقم الهاتف أو البريد الإلكتروني للتواصل مع الإدارة'
                      : 'Phone Number or Email for Admin Contact'
                    : t('recipientNumber')}
                </label>
                <input
                  type="text"
                  disabled={!isEligible}
                  value={accountIdentifier}
                  onChange={(e) => {
                    setAccountIdentifier(e.target.value);
                    clearFieldError('account_identifier');
                  }}
                  placeholder={
                    payoutMethod === 'usdt'
                      ? 'TRC20 Wallet Address'
                      : payoutMethod === 'western_union' || payoutMethod === 'manual_contact'
                      ? isRtl
                        ? '+964... أو البريد الإلكتروني للتواصل'
                        : '+1... or Email Address for Contact'
                      : isRtl
                      ? 'رقم البطاقة / الحساب / الهاتف'
                      : 'Card / Account / Phone Number'
                  }
                  aria-invalid={!!fieldErrors.account_identifier}
                  className={fieldInputClass(
                    !!fieldErrors.account_identifier,
                    'w-full px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm font-mono focus:outline-hidden focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  required
                />
                <FieldError id="payout-error-account_identifier" message={fieldErrors.account_identifier} />
              </div>

              {/* Optional Note to Admin */}
              <div id="payout-field-notes">
                <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                  {isRtl
                    ? 'رسالة أو ملاحظات إضافية للإدارة (اختياري)'
                    : 'Additional Message or Note to Admin (Optional)'}
                </label>
                <textarea
                  rows={2}
                  disabled={!isEligible}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isRtl
                      ? 'اكتب أي تفاصيل إضافية ترغب بإبلاغ الإدارة بها لإتمام تحويل جائزتك أو رصيدك...'
                      : 'Add any preferred contact details or instructions for the Admin...'
                  }
                  className="w-full px-4 py-2 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-xs focus:outline-hidden focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 rounded-xl border border-border-subtle text-xs font-semibold text-content-secondary hover:bg-surface-secondary transition-colors active:scale-[0.98] cursor-pointer"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={!isEligible || isSubmitting}
                  data-testid="submit-payout-request-btn"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>{isRtl ? 'جاري الإرسال...' : 'Submitting...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{isRtl ? 'إرسال طلب السحب للإدارة' : 'Send Withdrawal Request to Admin'}</span>
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </ResponsiveModalBody>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}

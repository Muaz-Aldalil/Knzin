'use client';

import React, { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Wallet, ShieldAlert, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { useAffiliatePayouts, PayoutMethod } from '@/hooks/useAffiliatePayouts';
import { ApiError } from '@/lib/api-client';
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

  const isEligible = unpaidAvailableCents >= minimumPayoutCents;
  const maxAvailableDollars = (unpaidAvailableCents / 100).toFixed(2);

  const [amountDollars, setAmountDollars] = useState(maxAvailableDollars);
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>('western_union');
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successPayoutNumber, setSuccessPayoutNumber] = useState<string | null>(null);

  const handleClose = () => {
    setErrorMessage(null);
    setSuccessPayoutNumber(null);
    resetSubmission();
    onClose();
  };

  const handleSetMax = () => {
    setAmountDollars(maxAvailableDollars);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const amountFloat = parseFloat(amountDollars);
    if (isNaN(amountFloat) || amountFloat <= 0) {
      setErrorMessage(isRtl ? 'يرجى إدخال مبلغ صالح أكبر من الصفر.' : 'Please enter a valid amount greater than zero.');
      return;
    }

    const amountCents = Math.round(amountFloat * 100);
    if (amountCents > unpaidAvailableCents) {
      setErrorMessage(
        isRtl
          ? 'المبلغ المطلوب يتجاوز رصيدك المتاح حالياً.'
          : 'Requested amount exceeds your currently available balance.'
      );
      return;
    }

    if (!fullName.trim()) {
      setErrorMessage(isRtl ? 'يرجى إدخال الاسم الكامل للمستلم.' : 'Please enter full legal recipient name.');
      return;
    }

    if (!accountIdentifier.trim()) {
      setErrorMessage(
        isRtl
          ? 'يرجى إدخال رقم الهاتف / واتساب أو رقم البطاقة / المحفظة.'
          : 'Please enter phone / WhatsApp, card, or wallet identifier.'
      );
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
        },
      });

      setSuccessPayoutNumber(res.payout_number);
    } catch (err: any) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(err?.message || (isRtl ? 'حدث خطأ أثناء معالجة الطلب.' : 'An error occurred.'));
      }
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
              {t('payoutModalTitle')}
            </ResponsiveModalTitle>
          </div>
        </ResponsiveModalHeader>

        {/* Content */}
        <ResponsiveModalBody className="pt-4 sm:pt-4">
          {successPayoutNumber ? (
            <div className="text-center py-6 space-y-4">
              <div className="text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <h4 className="text-lg font-bold text-content-primary">
                {isRtl ? 'تم تقديم طلب السحب بنجاح' : 'Payout Request Submitted!'}
              </h4>
              <p className="text-xs text-content-secondary max-w-sm mx-auto">
                {t('payoutSuccess')}
              </p>
              <div className="p-3 bg-surface-secondary rounded-xl font-mono text-sm font-bold text-content-primary">
                {successPayoutNumber}
              </div>
              <button
                onClick={handleClose}
                className="mt-4 px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-hover transition-colors active:scale-[0.98]"
                type="button"
              >
                {isRtl ? 'إغلاق' : 'Close'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Dynamic Threshold Policy Notice */}
              <div className="p-3.5 rounded-2xl bg-surface-secondary/70 text-xs text-content-secondary">
                <div className="font-semibold text-content-primary mb-0.5">
                  {isRtl ? 'الحد الأدنى المعتمد للسحب' : 'Active Minimum Threshold'}
                </div>
                {t('minimumThresholdNotice', { amount: minimumPayoutFormatted })}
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
                      {isRtl ? 'رصيدك المتاح:' : 'Your available:'} ${(unpaidAvailableCents / 100).toFixed(2)}
                    </div>
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-surface-secondary text-xs text-rose-500 font-medium">
                  {errorMessage}
                </div>
              )}

              {/* Amount Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-content-secondary">
                    {t('amountToWithdraw')}
                  </label>
                  <button
                    type="button"
                    onClick={handleSetMax}
                    className="text-xs text-primary font-bold hover:underline tabular-nums"
                    disabled={!isEligible}
                  >
                    {isRtl ? `الكل ($${maxAvailableDollars})` : `Max ($${maxAvailableDollars})`}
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
                    onChange={(e) => setAmountDollars(e.target.value)}
                    className="w-full ps-9 pe-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm font-semibold tabular-nums focus:outline-hidden focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    required
                  />
                </div>
              </div>

              {/* Payout Method */}
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                  {t('payoutMethod')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'western_union', label: t('payoutMethodWesternUnion') },
                    {
                      id: 'manual_contact',
                      label: isRtl ? 'تواصل مباشر (واتساب / هاتف)' : 'Direct Contact (WhatsApp / Phone)',
                    },
                    { id: 'mastercard', label: isRtl ? 'ماستركارد / فيزا' : 'MasterCard / Visa' },
                    { id: 'usdt', label: 'USDT (TRC20)' },
                    { id: 'zain_cash', label: t('payoutMethodZainCash') },
                    { id: 'asia_hawala', label: t('payoutMethodAsiaHawala') },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!isEligible}
                      onClick={() => setPayoutMethod(m.id as PayoutMethod)}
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
              </div>

              {/* Recipient Full Name */}
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                  {t('recipientFullName')}
                </label>
                <input
                  type="text"
                  disabled={!isEligible}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isRtl ? 'الاسم الثلاثي للمستلم كما في الهوية' : 'Full legal recipient name'}
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm focus:outline-hidden focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  required
                />
              </div>

              {/* Universal Account / Card / Wallet / Phone Identifier */}
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                  {payoutMethod === 'western_union' || payoutMethod === 'manual_contact'
                    ? isRtl
                      ? 'رقم الهاتف / واتساب للتواصل وإرسال الحوالة'
                      : 'Phone / WhatsApp Number for Transfer Contact'
                    : t('recipientNumber')}
                </label>
                <input
                  type="text"
                  disabled={!isEligible}
                  value={accountIdentifier}
                  onChange={(e) => setAccountIdentifier(e.target.value)}
                  placeholder={
                    payoutMethod === 'usdt'
                      ? 'TRC20 Wallet Address'
                      : payoutMethod === 'western_union' || payoutMethod === 'manual_contact'
                      ? isRtl
                        ? '+964... / رقم الواتساب أو الهاتف'
                        : '+1... / WhatsApp or Phone Number'
                      : isRtl
                      ? 'رقم البطاقة / المحفظة / الهاتف'
                      : 'Card / Wallet / Phone Number'
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm font-mono focus:outline-hidden focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  required
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 rounded-xl border border-border-subtle text-xs font-semibold text-content-secondary hover:bg-surface-secondary transition-colors active:scale-[0.98]"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={!isEligible || isSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>{isRtl ? 'جاري الإرسال...' : 'Submitting...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{t('submitPayout')}</span>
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

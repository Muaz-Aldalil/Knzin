'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import {
  Wallet,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Upload,
  FileCheck,
  X,
} from 'lucide-react';
import { useAffiliatePayouts, PayoutMethod } from '@/hooks/useAffiliatePayouts';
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

export const SUPPORTED_PAYOUT_CHANNELS: Array<{ id: PayoutMethod }> = [
  { id: 'manual_contact' },
  { id: 'stripe' },
];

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
}: PayoutRequestModalProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';

  const { requestPayout, isSubmitting, resetSubmission } = useAffiliatePayouts();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isEligible = unpaidAvailableCents >= minimumPayoutCents && unpaidAvailableCents > 0;
  const maxAvailableDollars = (unpaidAvailableCents / 100).toFixed(2);

  const [fullName, setFullName] = useState('');
  const [idDocumentFile, setIdDocumentFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successPayoutNumber, setSuccessPayoutNumber] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIdDocumentFile(null);
      setFieldErrors({});
      setErrorMessage(null);
    }
  }, [isOpen]);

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
    setIdDocumentFile(null);
    resetSubmission();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    if (!selected) return;

    if (selected.size > 5 * 1024 * 1024) {
      setFieldErrors((prev) => ({
        ...prev,
        id_document: isRtl
          ? 'حجم الصورة يجب ألا يتجاوز 5 ميجابايت.'
          : 'ID picture size must not exceed 5 MB.',
      }));
      return;
    }

    setIdDocumentFile(selected);
    clearFieldError('id_document');
  };

  const handleRemoveFile = () => {
    setIdDocumentFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    clearFieldError('id_document');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setErrorMessage(null);

    if (!fullName.trim()) {
      const msg = isRtl
        ? 'يرجى إدخال الاسم الكامل للمستلم.'
        : 'Please enter your full name.';
      setFieldErrors({ full_name: msg });
      scrollToFieldError('payout-field-full_name');
      return;
    }

    if (!idDocumentFile) {
      const msg = isRtl
        ? 'يرجى إرفاق صورة الهوية الشخصية لتأكيد هوية صاحب الحساب.'
        : 'Please upload your ID picture to verify your identity.';
      setFieldErrors({ id_document: msg });
      scrollToFieldError('payout-field-id_document');
      return;
    }

    try {
      const res = await requestPayout({
        amount_cents: unpaidAvailableCents,
        payout_method: SUPPORTED_PAYOUT_CHANNELS[0].id,
        recipient_details: {
          account_name: fullName.trim(),
          account_identifier: fullName.trim(),
        },
        id_document: idDocumentFile,
      });

      setSuccessPayoutNumber(res.payout_number);
    } catch (err: unknown) {
      const { fieldErrors: apiFields, firstFieldKey } = extractApiFieldErrors(
        err,
        'full_name',
        isRtl
          ? 'تعذّر إرسال طلب السحب حالياً. يرجى المحاولة مرة أخرى.'
          : 'Unable to submit your payout request right now. Please try again.',
        {
          'recipient_details.account_name': 'full_name',
          id_document: 'id_document',
        }
      );
      setFieldErrors(apiFields);
      scrollToFieldError(`payout-field-${firstFieldKey}`);
    }
  };

  return (
    <ResponsiveModal open={isOpen} onOpenChange={(open) => (!open ? handleClose() : null)}>
      <ResponsiveModalContent className="sm:max-w-md bg-surface border border-border-subtle p-0 sm:p-6 sm:rounded-3xl shadow-xl">
        {/* Header */}
        <ResponsiveModalHeader className="border-b border-border-subtle pb-4 sm:pb-4">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-primary shrink-0" />
            <ResponsiveModalTitle className="text-base sm:text-lg font-extrabold text-content-primary">
              {isRtl ? 'طلب سحب الأموال' : 'Request Payout'}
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
                {isRtl ? 'تم إرسال طلب السحب بنجاح!' : 'Withdrawal Request Submitted!'}
              </h4>
              <p className="text-xs text-content-secondary max-w-sm mx-auto leading-relaxed">
                {isRtl
                  ? 'تم إشعار الإدارة بطلبك وسيتم التواصل معك لإتمام تحويل المبلغ.'
                  : 'The administration has been notified and will process your withdrawal.'}
              </p>
              <div className="p-3 bg-surface-secondary rounded-xl font-mono text-sm font-bold text-content-primary">
                <bdi dir="ltr">{successPayoutNumber}</bdi>
              </div>
              <button
                onClick={handleClose}
                className="mt-4 px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-hover transition-colors cursor-pointer"
                type="button"
              >
                {isRtl ? 'إغلاق' : 'Close'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4" data-testid="payout-request-form">
              {/* Available Balance Summary */}
              <div className="p-3.5 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-content-secondary">
                  {isRtl ? 'المبلغ المتاح للسحب:' : 'Available to Withdraw:'}
                </span>
                <bdi dir="ltr" className="font-black text-primary tabular-nums text-base">
                  ${maxAvailableDollars}
                </bdi>
              </div>

              {/* General Error Alert */}
              {errorMessage && (
                <div role="alert" className="p-3 rounded-xl bg-surface-secondary text-xs text-rose-500 font-medium">
                  {errorMessage}
                </div>
              )}

              {/* 1. Full Name (Required) */}
              <div id="payout-field-full_name">
                <label
                  htmlFor="payout-full-name-input"
                  className="block text-xs font-bold text-content-primary mb-1.5"
                >
                  {isRtl ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  id="payout-full-name-input"
                  data-testid="payout-full-name-input"
                  type="text"
                  disabled={!isEligible || isSubmitting}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError('full_name');
                  }}
                  placeholder={isRtl ? 'أدخل اسمك الكامل...' : 'Enter your full name...'}
                  aria-invalid={!!fieldErrors.full_name}
                  className={fieldInputClass(
                    !!fieldErrors.full_name,
                    'w-full min-h-11 px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm focus:outline-hidden focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  required
                />
                <FieldError id="payout-error-full_name" message={fieldErrors.full_name} />
              </div>

              {/* 2. Mandatory ID Picture Upload */}
              <div id="payout-field-id_document">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="payout-id-document-input"
                    className="block text-xs font-bold text-content-primary"
                  >
                    {isRtl ? 'صورة الهوية الشخصية' : 'ID Picture'}
                  </label>
                  <span className="text-[11px] font-bold text-rose-500">
                    {isRtl ? '(إلزامي)' : '(Required)'}
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  id="payout-id-document-input"
                  data-testid="payout-id-document-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                  disabled={!isEligible || isSubmitting}
                  aria-invalid={!!fieldErrors.id_document}
                  required
                  className="sr-only"
                />

                {idDocumentFile ? (
                  <div
                    data-testid="payout-id-document-selected"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="text-xs font-semibold text-content-primary truncate">
                        {idDocumentFile.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="p-1 rounded-lg text-content-secondary hover:text-rose-500 transition-colors cursor-pointer shrink-0"
                      aria-label={isRtl ? 'إزالة الملف' : 'Remove file'}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!isEligible || isSubmitting}
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="payout-id-document-trigger"
                    className="w-full min-h-11 px-4 py-3 rounded-xl bg-surface-secondary hover:border-border border border-dashed border-border-subtle text-content-secondary hover:text-content-primary text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Upload className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      {isRtl
                        ? 'إرفاق صورة الهوية الشخصية (إلزامي)'
                        : 'Upload ID Picture (Required)'}
                    </span>
                  </button>
                )}

                <FieldError id="payout-error-id_document" message={fieldErrors.id_document} />
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-11 px-4 py-2.5 rounded-xl border border-border-subtle text-xs font-semibold text-content-secondary hover:bg-surface-secondary transition-colors cursor-pointer"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={!isEligible || isSubmitting}
                  data-testid="submit-payout-request-btn"
                  className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>{isRtl ? 'جاري الإرسال...' : 'Submitting...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{isRtl ? 'تأكيد طلب السحب' : 'Submit Withdrawal'}</span>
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

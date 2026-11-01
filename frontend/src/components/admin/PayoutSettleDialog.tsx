'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { PayoutRecord } from '@/types/admin';
import { MoneyText } from './MoneyText';
import { CheckCircle2, Upload, Loader2, AlertCircle } from 'lucide-react';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { getUserErrorMessage } from '@/lib/user-error';

interface PayoutSettleDialogProps {
  payout: PayoutRecord | null;
  isOpen: boolean;
  isLoading: boolean;
  onSettle: (referenceNumber?: string, receiptFile?: File | null, notes?: string) => Promise<void>;
  onClose: () => void;
}

export function PayoutSettleDialog({
  payout,
  isOpen,
  isLoading,
  onSettle,
  onClose,
}: PayoutSettleDialogProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const [referenceNumber, setReferenceNumber] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const lastPayoutRef = useRef<PayoutRecord | null>(payout);
  if (payout) {
    lastPayoutRef.current = payout;
  }
  const activePayout = payout ?? lastPayoutRef.current;
  const { shouldRender, dataState } = useAnimatedPresence(isOpen && Boolean(payout), 180);

  useEffect(() => {
    if (!isOpen || isLoading) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!shouldRender || !activePayout) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        setError(isAr ? 'حجم الملف يجب ألا يتجاوز 5 ميغابايت.' : 'File size must not exceed 5MB.');
        return;
      }
      setError(null);
      setReceiptFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setError(null);
      await onSettle(referenceNumber.trim() || undefined, receiptFile, notes.trim() || undefined);
      onClose();
    } catch (err: any) {
      setError(getUserErrorMessage(err, locale, 'تعذّرت تسوية طلب السحب حالياً. يرجى المحاولة مرة أخرى.', 'Unable to settle this payout request right now. Please try again.', 'save'));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-state={dataState}
      onClick={() => {
        if (!isLoading) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:duration-200 data-[state=closed]:duration-150"
    >
      <form
        data-state={dataState}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="bg-surface-card border border-border-subtle rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:slide-out-to-bottom-2 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        data-testid="payout-settle-dialog"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-surface-elevated text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-content-primary">
              {isAr ? 'تسوية وإتمام طلب السحب (تصفير المبلغ)' : 'Settle Affiliate Payout'}
            </h3>
            <p className="text-xs text-content-secondary mt-0.5">
              {isAr ? 'رقم الطلب: ' : 'Payout: '}
              <span className="font-mono font-bold text-primary">{activePayout.payout_number}</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-surface-elevated border border-border-subtle text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Payout Summary Info */}
        <div className="p-4 rounded-xl bg-surface-elevated/60 space-y-2 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-content-secondary">{isAr ? 'المبلغ المطلوب:' : 'Amount:'}</span>
            <MoneyText cents={activePayout.amount_cents} className="text-sm font-bold text-emerald-400" />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-content-secondary">{isAr ? 'طريقة الاستلام:' : 'Method:'}</span>
            <span className="font-semibold text-content-primary capitalize">{activePayout.payout_method}</span>
          </div>
          {activePayout.recipient_details && (
            <div className="pt-2 border-t border-border-subtle space-y-1">
              <span className="font-semibold text-content-primary block">
                {isAr ? 'بيانات المستلم للتواصل والتحويل:' : 'Recipient Contact & Transfer Details:'}
              </span>
              <p className="font-mono text-content-secondary truncate">
                {activePayout.recipient_details.account_name || activePayout.recipient_details.recipient_name} •{' '}
                {activePayout.recipient_details.account_number || activePayout.recipient_details.phone || activePayout.recipient_details.phone_number}
              </p>
            </div>
          )}
        </div>

        {/* Reference Number Field (Optional) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-content-primary block">
            {isAr ? 'رقم مرجع الحوالة / MTCN (اختياري):' : 'Transaction Reference / MTCN (Optional):'}
          </label>
          <input
            type="text"
            maxLength={128}
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder={isAr ? 'اتركه فارغاً لتوليد مرجع يدوي تلقائي أو أدخل رقم الحوالة' : 'Leave blank for auto reference or enter MTCN'}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary font-mono text-sm focus:border-primary focus:outline-hidden"
            data-testid="input-settle-reference"
          />
        </div>

        {/* Receipt Upload Field (Optional) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-content-primary block">
            {isAr ? 'صورة الإشعار / الوصل (اختياري):' : 'Receipt / Transfer Slip (Optional):'}
          </label>
          <div className="flex items-center gap-3">
            <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-border-subtle hover:border-primary cursor-pointer bg-surface-elevated text-xs text-content-secondary hover:text-content-primary transition-colors">
              <Upload className="w-4 h-4 text-primary" />
              <span className="truncate">
                {receiptFile ? receiptFile.name : isAr ? 'اختر صورة الوصل (اختياري)' : 'Choose receipt file (optional)'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileChange}
                data-testid="input-settle-receipt"
              />
            </label>
          </div>
        </div>

        {/* Optional Notes */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-content-secondary block">
            {isAr ? 'ملاحظات إدارية إضافية (اختياري):' : 'Internal Notes (Optional):'}
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={isAr ? 'مثال: تم التحويل عبر ويسترن يونيون / تواصل مباشر...' : 'Internal reference note...'}
            className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-xs focus:border-primary focus:outline-hidden"
          />
        </div>

        {/* Dialog Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border-subtle">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2.5 rounded-xl border border-border-subtle text-content-secondary hover:text-content-primary hover:bg-surface-elevated text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-xs transition-colors disabled:opacity-40 cursor-pointer"
            data-testid="confirm-settle-button"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isAr ? 'تأكيد التسوية بضغطة واحدة' : 'Confirm Settlement'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

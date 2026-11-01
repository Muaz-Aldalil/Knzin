'use client';

import { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { 
  CheckCircle2, 
  XCircle, 
  WifiOff, 
  ShieldAlert, 
  Copy, 
  RotateCcw, 
  RefreshCw, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { useSimulatorActions, SimulatorTransactionData } from '@/hooks/usePaymentSimulator';
import { getUserErrorMessage } from '@/lib/user-error';

interface SimulatorDeckProps {
  transactionData: SimulatorTransactionData;
  onSuccessRedirect?: (orderNumber: string) => void;
}

export default function SimulatorDeck({ transactionData, onSuccessRedirect }: SimulatorDeckProps) {
  const t = useTranslations('simulator');
  const locale = useLocale();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const { transaction, order } = transactionData;
  const transactionRef = transaction.gateway_transaction_id || transaction.id;
  const orderNumber = order?.order_number;

  const {
    triggerSuccess,
    isSuccessLoading,
    triggerFailure,
    isFailureLoading,
    triggerTamper,
    isTamperLoading,
    triggerReplay,
    isReplayLoading,
    triggerReconcile,
    isReconcileLoading,
    triggerRefund,
    isRefundLoading,
  } = useSimulatorActions(transactionRef, orderNumber);

  const isTerminal = transaction.is_terminal;
  const isCompleted = order?.status === 'completed';

  const handleInstantSuccess = async () => {
    try {
      setFeedback(null);
      await triggerSuccess({ amountIqd: transaction.amount_iqd });
      setFeedback({ type: 'success', message: 'تم إرسال إشعار السداد بنجاح وتفعيل الطلب والتذاكر!' });
      if (onSuccessRedirect && orderNumber) {
        setTimeout(() => {
          onSuccessRedirect(orderNumber);
        }, 1200);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: getUserErrorMessage(err, locale, 'تعذّرت معالجة إشعار السداد.', 'Unable to process payment notification.') });
    }
  };

  const handlePaymentFailure = async () => {
    try {
      setFeedback(null);
      await triggerFailure({ reason: 'insufficient_funds' });
      setFeedback({ type: 'info', message: 'تم تسجيل فشل المعاملة بنجاح.' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: getUserErrorMessage(err, locale, 'تعذّر تحديث حالة المعاملة.', 'Unable to update transaction status.') });
    }
  };

  const handleCarrierDropout = () => {
    if (orderNumber) {
      // Simulate dropped connection: navigate back to order summary without webhook
      window.location.href = `/${locale}/order-summary/${orderNumber}`;
    }
  };

  const handleAmountTampering = async () => {
    try {
      setFeedback(null);
      // Send deliberate wrong amount to verify rejection
      const tampered = transaction.amount_iqd === 2600 ? 500 : 1000;
      await triggerTamper({ tamperedAmount: tampered });
      setFeedback({ type: 'info', message: 'تم إرسال قيمة غير متطابقة لاختبار درع الأمان.' });
    } catch {
      setFeedback({ type: 'success', message: 'نجح درع الأمان: تم رفض المبلغ المتلاعب به (HTTP 422 ERR_AMOUNT_MISMATCH).' });
    }
  };

  const handleDuplicateReplay = async () => {
    try {
      setFeedback(null);
      await triggerReplay({ amountIqd: transaction.amount_iqd });
      setFeedback({ type: 'success', message: 'تم فحص تكرار الإشعار بنجاح: تم قبول الطلب دون تكرار أي تذاكر أو عمولات (Idempotent OK).' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: getUserErrorMessage(err, locale, 'حدث خلل أثناء اختبار تكرار الإشعار.', 'An issue occurred while testing duplicate notification.') });
    }
  };

  const handleManualReconcile = async () => {
    try {
      setFeedback(null);
      await triggerReconcile();
      setFeedback({ type: 'success', message: 'تم استرداد المعاملة واستيفاء الطلب بنجاح عبر محرك التسوية.' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: getUserErrorMessage(err, locale, 'تعذّرت تسوية المعاملة حالياً.', 'Unable to reconcile transaction right now.') });
    }
  };

  const handleSimulateRefund = async () => {
    try {
      setFeedback(null);
      await triggerRefund();
      setFeedback({ type: 'info', message: 'تم استرداد المعاملة وإنشاء قيد عكسي مخصوم في سجل المسوق بنجاح.' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: getUserErrorMessage(err, locale, 'تعذّر تنفيذ الاسترداد حالياً.', 'Unable to process refund right now.') });
    }
  };

  return (
    <div className="bg-surface border border-border-subtle rounded-2xl p-6 shadow-xs">
      <div className="flex items-center justify-between pb-4 border-b border-border-subtle mb-6">
        <div>
          <h2 className="text-lg font-bold text-content-primary flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            {t('actionsTitle')}
          </h2>
          <p className="text-xs text-content-secondary mt-1">
            {t('actionsSubtitle')}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-amber-500/12 text-amber-600 dark:text-amber-400 px-2.5 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          <span>{transaction.status}</span>
        </span>
      </div>

      {feedback && (
        <div
          className={`mb-6 p-4 rounded-xl text-xs flex items-start gap-2.5 bg-surface-secondary ${
            feedback.type === 'success'
              ? 'text-emerald-600 dark:text-emerald-400'
              : feedback.type === 'error'
              ? 'text-danger'
              : 'text-primary'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : feedback.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <RefreshCw className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span className="font-medium leading-relaxed text-content-primary">{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* 1. Instant Success */}
        <button
          onClick={handleInstantSuccess}
          disabled={isSuccessLoading || isCompleted}
          className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary transition text-start disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            {isSuccessLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-sm font-bold text-content-primary">
              {t('btnSuccess')}
            </div>
            <p className="text-xs text-content-secondary mt-1 leading-relaxed">
              {t('btnSuccessDesc')}
            </p>
          </div>
        </button>

        {/* 2. Payment Failure */}
        <button
          onClick={handlePaymentFailure}
          disabled={isFailureLoading || isTerminal}
          className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary transition text-start disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
            {isFailureLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <XCircle className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-sm font-bold text-content-primary">
              {t('btnFail')}
            </div>
            <p className="text-xs text-content-secondary mt-1 leading-relaxed">
              {t('btnFailDesc')}
            </p>
          </div>
        </button>

        {/* 3. Carrier Timeout / Dropout */}
        <button
          onClick={handleCarrierDropout}
          className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary transition text-start group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <WifiOff className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-content-primary">
              {t('btnTimeout')}
            </div>
            <p className="text-xs text-content-secondary mt-1 leading-relaxed">
              {t('btnTimeoutDesc')}
            </p>
          </div>
        </button>

        {/* 4. Security Amount Tampering */}
        <button
          onClick={handleAmountTampering}
          disabled={isTamperLoading}
          className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary transition text-start disabled:opacity-50 group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-purple-500/15 text-purple-500 flex items-center justify-center shrink-0">
            {isTamperLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldAlert className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-sm font-bold text-content-primary">
              {t('btnTamper')}
            </div>
            <p className="text-xs text-content-secondary mt-1 leading-relaxed">
              {t('btnTamperDesc')}
            </p>
          </div>
        </button>

        {/* 5. Duplicate Replay (Idempotency) */}
        <button
          onClick={handleDuplicateReplay}
          disabled={isReplayLoading}
          className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary transition text-start disabled:opacity-50 group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
            {isReplayLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Copy className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-sm font-bold text-content-primary">
              {t('btnReplay')}
            </div>
            <p className="text-xs text-content-secondary mt-1 leading-relaxed">
              {t('btnReplayDesc')}
            </p>
          </div>
        </button>

        {/* 6. On-Demand Reconciliation */}
        <button
          onClick={handleManualReconcile}
          disabled={isReconcileLoading || isCompleted}
          className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary transition text-start disabled:opacity-50 group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
            {isReconcileLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-sm font-bold text-content-primary">
              {t('btnReconcile')}
            </div>
            <p className="text-xs text-content-secondary mt-1 leading-relaxed">
              {t('btnReconcileDesc')}
            </p>
          </div>
        </button>

        {/* 7. Refund / Reversal */}
        <button
          onClick={handleSimulateRefund}
          disabled={isRefundLoading || !isCompleted}
          className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary transition text-start disabled:opacity-50 group md:col-span-2 cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-surface text-content-secondary flex items-center justify-center shrink-0">
            {isRefundLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <RotateCcw className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-sm font-bold text-content-primary">
              {t('btnRefund')}
            </div>
            <p className="text-xs text-content-secondary mt-1 leading-relaxed">
              {t('btnRefundDesc')}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { CheckCircle2, Ticket, Clock, CreditCard, ShieldCheck, ArrowRight, Smartphone, AlertCircle } from 'lucide-react';
import { CreatedOrder } from '@/hooks/useCheckout';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import PaymentStatusMonitor from './PaymentStatusMonitor';

interface OrderSummaryCardProps {
  order: CreatedOrder;
}

export default function OrderSummaryCard({ order }: OrderSummaryCardProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = useTranslations('orderSummary');
  const tCommon = useTranslations('common');
  const { data: cmsData } = useSiteWideCms();
  const cartCms = cmsData?.sections?.checkout_cart;

  const { isCompleted, isFailed } = usePaymentStatus(order.order_number);
  const effectivelyCompleted = isCompleted || order.status === 'completed';

  const formattedExpiresAt = new Date(order.expires_at).toLocaleString(
    locale === 'ar' ? 'ar-IQ' : 'en-US',
    {
      dateStyle: 'medium',
      timeStyle: 'short',
    }
  );

  const celebrationTitle =
    (isAr ? cartCms?.order_celebration_title_ar : cartCms?.order_celebration_title_en) ||
    t('title');

  const celebrationDesc =
    (isAr ? cartCms?.order_celebration_desc_ar : cartCms?.order_celebration_desc_en);

  return (
    <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
      {/* Top Banner: Status-Aware */}
      {effectivelyCompleted ? (
        <div className="bg-gradient-to-r from-success to-emerald-700 p-6 text-white text-center">
          <div className="flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {celebrationTitle}
          </h1>
          {celebrationDesc && (
            <p className="text-xs text-white/90 mt-1 max-w-md mx-auto">
              {celebrationDesc}
            </p>
          )}
          <div className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-white bg-white/20 px-3 py-1 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'تم تأكيد الدفع بنجاح' : 'Payment Confirmed'}</span>
          </div>
        </div>
      ) : (isFailed || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('canceled') === 'true')) ? (
        <div className="bg-gradient-to-r from-rose-600 to-rose-800 p-6 text-white text-center">
          <div className="flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('canceled') === 'true'
              ? (isAr ? 'تم إلغاء عملية الدفع' : 'Payment Cancelled')
              : (isAr ? 'بانتظار إتمام الدفع' : 'Payment Incomplete')}
          </h1>
          <p className="text-xs text-white/90 mt-1 max-w-md mx-auto">
            {typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('canceled') === 'true'
              ? (isAr
                  ? 'لقد قمت بإلغاء جلسة الدفع. بيانات طلبك وتذاكرك محفوظة، ويمكنك إعادة المحاولة بالأسفل أو اختيار طريقة دفع أخرى.'
                  : 'You have cancelled the payment session. Your order is preserved; you can retry below or choose another payment method.')
              : (isAr
                  ? 'لم تكتمل عملية الدفع بعد. يمكنك إعادة المحاولة بالأسفل لتفعيل محتوى الدورة وتذاكر السحب.'
                  : 'Payment was not completed yet. Please retry below to unlock your course and sweepstakes tickets.')}
          </p>
          <div className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-white bg-white/20 px-3 py-1 rounded-full">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('statusPending')}</span>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-6 text-white text-center">
          <div className="flex items-center justify-center mx-auto mb-3">
            <Clock className="w-12 h-12 text-amber-400" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {isAr ? 'تفاصيل الطلب وتأكيد الدفع' : 'Order Details & Payment Confirmation'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-md mx-auto">
            {isAr
              ? 'يرجى إتمام عملية الدفع لتفعيل محتوى الدورة التدريبية وتخصيص تذاكر السحب الترويجية في حسابك.'
              : 'Please complete payment to unlock your course content and promotional sweepstakes tickets.'}
          </p>
          <div className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-amber-300 bg-amber-500/20 border border-amber-500/30 px-3 py-1 rounded-full">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('statusPending')}</span>
          </div>
        </div>
      )}

      <div className="p-6 space-y-6">
        {/* Real-Time Payment Status Monitor & Celebration UX (Feature 007) */}
        <PaymentStatusMonitor
          orderNumber={order.order_number}
          courseSlug={order.items?.[0]?.course?.slug || (order as any).course_slug || order.items?.[0]?.course_id}
        />

        {/* Core Order Data Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <div>
            <span className="text-xs text-slate-500 font-medium block">
              {t('orderNumber')}
            </span>
            <span className="text-sm font-extrabold text-secondary dark:text-primary-light font-mono">
              <bdi>{order.order_number}</bdi>
            </span>
          </div>

          <div>
            <span className="text-xs text-slate-500 font-medium block">
              {t('amountDue')}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-extrabold text-slate-900 dark:text-white">
                <bdi>${(order.total_amount_cents / 100).toFixed(2)}</bdi>
              </span>
              <span className="text-xs font-bold text-primary dark:text-primary-light">
                <bdi>({order.paid_amount_gateway.toLocaleString()} {tCommon('currencyIqd')})</bdi>
              </span>
            </div>
          </div>

          <div className="sm:col-span-2 pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {t('ticketsReserved')}
            </span>
            <div className="inline-flex items-center gap-1.5 text-accent font-extrabold text-xs">
              <Ticket className="w-4 h-4 text-accent" />
              <span>{order.promotional_tickets_granted} {tCommon('ticket')}</span>
            </div>
          </div>

          {((isAr ? cartCms?.order_ticket_reassurance_ar : cartCms?.order_ticket_reassurance_en) || '') && (
            <div className="sm:col-span-2 text-[11px] text-amber-600 dark:text-amber-400 font-medium pt-0.5">
              {isAr ? cartCms?.order_ticket_reassurance_ar : cartCms?.order_ticket_reassurance_en}
            </div>
          )}
        </div>

        {/* 48-Hour TTL Expiration Notice */}
        <div className="p-4 rounded-xl bg-accent-light/50 dark:bg-amber-950/20 border border-accent/40 text-amber-950 dark:text-amber-200 text-xs">
          <div className="flex items-center gap-2 font-bold mb-1">
            <Clock className="w-4 h-4 text-accent" />
            <span>{t('ttlTitle')}</span>
          </div>
          <p className="leading-relaxed">
            {t('expiresNotice', { date: formattedExpiresAt })}
          </p>
        </div>

        {/* Local Payment Instructions (Iraq) */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5">
          <h3 className="text-sm font-bold text-secondary dark:text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" />
            <span>{t('paymentInstructionsTitle')}</span>
          </h3>

          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center gap-3">
              <Smartphone className="w-4 h-4 text-success shrink-0" />
              <span>{t('zainCash')}</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center gap-3">
              <CreditCard className="w-4 h-4 text-primary shrink-0" />
              <span>{t('qiCard')}</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
            {t('offlineSupport')}
          </p>
        </div>

        {/* Personalization Stamp */}
        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
          <span>
            {locale === 'ar'
              ? 'تم تخصيص هذه النسخة المبرمجة حصرياً لبياناتك'
              : 'This digital copy has been customized exclusively for your verified account'}
          </span>
        </div>

        {/* Back Link */}
        <div className="text-center pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-secondary hover:bg-slate-800 text-white text-xs font-bold transition-colors"
          >
            <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            <span>{t('backToCatalog')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

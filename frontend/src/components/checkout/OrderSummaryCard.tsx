'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { CheckCircle2, Ticket, Clock, CreditCard, ShieldCheck, ArrowRight, Smartphone, AlertCircle } from 'lucide-react';
import { CreatedOrder } from '@/hooks/useCheckout';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import PaymentStatusMonitor from './PaymentStatusMonitor';
import { FirstPurchaseInterestModal } from './FirstPurchaseInterestModal';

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
    locale === 'ar' ? 'ar' : 'en-US',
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
    <div className="max-w-2xl mx-auto bg-surface border border-border-subtle rounded-2xl shadow-lg overflow-hidden">
      <FirstPurchaseInterestModal isCompletedOrder={effectivelyCompleted} />

      {/* Top Banner: Status-Aware */}
      {effectivelyCompleted ? (
        <div className="bg-emerald-600 p-6 text-white text-center">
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
          <div className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-white bg-transparent border-0 p-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'تم تأكيد الدفع وتفعيل التذاكر المرفقة بنجاح' : 'Payment Confirmed & Tickets Activated'}</span>
          </div>
        </div>
      ) : (isFailed || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('canceled') === 'true')) ? (
        <div className="bg-rose-600 p-6 text-white text-center">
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
                  ? 'لم تكتمل عملية الدفع بعد. يمكنك إعادة المحاولة بالأسفل لتفعيل محتوى الدورة وتذاكر السحب المرفقة.'
                  : 'Payment was not completed yet. Please retry below to unlock your course and included draw tickets.')}
          </p>
          <div className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-white bg-transparent border-0 p-0">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('statusPending')}</span>
          </div>
        </div>
      ) : (
        <div className="bg-surface-secondary border-b border-border-subtle p-6 text-content-primary text-center">
          <div className="flex items-center justify-center mx-auto mb-3">
            <Clock className="w-12 h-12 text-amber-400" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {isAr ? 'تفاصيل الطلب وتأكيد الدفع' : 'Order Details & Payment Confirmation'}
          </h1>
          <p className="text-xs text-content-secondary mt-1 max-w-md mx-auto">
            {isAr
              ? 'يرجى إتمام عملية الدفع لتفعيل محتوى الدورة التدريبية وتخصيص تذاكر السحب المرفقة في حسابك.'
              : 'Please complete payment to unlock your course content and included draw tickets.'}
          </p>
          <div className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-amber-400 bg-transparent border-0 p-0">
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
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

        {/* Core Order Data Grid (100% USD-Only) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-surface-secondary">
          <div>
            <span className="text-xs text-content-secondary font-medium block">
              {t('orderNumber')}
            </span>
            <span className="text-sm font-extrabold text-primary font-mono tabular-nums">
              <bdi dir="ltr">{order.order_number}</bdi>
            </span>
          </div>

          <div>
            <span className="text-xs text-content-secondary font-medium block">
              {t('amountDue')}
            </span>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-base font-extrabold text-content-primary font-mono">
                <bdi dir="ltr">${(order.total_amount_cents / 100).toFixed(2)} USD</bdi>
              </span>
            </div>
          </div>

          <div className="sm:col-span-2 pt-3 border-t border-border-subtle flex items-center justify-between">
            <span className="text-xs font-bold text-content-primary">
              {t('ticketsReserved')}
            </span>
            <div className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-brand-gold font-extrabold text-xs tabular-nums">
              <Ticket className="w-4 h-4 text-brand-gold" />
              <span>{order.promotional_tickets_granted} {tCommon('ticket')}</span>
            </div>
          </div>
        </div>

        {/* 48-Hour TTL Expiration Notice */}
        <div className="p-4 rounded-xl bg-surface-secondary text-content-secondary text-xs">
          <div className="flex items-center gap-2 font-bold text-content-primary mb-1">
            <Clock className="w-4 h-4 text-brand-gold" />
            <span>{t('ttlTitle')}</span>
          </div>
          <p className="leading-relaxed">
            {t('expiresNotice', { date: formattedExpiresAt })}
          </p>
        </div>

        {/* Personalization Stamp */}
        <div className="p-3 rounded-xl bg-surface-secondary flex items-center justify-center gap-2 text-content-secondary text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
          <span>
            {locale === 'ar'
              ? 'تم تخصيص هذه النسخة الرقمية وتذاكر السحب المرفقة حصرياً لحسابك'
              : 'This digital copy and included draw tickets are customized exclusively for your account'}
          </span>
        </div>

        {/* Back Link */}
        <div className="text-center pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-primary text-xs font-bold transition-colors"
          >
            <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            <span>{t('backToCatalog')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

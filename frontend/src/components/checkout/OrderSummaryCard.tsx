'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import {
  CheckCircle2,
  Ticket,
  Clock,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  User as UserIcon,
  BookOpen,
  TrendingUp,
  LayoutDashboard,
} from 'lucide-react';
import { CreatedOrder } from '@/hooks/useCheckout';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { useAuth } from '@/hooks/useAuth';
import { useAdminAccess } from '@/hooks/admin/useAdminAccess';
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
  const { user, token } = useAuth();
  const { isAdmin: hasAdminAccess } = useAdminAccess(token);
  const isUserAdmin = Boolean(user?.is_admin || user?.isAdmin || hasAdminAccess);

  const isAlreadyCompleted = order.status === 'completed';
  const { isCompleted, isFailed } = usePaymentStatus(order.order_number, !isAlreadyCompleted);
  const effectivelyCompleted = isCompleted || isAlreadyCompleted;

  // Detect if an Administrator is inspecting a course sale / learner order
  const isFromAdminSalesParam =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('from') === 'admin_sales';

  const isAdminSaleInspection = Boolean(
    isUserAdmin &&
      (isFromAdminSalesParam ||
        (order.buyer?.email && user?.email && order.buyer.email.toLowerCase() !== user.email.toLowerCase()))
  );

  const firstItem = order.items?.[0];
  const courseObj = firstItem?.course;
  const courseSlug = courseObj?.slug || (order as any).course_slug;
  const courseTitle = courseObj
    ? isAr
      ? courseObj.title_ar || courseObj.title_en
      : courseObj.title_en || courseObj.title_ar
    : isAr
      ? 'الدورة التعليمية'
      : 'Course Package';

  const partObj = firstItem?.part;
  const itemTypeLabel =
    firstItem?.item_type === 'part'
      ? isAr
        ? `جزء مفرد${partObj ? ` (#${partObj.part_number}: ${partObj.title_ar || partObj.title_en})` : ''}`
        : `Single Module${partObj ? ` (#${partObj.part_number}: ${partObj.title_en || partObj.title_ar})` : ''}`
      : isAr
        ? 'الحقيبة التدريبية الكاملة (شاملة جميع الأجزاء)'
        : 'Full Course Bundle (All Modules Included)';

  const formattedCreatedAt = order.created_at
    ? new Date(order.created_at).toLocaleString(locale === 'ar' ? 'ar' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '';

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

  // ============================================================================
  // ADMIN COURSE SALE & ORDER VERIFICATION VIEW
  // ============================================================================
  if (isAdminSaleInspection) {
    return (
      <div
        data-testid="admin-order-sale-receipt"
        className="max-w-2xl mx-auto bg-surface border border-border-subtle rounded-2xl shadow-lg overflow-hidden"
      >
        <div className="bg-emerald-600 p-6 text-white">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-white/90">
                  {isAr ? 'إشعار مبيعات الإدارة • سجل الطلب الموثق' : 'Admin Sales Verification • Official Order Record'}
                </span>
                <h1 className="text-lg sm:text-xl font-black tracking-tight">
                  {isAr ? `تفاصيل عملية بيع الدورة (#${order.order_number})` : `Course Sale Details (#${order.order_number})`}
                </h1>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-extrabold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {effectivelyCompleted
                  ? isAr
                    ? 'مكتمل ومدفوع'
                    : 'Completed & Paid'
                  : isAr
                    ? 'قيد الانتظار'
                    : 'Pending Payment'}
              </span>
            </span>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* 1. Buyer Identity Section */}
          <div className="p-4 rounded-xl bg-surface-secondary border border-border-subtle space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-content-primary">
              <UserIcon className="w-4 h-4 text-primary shrink-0" />
              <span>{isAr ? 'بيانات المتدرب المشتري' : 'Buyer / Learner Information'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-content-muted block mb-0.5">
                  {isAr ? 'اسم المتدرب' : 'Learner Name'}
                </span>
                <span className="font-bold text-content-primary">
                  <bdi>{order.buyer?.display_name || (isAr ? 'متدرب مسجل' : 'Registered Learner')}</bdi>
                </span>
              </div>

              <div>
                <span className="text-content-muted block mb-0.5">
                  {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                </span>
                <span className="font-bold text-content-primary font-mono">
                  <bdi dir="ltr">{order.buyer?.email || '—'}</bdi>
                </span>
              </div>

              {order.buyer?.learner_code && (
                <div>
                  <span className="text-content-muted block mb-0.5">
                    {isAr ? 'كود المتدرب (Learner Code)' : 'Learner Code'}
                  </span>
                  <span className="font-extrabold text-primary font-mono">
                    <bdi dir="ltr">{order.buyer.learner_code}</bdi>
                  </span>
                </div>
              )}

              {formattedCreatedAt && (
                <div>
                  <span className="text-content-muted block mb-0.5">
                    {isAr ? 'تاريخ العملية' : 'Transaction Date'}
                  </span>
                  <span className="font-semibold text-content-primary">
                    <bdi>{formattedCreatedAt}</bdi>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 2. Course & Financial Breakdown */}
          <div className="p-4 rounded-xl bg-surface-secondary border border-border-subtle space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-content-primary">
              <BookOpen className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>{isAr ? 'تفاصيل الدورة والمبلغ المحصّل' : 'Purchased Course & Financial Summary'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <span className="text-content-muted block mb-0.5">
                  {isAr ? 'الدورة التدريبية' : 'Course Title'}
                </span>
                <span className="text-sm font-extrabold text-content-primary">
                  <bdi>{courseTitle}</bdi>
                </span>
                <span className="block text-[11px] text-content-secondary mt-0.5">
                  {itemTypeLabel}
                </span>
              </div>

              <div>
                <span className="text-content-muted block mb-0.5">
                  {isAr ? 'المبلغ الإجمالي (USD)' : 'Total Amount (USD)'}
                </span>
                <span className="text-base font-black text-emerald-500 font-mono tabular-nums">
                  <bdi dir="ltr">${(order.total_amount_cents / 100).toFixed(2)} USD</bdi>
                </span>
              </div>

              <div>
                <span className="text-content-muted block mb-0.5">
                  {isAr ? 'رقم الطلب المرجعي' : 'Order Reference'}
                </span>
                <span className="text-sm font-extrabold text-primary font-mono tabular-nums">
                  <bdi dir="ltr">{order.order_number}</bdi>
                </span>
              </div>

              {order.latest_transaction && (
                <div className="sm:col-span-2 pt-2 border-t border-border-subtle flex items-center justify-between flex-wrap gap-2">
                  <span className="text-content-muted">
                    {isAr ? 'بوابة الدفع' : 'Payment Gateway'}:{' '}
                    <strong className="text-content-primary uppercase">
                      {order.latest_transaction.gateway}
                    </strong>
                  </span>
                  {order.latest_transaction.gateway_transaction_id && (
                    <span className="text-content-muted font-mono text-[11px]">
                      <bdi dir="ltr">TXN: {order.latest_transaction.gateway_transaction_id}</bdi>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3. Minted Promotional Tickets */}
          <div className="p-4 rounded-xl bg-surface-secondary border border-border-subtle space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold text-content-primary">
                <Ticket className="w-4 h-4 text-brand-gold shrink-0" />
                <span>{isAr ? 'تذاكر السحب الترويجية الممنوحة' : 'Granted Promotional Draw Tickets'}</span>
              </div>
              <span className="text-xs font-black text-brand-gold tabular-nums">
                {order.promotional_tickets_granted} {tCommon('ticket')}
              </span>
            </div>

            {order.tickets && order.tickets.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {order.tickets.map((tItem) => (
                  <span
                    key={tItem.id}
                    className="inline-flex items-center px-2.5 py-1 rounded-lg bg-surface border border-border-subtle text-[11px] font-mono font-bold text-primary tabular-nums"
                  >
                    <bdi dir="ltr">{tItem.serial_number}</bdi>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 4. Affiliate Attribution (if referred) */}
          {order.referral_summary && (
            <div className="p-4 rounded-xl bg-surface-secondary border border-border-subtle space-y-1.5 text-xs">
              <div className="font-extrabold text-content-primary">
                {isAr ? 'إحالة الشركاء (عمولة 40%)' : 'Affiliate Partner Attribution (40% Commission)'}
              </div>
              <div className="flex items-center justify-between flex-wrap gap-2 text-content-secondary">
                <span>
                  {isAr ? 'الشريك المسوّق:' : 'Referring Partner:'}{' '}
                  <strong className="text-content-primary">
                    {order.referral_summary.referrer_name || order.referral_summary.referral_code}
                  </strong>
                </span>
                {typeof order.referral_summary.commission_cents === 'number' && (
                  <span className="font-mono font-bold text-emerald-500">
                    <bdi dir="ltr">
                      +${(order.referral_summary.commission_cents / 100).toFixed(2)} USD
                    </bdi>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* 5. Admin Navigation Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <Link
              href="/admin"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>{isAr ? 'العودة للوحة الإدارة والمبيعات' : 'Back to Admin & Sales Hub'}</span>
            </Link>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
              {courseSlug && (
                <Link
                  href={`/courses/${courseSlug}`}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-primary text-xs font-bold transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 text-primary" />
                  <span>{isAr ? 'صفحة الدورة' : 'Course Page'}</span>
                </Link>
              )}
              <Link
                href="/notifications"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-primary text-xs font-bold transition-colors"
              >
                <span>{isAr ? 'كل الإشعارات' : 'All Notifications'}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // LEARNER ORDER CONFIRMATION & PAYMENT STATUS VIEW
  // ============================================================================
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
          courseSlug={courseSlug || firstItem?.course_id}
          initialStatus={order.status}
          initialPromotionalTickets={order.promotional_tickets_granted}
        />

        {/* Core Order Data Grid (100% USD-Only) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-surface-secondary">
          <div className="sm:col-span-2 pb-2 border-b border-border-subtle">
            <span className="text-xs text-content-secondary font-medium block">
              {isAr ? 'الدورة التدريبية' : 'Course'}
            </span>
            <span className="text-sm font-extrabold text-content-primary">
              <bdi>{courseTitle}</bdi>
            </span>
            <span className="block text-[11px] text-content-muted mt-0.5">
              {itemTypeLabel}
            </span>
          </div>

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
              {effectivelyCompleted ? (isAr ? 'المبلغ المدفوع' : 'Amount Paid') : t('amountDue')}
            </span>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-base font-extrabold text-content-primary font-mono">
                <bdi dir="ltr">${(order.total_amount_cents / 100).toFixed(2)} USD</bdi>
              </span>
            </div>
          </div>

          <div className="sm:col-span-2 pt-3 border-t border-border-subtle flex items-center justify-between">
            <span className="text-xs font-bold text-content-primary">
              {effectivelyCompleted
                ? isAr
                  ? 'تذاكر السحب الترويجية الصادرة'
                  : 'Minted Promotional Draw Tickets'
                : t('ticketsReserved')}
            </span>
            <div className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-brand-gold font-extrabold text-xs tabular-nums">
              <Ticket className="w-4 h-4 text-brand-gold" />
              <span>{order.promotional_tickets_granted} {tCommon('ticket')}</span>
            </div>
          </div>

          {order.tickets && order.tickets.length > 0 && (
            <div className="sm:col-span-2 flex flex-wrap gap-1.5 pt-1">
              {order.tickets.map((tItem) => (
                <span
                  key={tItem.id}
                  className="inline-flex items-center px-2.5 py-1 rounded-lg bg-surface border border-border-subtle text-[11px] font-mono font-bold text-primary tabular-nums"
                >
                  <bdi dir="ltr">{tItem.serial_number}</bdi>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 48-Hour TTL Expiration Notice — strictly for pending/unpaid orders */}
        {!effectivelyCompleted && (
          <div className="p-4 rounded-xl bg-surface-secondary text-content-secondary text-xs">
            <div className="flex items-center gap-2 font-bold text-content-primary mb-1">
              <Clock className="w-4 h-4 text-brand-gold" />
              <span>{t('ttlTitle')}</span>
            </div>
            <p className="leading-relaxed">
              {t('expiresNotice', { date: formattedExpiresAt })}
            </p>
          </div>
        )}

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

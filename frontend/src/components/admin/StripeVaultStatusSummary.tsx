'use client';

/**
 * Purpose: Read-only masked Stripe Vault status strip and paused-state notice (never exposes raw secrets).
 * Reused In: StripeKeyVaultCard.tsx (/admin/settings).
 * Key Props/Inputs: status (PaymentGatewayVaultStatus), locale (string).
 */

import React from 'react';
import { PauseCircle } from 'lucide-react';
import type { PaymentGatewayVaultStatus } from '@/hooks/admin/useAdminPaymentGateway';
import { formatDate } from '@/lib/admin/format';

interface StripeVaultStatusSummaryProps {
  status: PaymentGatewayVaultStatus;
  locale: string;
}

export function StripeVaultStatusSummary({ status, locale }: StripeVaultStatusSummaryProps) {
  const isAr = locale === 'ar';

  const sourceLabel =
    status.source === 'vault'
      ? isAr
        ? 'خزينة لوحة الإدارة (مشفر)'
        : 'Admin Vault (Encrypted)'
      : status.source === 'env'
        ? isAr
          ? 'ملف بيئة الخادم (.env)'
          : 'Server Environment (.env)'
        : isAr
          ? 'غير متصل'
          : 'Unconfigured';

  return (
    <div className="p-4 rounded-xl bg-surface border border-border-subtle space-y-3 text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <span className="text-content-muted block">{isAr ? 'المفتاح الفعّال' : 'Active Key'}</span>
          <span className="font-bold text-content-primary block">
            {status.key_last4 ? (
              <bdi dir="ltr" className="font-mono tabular-nums">
                {status.key_type === 'restricted' ? 'rk' : 'sk'}_{status.mode ?? 'live'}_••••{status.key_last4}
              </bdi>
            ) : isAr ? (
              'غير مضاف'
            ) : (
              'Not set'
            )}
          </span>
        </div>

        <div className="space-y-1">
          <span className="text-content-muted block">{isAr ? 'مصدر الإعداد' : 'Credential Source'}</span>
          <span className="font-bold text-content-primary block">{sourceLabel}</span>
        </div>

        <div className="space-y-1">
          <span className="text-content-muted block">{isAr ? 'آخر تحقق مباشر' : 'Last Live Check'}</span>
          <span className="font-semibold text-content-primary block">
            {status.last_verified_at ? formatDate(status.last_verified_at, locale) : '—'}
          </span>
        </div>
      </div>

      {status.is_paused && (
        <div
          className="pt-3 border-t border-border-subtle flex items-start gap-2 text-xs text-content-primary leading-relaxed"
          data-testid="stripe-vault-paused-banner"
        >
          <PauseCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <span>
            {isAr
              ? `بوابة الدفع متوقفة مؤقتاً${status.paused_at ? ` منذ ${formatDate(status.paused_at, locale)}` : ''}. عمليات الشراء الجديدة موقوفة، بينما تظل إشعارات الدفع الجارية ومفتاحك المحفوظ آمنة.`
              : `Payment gateway is paused${status.paused_at ? ` since ${formatDate(status.paused_at, locale)}` : ''}. New checkouts are disabled while your saved key and in-flight payments remain protected.`}
          </span>
        </div>
      )}
    </div>
  );
}

'use client';

import { useLocale } from 'next-intl';
import { useAdminSettings } from '@/hooks/admin/useAdminSettings';
import { useAdminSession } from '@/hooks/admin/useAdminSession';
import { SettingsForm } from '@/components/admin/SettingsForm';
import { StripeKeyVaultCard } from '@/components/admin/StripeKeyVaultCard';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { getUserErrorMessage } from '@/lib/user-error';
import { Loader2, Settings as SettingsIcon } from 'lucide-react';

export default function AdminSettingsPage() {
  const { user, can } = useAdminSession();
  const locale = useLocale();
  const isAr = locale === 'ar';
  const canManagePlatformSettings = can('manage_platform_settings');
  const canManagePaymentGateway =
    user?.is_protected_owner === true ||
    user?.is_permanent_admin === true ||
    user?.can_manage_payment_gateway === true ||
    can('manage_payment_gateway');

  const { settings, isLoading, isError, error } = useAdminSettings(canManagePlatformSettings);

  return (
    <AdminGuard requiredCapability={['manage_platform_settings', 'manage_payment_gateway']}>
      <div className="space-y-6" data-testid="admin-settings-page">
        <div>
          <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
            <SettingsIcon className="w-7 h-7 text-primary" />
            <span>
              {canManagePlatformSettings
                ? isAr
                  ? 'إعدادات المنصة والعمولات'
                  : 'Platform Settings & Commissions'
                : isAr
                  ? 'إعداد بوابة الدفع Stripe'
                  : 'Stripe Payment Gateway Setup'}
            </span>
          </h1>
          <p className="text-sm text-content-secondary mt-1">
            {canManagePlatformSettings
              ? isAr
                ? 'التحكم في نسبة عمولة التسويق والحدود المالية مع حفظ كامل لسجلات التدقيق.'
                : 'Configure affiliate commission rates and operational thresholds with full audit trail.'
              : isAr
                ? 'إدارة مفاتيح وحالة بوابة الدفع Stripe بصلاحية ممنوحة من مالك المنصة الأساسي.'
                : 'Manage Stripe API credentials and checkout pause status under Protected Owner authorization.'}
          </p>
        </div>

        <div className="space-y-8">
          {canManagePlatformSettings && (
            <>
              {isLoading ? (
                <div className="p-12 flex flex-col items-center justify-center space-y-3">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <p className="text-xs text-content-secondary">
                    {isAr ? 'جارِ تحميل الإعدادات...' : 'Loading settings...'}
                  </p>
                </div>
              ) : isError ? (
                <div className="p-6 rounded-2xl bg-surface border border-border-subtle text-content-primary text-sm">
                  {getUserErrorMessage(
                    error,
                    locale,
                    'تعذّر تحميل الإعدادات حالياً. يرجى المحاولة مرة أخرى.',
                    'Failed to load settings. Please try again.',
                    'load'
                  )}
                </div>
              ) : settings ? (
                <SettingsForm settings={settings} />
              ) : null}
            </>
          )}

          {canManagePaymentGateway && <StripeKeyVaultCard />}
        </div>
      </div>
    </AdminGuard>
  );
}

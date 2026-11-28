'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { toast } from 'sonner';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { useAdminCmsSection } from '@/hooks/admin/useAdminCms';
import { FeatureTogglesSectionContent } from '@/types/cms';
import { CmsFormLayout } from '@/components/admin/cms/CmsFormLayout';
import { getUserErrorMessage } from '@/lib/user-error';
import { AlertTriangle, Loader2, RefreshCw, ToggleRight } from 'lucide-react';

/**
 * Feature 042 switchboard. Each flag is presentation-level only: the backend
 * machinery (draws, ticket minting, commissions, referral capture) keeps
 * running regardless of visibility.
 */
const FLAG_DEFS: Array<{
  key: keyof FeatureTogglesSectionContent;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
}> = [
  {
    key: 'draws_section',
    ar: 'قسم السحوبات بالكامل',
    en: 'Entire draws section',
    descAr: 'صفحة /raffle و /draws والبث المباشر وإشعارات ترويج السحوبات في الجرس.',
    descEn: 'The /raffle and /draws pages, the live stream, and prize-draw bell notifications.',
  },
  {
    key: 'draws_showcase',
    ar: 'بطاقة عرض السحوبات في الصفحة الرئيسية',
    en: 'Draws showcase block on the landing page',
    descAr: 'كتلة عرض السحوبات ضمن أقسام الصفحة الرئيسية.',
    descEn: 'The draws showcase block among the landing page sections.',
  },
  {
    key: 'last_three_winners',
    ar: 'شريط آخر 3 فائزين',
    en: 'Last 3 winners strip',
    descAr: 'شريط آخر 3 فائزين في الصفحة الرئيسية.',
    descEn: 'The last 3 winners strip on the landing page.',
  },
  {
    key: 'last_ten_winners',
    ar: 'قسم آخر 10 فائزين ولوحة الشرف',
    en: 'Last 10 winners & Hall of Fame',
    descAr: 'قسم آخر 10 فائزين ولوحة الشرف في الصفحة الرئيسية.',
    descEn: 'The last 10 winners & Hall of Fame block on the landing page.',
  },
  {
    key: 'referral',
    ar: 'صفحة الشركاء 40% ورابط الإحالة',
    en: '40% partners page and referral entry',
    descAr: 'صفحة /affiliate وروابط الإحالة في القائمة وشريط التنقل.',
    descEn: 'The /affiliate page and referral links in the user menu and navigation.',
  },
  {
    key: 'tickets',
    ar: 'صفحة التذاكر وأزرار التذاكر',
    en: 'Tickets page and ticket buttons',
    descAr: 'صفحة /tickets وأزرار التذاكر في الترويسة والقائمة الجانبية.',
    descEn: 'The /tickets page and ticket buttons in the header and mobile navigation.',
  },
  {
    key: 'tickets_from_courses',
    ar: 'ذكر التذاكر المرفقة مع الدورات',
    en: 'Course-attached ticket mentions',
    descAr: 'التذاكر المرفقة ببطاقات الدورات وصفحاتها وصفحة الدفع.',
    descEn: 'Tickets attached to course cards, course pages, and the checkout sheet.',
  },
  {
    key: 'news_belt',
    ar: 'شريط الأخبار المتحرك',
    en: 'Scrolling news belt',
    descAr: 'الشريط المتحرك أعلى الشاشة (يمكن تعطيله أيضاً من إعدادات الواجهة).',
    descEn: 'The belt at the top of the screen (also controlled by the site shell setting).',
  },
];

export default function AdminFeatureTogglesPage() {
  const locale = useLocale();
  const router = useRouter();
  const isAr = locale === 'ar';

  const { content, isLoading, isError, error, isUpdating, isSuccess, updateError, updateContent, sectionData, refetch } =
    useAdminCmsSection<FeatureTogglesSectionContent>('feature_toggles');

  const [formData, setFormData] = useState<FeatureTogglesSectionContent | null>(null);

  useEffect(() => {
    if (content) {
      setFormData(content);
    }
  }, [content]);

  const handleToggle = (key: keyof FeatureTogglesSectionContent) => {
    setFormData((prev) => (prev ? { ...prev, [key]: !prev[key] } : prev));
  };

  const handleSave = async () => {
    if (!formData) return;
    try {
      await updateContent(formData);
      router.refresh();
      toast.success(
        isAr
          ? 'تم حفظ إعدادات إظهار الميزات. الصفحات العامة تتحدث فوراً.'
          : 'Feature visibility saved. Public pages update immediately.'
      );
    } catch {
      toast.error(
        getUserErrorMessage(
          updateError,
          locale,
          'تعذّر حفظ إعدادات إظهار الميزات. يرجى المحاولة مرة أخرى.',
          'Failed to save feature visibility. Please try again.',
          'save'
        )
      );
    }
  };

  // Load failure or unexpected empty state → inline error card with retry
  // (never window.alert; MASTER.md Law 1).
  if (isError || (!isLoading && !formData)) {
    return (
      <AdminGuard requiredCapability="manage_platform_settings">
        <div className="p-12 flex flex-col items-center justify-center space-y-4 text-center">
          <AlertTriangle className="w-8 h-8 text-amber-500" />
          <p className="text-sm font-semibold text-content-primary max-w-md">
            {getUserErrorMessage(
              error,
              locale,
              'تعذّر تحميل إعدادات إظهار الميزات. يرجى المحاولة مرة أخرى.',
              'Failed to load feature visibility settings. Please try again.',
              'load'
            )}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            data-testid="admin-features-retry-btn"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            {isAr ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      </AdminGuard>
    );
  }

  if (isLoading || !formData) {
    return (
      <AdminGuard requiredCapability="manage_platform_settings">
        <div className="p-12 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-xs text-content-secondary">
            {isAr ? 'جارِ تحميل إعدادات إظهار الميزات...' : 'Loading feature visibility settings...'}
          </p>
        </div>
      </AdminGuard>
    );
  }

  const activeCount = FLAG_DEFS.filter((def) => formData[def.key] === true).length;

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <CmsFormLayout
        title={isAr ? 'إظهار الميزات للمستخدمين (Feature Visibility)' : 'Learner Feature Visibility'}
        description={
          isAr
            ? 'إخفاء الميزات الترويجية عن المتعلمين: السحوبات، الجوائز، صفحة الشركاء، والتذاكر. الإخفاء على مستوى العرض فقط — تُستكمل عمليات السحوبات والعمولات والتذاكر في الخلفية دائماً.'
            : 'Hide promotional features from learners: draws, prizes, the partners page, and tickets. Presentation-level only — draws, commissions, and tickets keep running in the background.'
        }
        icon={ToggleRight}
        targetRoute="/"
        isSaving={isUpdating}
        isSaved={isSuccess}
        errorMessage={error?.message}
        updatedAt={sectionData?.updated_at}
        onSave={handleSave}
      >
        <div
          className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4"
          data-testid="admin-features-panel"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <h2 className="text-base font-bold text-content-primary">
              {isAr ? 'المفاتيح (مخفي افتراضياً)' : 'Switches (hidden by default)'}
            </h2>
            <span
              className="text-[11px] font-bold text-content-muted tabular-nums"
              data-testid="admin-features-active-count"
            >
              {isAr ? `${activeCount} من 8 مفعّلة` : `${activeCount} of 8 active`}
            </span>
          </div>

          <div className="space-y-3">
            {FLAG_DEFS.map((def) => {
              const checked = formData[def.key] === true;
              return (
                <label
                  key={def.key}
                  htmlFor={`feature-flag-${def.key}`}
                  data-testid={`admin-feature-flag-${def.key}`}
                  className="flex items-start justify-between gap-4 p-4 rounded-xl bg-surface-hover border border-border-subtle hover:border-primary/40 transition-colors cursor-pointer select-none"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold text-content-primary">{isAr ? def.ar : def.en}</p>
                    <p className="text-xs text-content-secondary leading-relaxed">
                      {isAr ? def.descAr : def.descEn}
                    </p>
                  </div>
                  <span className="relative shrink-0 inline-flex items-center">
                    <input
                      id={`feature-flag-${def.key}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggle(def.key)}
                      className="peer sr-only"
                    />
                    {/* RTL-safe switch: track + knob flip via peer-checked only */}
                    <span className="w-11 h-6 rounded-full bg-surface-elevated border border-border-subtle peer-checked:bg-primary transition-colors block" />
                    <span className="absolute start-1 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-content-muted peer-checked:bg-white peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5 transition-transform block" />
                  </span>
                </label>
              );
            })}
          </div>

          <p className="text-[11px] text-content-muted leading-relaxed pt-1">
            {isAr
              ? 'ملاحظة: الإخفاء يخص واجهة المتعلمين فقط. مساحات الإدارة (السحوبات، طلبات الفائزين، الشركاء، التسويات) وصفحات CMS تظل متاحة، وآليات الخلفية (إصدار التذاكر، العمولات، الجدولة، التقاط الإحالة) تعمل كالمعتاد.'
              : 'Note: this hides learner-facing surfaces only. Admin areas (draws, winner claims, affiliates, payouts) and CMS pages stay available, and backend machinery (ticket minting, commissions, scheduling, referral capture) continues as usual.'}
          </p>
        </div>
      </CmsFormLayout>
    </AdminGuard>
  );
}

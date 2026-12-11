'use client';

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { toast } from 'sonner';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { useAdminCmsSection } from '@/hooks/admin/useAdminCms';
import { AffiliatePortalSectionContent } from '@/types/cms';
import { CmsFormLayout } from '@/components/admin/cms/CmsFormLayout';
import {
  DEFAULT_REFERRAL_SHARE_TEMPLATE_AR,
  DEFAULT_REFERRAL_SHARE_TEMPLATE_EN,
  REFERRAL_PLACEHOLDER_TOKEN,
  REFERRAL_PLACEHOLDER_TOKEN_EN,
} from '@/lib/referral-share';
import { Users, Loader2, RotateCcw, MessageSquareShare } from 'lucide-react';

export default function AdminAffiliatePortalCmsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const { content, isLoading, isUpdating, isSuccess, error, updateContent, sectionData } =
    useAdminCmsSection<AffiliatePortalSectionContent>('affiliate_portal');

  const [formData, setFormData] = useState<AffiliatePortalSectionContent | null>(null);

  useEffect(() => {
    if (content) {
      setFormData({
        ...content,
        share_message_template_ar:
          content.share_message_template_ar || DEFAULT_REFERRAL_SHARE_TEMPLATE_AR,
        share_message_template_en:
          content.share_message_template_en || DEFAULT_REFERRAL_SHARE_TEMPLATE_EN,
      });
    }
  }, [content]);

  const handleChange = <K extends keyof AffiliatePortalSectionContent>(
    field: K,
    value: AffiliatePortalSectionContent[K]
  ) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleResetShareTemplates = () => {
    setFormData((prev) =>
      prev
        ? {
            ...prev,
            share_message_template_ar: DEFAULT_REFERRAL_SHARE_TEMPLATE_AR,
            share_message_template_en: DEFAULT_REFERRAL_SHARE_TEMPLATE_EN,
          }
        : prev
    );
    toast.success(
      isAr
        ? 'تمت استعادة قالب رسالة المشاركة الافتراضي. اضغط حفظ لتطبيق التغييرات.'
        : 'Default referral share templates restored. Click Save to apply changes.'
    );
  };

  const handleSave = async () => {
    if (!formData) return;
    await updateContent(formData);
  };

  if (isLoading || !formData) {
    return (
      <AdminGuard requiredCapability="manage_platform_settings">
        <div className="p-12 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-xs text-content-secondary">
            {isAr ? 'جارِ تحميل إعدادات بوابة الشركاء...' : 'Loading affiliate portal configuration...'}
          </p>
        </div>
      </AdminGuard>
    );
  }

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <CmsFormLayout
        title={isAr ? '3. صفحة الشركاء والمسوقين 40% (/affiliate)' : '3. 40% Affiliate & Partners Page CMS'}
        description={
          isAr
            ? 'تحكم كامل في جميع العناوين، الفقرات، الأوصاف، بطاقة رابط الإحالة، شريط التقدم، سياسة السحب، وقالب رسالة المشاركة الجاهزة (40%).'
            : 'Complete control over all titles, subtitles, referral link card copy, signup bonus tracker, withdrawal policy, and 40% share templates.'
        }
        icon={Users}
        targetRoute="/affiliate"
        isSaving={isUpdating}
        isSaved={isSuccess}
        errorMessage={error?.message}
        updatedAt={sectionData?.updated_at}
        onSave={handleSave}
      >
        {/* Authenticated Partner Dashboard Header */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
          <h2 className="text-base font-bold text-content-primary border-b border-border-subtle pb-3">
            {isAr ? 'ترويسة صفحة الشركاء 40% (Main Partner Page Header)' : 'Main Partner Page Header'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الشارة العلوية (عربي)' : 'Top Badge (AR)'}
              </label>
              <input
                type="text"
                value={formData.badge_ar || ''}
                onChange={(e) => handleChange('badge_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الشارة العلوية (إنجليزي)' : 'Top Badge (EN)'}
              </label>
              <input
                type="text"
                value={formData.badge_en || ''}
                onChange={(e) => handleChange('badge_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'العنوان الرئيسي لصفحة الشركاء (عربي)' : 'Partner Page Main Title (AR)'}
              </label>
              <input
                type="text"
                value={formData.banner_title_ar || ''}
                onChange={(e) => handleChange('banner_title_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'العنوان الرئيسي لصفحة الشركاء (إنجليزي)' : 'Partner Page Main Title (EN)'}
              </label>
              <input
                type="text"
                value={formData.banner_title_en || ''}
                onChange={(e) => handleChange('banner_title_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الوصف الفرعي لصفحة الشركاء (عربي)' : 'Partner Page Subtitle (AR)'}
              </label>
              <textarea
                rows={2}
                value={formData.banner_subtitle_ar || ''}
                onChange={(e) => handleChange('banner_subtitle_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الوصف الفرعي لصفحة الشركاء (إنجليزي)' : 'Partner Page Subtitle (EN)'}
              </label>
              <textarea
                rows={2}
                value={formData.banner_subtitle_en || ''}
                onChange={(e) => handleChange('banner_subtitle_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>
        </div>

        {/* Referral Link Card & Bonus Progress Copy */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
          <h2 className="text-base font-bold text-content-primary border-b border-border-subtle pb-3">
            {isAr ? 'بطاقة رابط الإحالة وشريط مكافأة التسجيل (Referral Card & Bonus Progress)' : 'Referral Link Card & Bonus Progress Copy'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان بطاقة رابط الإحالة (عربي)' : 'Referral Card Title (AR)'}
              </label>
              <input
                type="text"
                value={formData.referral_card_title_ar || ''}
                onChange={(e) => handleChange('referral_card_title_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان بطاقة رابط الإحالة (إنجليزي)' : 'Referral Card Title (EN)'}
              </label>
              <input
                type="text"
                value={formData.referral_card_title_en || ''}
                onChange={(e) => handleChange('referral_card_title_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'وصف بطاقة رابط الإحالة (عربي)' : 'Referral Card Subtitle (AR)'}
              </label>
              <input
                type="text"
                value={formData.referral_card_subtitle_ar || ''}
                onChange={(e) => handleChange('referral_card_subtitle_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'وصف بطاقة رابط الإحالة (إنجليزي)' : 'Referral Card Subtitle (EN)'}
              </label>
              <input
                type="text"
                value={formData.referral_card_subtitle_en || ''}
                onChange={(e) => handleChange('referral_card_subtitle_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'شرح مكافأة التذكرة المجانية (عربي)' : 'Signup Bonus Ticket Hint (AR)'}
              </label>
              <input
                type="text"
                value={formData.bonus_progress_hint_ar || ''}
                onChange={(e) => handleChange('bonus_progress_hint_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'شرح مكافأة التذكرة المجانية (إنجليزي)' : 'Signup Bonus Ticket Hint (EN)'}
              </label>
              <input
                type="text"
                value={formData.bonus_progress_hint_en || ''}
                onChange={(e) => handleChange('bonus_progress_hint_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>
        </div>

        {/* Onboarding Hero */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
          <h2 className="text-base font-bold text-content-primary border-b border-border-subtle pb-3">
            {isAr ? 'واجهة الشركاء غير المسجلين (Unauthenticated Onboarding Hero)' : 'Unauthenticated Onboarding Hero'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان البوابة (عربي)' : 'Onboarding Title (AR)'}
              </label>
              <input
                type="text"
                value={formData.onboarding_title_ar}
                onChange={(e) => handleChange('onboarding_title_ar', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان البوابة (إنجليزي)' : 'Onboarding Title (EN)'}
              </label>
              <input
                type="text"
                value={formData.onboarding_title_en}
                onChange={(e) => handleChange('onboarding_title_en', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'وصف برنامج الشركاء (عربي)' : 'Description (AR)'}
              </label>
              <textarea
                rows={2}
                value={formData.onboarding_desc_ar}
                onChange={(e) => handleChange('onboarding_desc_ar', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'وصف برنامج الشركاء (إنجليزي)' : 'Description (EN)'}
              </label>
              <textarea
                rows={2}
                value={formData.onboarding_desc_en}
                onChange={(e) => handleChange('onboarding_desc_en', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
          </div>
        </div>

        {/* Withdrawal Policy Notice */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
          <h2 className="text-base font-bold text-content-primary border-b border-border-subtle pb-3">
            {isAr ? 'إشعار سياسة السحب والحد الأدنى (Withdrawal Policy Notice)' : 'Withdrawal Policy Notice'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان السياسة (عربي)' : 'Policy Title (AR)'}
              </label>
              <input
                type="text"
                value={formData.policy_notice_title_ar}
                onChange={(e) => handleChange('policy_notice_title_ar', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان السياسة (إنجليزي)' : 'Policy Title (EN)'}
              </label>
              <input
                type="text"
                value={formData.policy_notice_title_en}
                onChange={(e) => handleChange('policy_notice_title_en', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'نص توضيح السحب (عربي)' : 'Policy Text (AR)'}
              </label>
              <textarea
                rows={2}
                value={formData.policy_notice_text_ar}
                onChange={(e) => handleChange('policy_notice_text_ar', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'نص توضيح السحب (إنجليزي)' : 'Policy Text (EN)'}
              </label>
              <textarea
                rows={2}
                value={formData.policy_notice_text_en}
                onChange={(e) => handleChange('policy_notice_text_en', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
          </div>
        </div>

        {/* Permanent Code & Cookie Guarantee */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h2 className="text-base font-bold text-content-primary">
              {isAr
                ? 'ضمان الحفظ الدائم للكود والكوكيز (Permanent Code & Cookie Guarantee)'
                : 'Permanent Code & Cookie Guarantee'}
            </h2>
            <input
              type="checkbox"
              checked={formData.is_visible !== false}
              onChange={(e) => handleChange('is_visible', e.target.checked)}
              className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان ضمان الحفظ الدائم (عربي)' : 'Guarantee Title (AR)'}
              </label>
              <input
                type="text"
                value={formData.coprize_rules_title_ar}
                onChange={(e) => handleChange('coprize_rules_title_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان ضمان الحفظ الدائم (إنجليزي)' : 'Guarantee Title (EN)'}
              </label>
              <input
                type="text"
                value={formData.coprize_rules_title_en}
                onChange={(e) => handleChange('coprize_rules_title_en', e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'شرح آلية الحفظ الدائم والربط (عربي)' : 'Persistence Explanation (AR)'}
              </label>
              <textarea
                rows={2}
                value={formData.coprize_rules_desc_ar}
                onChange={(e) => handleChange('coprize_rules_desc_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'شرح آلية الحفظ الدائم والربط (إنجليزي)' : 'Persistence Explanation (EN)'}
              </label>
              <textarea
                rows={2}
                value={formData.coprize_rules_desc_en}
                onChange={(e) => handleChange('coprize_rules_desc_en', e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
          </div>
        </div>

        {/* Pre-Written 40% Referral Share Message Template (AR / EN) */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center text-brand-gold shrink-0">
                <MessageSquareShare className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-content-primary">
                  {isAr
                    ? 'قالب رسالة المشاركة الجاهزة للعملاء (Pre-Written Referral Share Template — AR / EN)'
                    : 'Pre-Written Referral Share Template (AR / EN)'}
                </h2>
                <p className="text-xs text-content-secondary mt-0.5">
                  {isAr
                    ? 'النص الترويجي الجاهز الذي يتم نسخه أو مشاركته تلقائياً عند ضغط العميل أو المسوق على زر المشاركة.'
                    : 'Ready-made promotional copy shared or copied whenever a learner or partner clicks Share.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetShareTemplates}
              data-testid="reset-referral-template-btn"
              className="min-h-11 px-3.5 py-2 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-bold text-content-primary inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-brand-gold" />
              <span>
                {isAr
                  ? 'إعادة ضبط القالب الافتراضي'
                  : 'Reset to Default Template'}
              </span>
            </button>
          </div>

          {/* Placeholder Token Helper Notice */}
          <div className="p-3.5 rounded-xl bg-surface-secondary border border-border-subtle text-xs text-content-secondary leading-relaxed">
            {isAr ? (
              <>
                استخدم الرمز{' '}
                <code className="font-mono font-bold text-brand-gold px-1.5 py-0.5 rounded bg-surface border border-border-subtle">
                  {REFERRAL_PLACEHOLDER_TOKEN}
                </code>{' '}
                (للعربية) أو{' '}
                <code className="font-mono font-bold text-brand-gold px-1.5 py-0.5 rounded bg-surface border border-border-subtle">
                  {REFERRAL_PLACEHOLDER_TOKEN_EN}
                </code>{' '}
                (للإنجليزية) في المكان الذي تريد أن يظهر فيه رابط الإحالة الخاص بالعميل. في حال عدم كتابة الرمز، سيقوم النظام بإضافة رابط الإحالة تلقائياً في نهاية الرسالة.
              </>
            ) : (
              <>
                Include the placeholder{' '}
                <code className="font-mono font-bold text-brand-gold px-1.5 py-0.5 rounded bg-surface border border-border-subtle">
                  {REFERRAL_PLACEHOLDER_TOKEN_EN}
                </code>{' '}
                (EN) or{' '}
                <code className="font-mono font-bold text-brand-gold px-1.5 py-0.5 rounded bg-surface border border-border-subtle">
                  {REFERRAL_PLACEHOLDER_TOKEN}
                </code>{' '}
                (AR) where the learner&apos;s live referral URL should be inserted. If omitted, the referral URL is automatically appended at the end.
              </>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                {isAr ? 'قالب رسالة المشاركة (عربي)' : 'Share Message Template (AR)'}
              </label>
              <textarea
                rows={5}
                dir="rtl"
                data-testid="share-template-ar-input"
                value={formData.share_message_template_ar ?? ''}
                onChange={(e) => handleChange('share_message_template_ar', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-xs text-content-primary leading-relaxed focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                {isAr ? 'قالب رسالة المشاركة (إنجليزي)' : 'Share Message Template (EN)'}
              </label>
              <textarea
                rows={5}
                dir="ltr"
                data-testid="share-template-en-input"
                value={formData.share_message_template_en ?? ''}
                onChange={(e) => handleChange('share_message_template_en', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-xs text-content-primary leading-relaxed focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>
      </CmsFormLayout>
    </AdminGuard>
  );
}

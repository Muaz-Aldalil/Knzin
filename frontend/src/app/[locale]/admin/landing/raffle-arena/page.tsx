'use client';

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { useAdminCmsSection } from '@/hooks/admin/useAdminCms';
import { RaffleArenaSectionContent } from '@/types/cms';
import { CmsFormLayout } from '@/components/admin/cms/CmsFormLayout';
import { Trophy, Loader2 } from 'lucide-react';

export default function AdminRaffleArenaCmsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const { content, isLoading, isUpdating, isSuccess, error, updateContent, sectionData } =
    useAdminCmsSection<RaffleArenaSectionContent>('raffle_arena');

  const [formData, setFormData] = useState<RaffleArenaSectionContent | null>(null);

  useEffect(() => {
    if (content) {
      setFormData(content);
    }
  }, [content]);

  const handleChange = <K extends keyof RaffleArenaSectionContent>(
    field: K,
    value: RaffleArenaSectionContent[K]
  ) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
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
            {isAr ? 'جارِ تحميل إعدادات ساحة السحوبات...' : 'Loading raffle arena configuration...'}
          </p>
        </div>
      </AdminGuard>
    );
  }

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <CmsFormLayout
        title={isAr ? '2. صفحة السحوبات والجوائز (/draws & /raffle)' : '2. Draws & Prizes Page Presentation'}
        description={
          isAr
            ? 'تعديل الشارة العلوية، العنوان الرئيسي، الوصف، عنوان قسم السحوبات النشطة، ورسائل الحالة الفارغة في صفحة السحوبات.'
            : 'Configure top badge, main title, description, active draws section heading, and empty state copy on /draws.'
        }
        icon={Trophy}
        targetRoute="/draws"
        isSaving={isUpdating}
        isSaved={isSuccess}
        errorMessage={error?.message}
        updatedAt={sectionData?.updated_at}
        onSave={handleSave}
      >
        {/* Visibility toggle */}
        <div className="p-5 rounded-2xl bg-surface border border-border-subtle flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'ظهور ترويسة صفحة السحوبات' : 'Draws Page Header Visibility'}
            </h3>
            <p className="text-xs text-content-secondary mt-0.5">
              {isAr ? 'إظهار أو إخفاء العنوان الرئيسي والوصف في أعلى صفحة السحوبات.' : 'Show or hide the top header block on the Draws & Prizes page.'}
            </p>
          </div>
          <input
            type="checkbox"
            checked={formData.is_visible !== false}
            onChange={(e) => handleChange('is_visible', e.target.checked)}
            className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
          />
        </div>

        {/* Transparency Hero */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
          <h2 className="text-base font-bold text-content-primary border-b border-border-subtle pb-3">
            {isAr ? 'ترويسة صفحة السحوبات والجوائز (Draws Page Header)' : 'Draws Page Main Header'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الشارة العلوية (عربي)' : 'Top Badge (AR)'}
              </label>
              <input
                type="text"
                value={formData.hero_badge_ar || ''}
                onChange={(e) => handleChange('hero_badge_ar', e.target.value)}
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
                value={formData.hero_badge_en || ''}
                onChange={(e) => handleChange('hero_badge_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'العنوان الرئيسي لصفحة السحوبات (عربي)' : 'Main Title (AR)'}
              </label>
              <input
                type="text"
                value={formData.hero_title_ar || ''}
                onChange={(e) => handleChange('hero_title_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'العنوان الرئيسي لصفحة السحوبات (إنجليزي)' : 'Main Title (EN)'}
              </label>
              <input
                type="text"
                value={formData.hero_title_en || ''}
                onChange={(e) => handleChange('hero_title_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الوصف التوضيحي تحت العنوان (عربي)' : 'Description (AR)'}
              </label>
              <textarea
                rows={3}
                value={formData.hero_description_ar || ''}
                onChange={(e) => handleChange('hero_description_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الوصف التوضيحي تحت العنوان (إنجليزي)' : 'Description (EN)'}
              </label>
              <textarea
                rows={3}
                value={formData.hero_description_en || ''}
                onChange={(e) => handleChange('hero_description_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>
        </div>

        {/* Active Draws Section Labels */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
          <h2 className="text-base font-bold text-content-primary border-b border-border-subtle pb-3">
            {isAr ? 'عنوان قسم السحوبات النشطة وحالة عدم وجود سحوبات' : 'Active Draws Section & Empty State'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان قسم السحوبات النشطة (عربي)' : 'Active Draws Section Heading (AR)'}
              </label>
              <input
                type="text"
                value={formData.active_draws_title_ar || ''}
                onChange={(e) => handleChange('active_draws_title_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان قسم السحوبات النشطة (إنجليزي)' : 'Active Draws Section Heading (EN)'}
              </label>
              <input
                type="text"
                value={formData.active_draws_title_en || ''}
                onChange={(e) => handleChange('active_draws_title_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الوصف الفرعي لقسم السحوبات النشطة (عربي)' : 'Active Draws Section Subtitle (AR)'}
              </label>
              <input
                type="text"
                value={formData.active_draws_subtitle_ar || ''}
                onChange={(e) => handleChange('active_draws_subtitle_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الوصف الفرعي لقسم السحوبات النشطة (إنجليزي)' : 'Active Draws Section Subtitle (EN)'}
              </label>
              <input
                type="text"
                value={formData.active_draws_subtitle_en || ''}
                onChange={(e) => handleChange('active_draws_subtitle_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان الحالة الفارغة عند تعطيل جميع السحوبات (عربي)' : 'Empty State Title (AR)'}
              </label>
              <input
                type="text"
                value={formData.empty_draws_title_ar || ''}
                onChange={(e) => handleChange('empty_draws_title_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان الحالة الفارغة عند تعطيل جميع السحوبات (إنجليزي)' : 'Empty State Title (EN)'}
              </label>
              <input
                type="text"
                value={formData.empty_draws_title_en || ''}
                onChange={(e) => handleChange('empty_draws_title_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'وصف الحالة الفارغة (عربي)' : 'Empty State Description (AR)'}
              </label>
              <input
                type="text"
                value={formData.empty_draws_desc_ar || ''}
                onChange={(e) => handleChange('empty_draws_desc_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'وصف الحالة الفارغة (إنجليزي)' : 'Empty State Description (EN)'}
              </label>
              <input
                type="text"
                value={formData.empty_draws_desc_en || ''}
                onChange={(e) => handleChange('empty_draws_desc_en', e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
              />
            </div>
          </div>
        </div>

        {/* Per-Tier Draw Card Badges, Descriptions & CTA Overrides */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-5">
          <div className="border-b border-border-subtle pb-3">
            <h2 className="text-base font-bold text-content-primary">
              {isAr
                ? 'تخصيص بطاقات فئات السحوبات (الساعي، اليومي، الأسبوعي، الشهري) وزر الإجراء'
                : 'Per-Tier Draw Card Badges, Descriptions & CTA Button (Hourly, Daily, Weekly, Monthly)'}
            </h2>
            <p className="text-xs text-content-secondary mt-0.5">
              {isAr
                ? 'تحكم في شارات ووصف بطاقات السحب الساعي واليومي والأسبوعي والشهري وزر التصفح أسفل كل بطاقة.'
                : 'Customize the tier badge, description copy, and CTA button rendered on each active DrawCard across all 4 tiers.'}
            </p>
          </div>

          {/* Hourly Tier */}
          <div className="p-4 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-3">
            <h3 className="text-xs font-extrabold text-violet-500">
              {isAr ? 'بطاقة السحب الساعي ($100)' : 'Hourly Draw Card ($100)'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة السحب الساعي (عربي)' : 'Hourly Badge (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.hourly_badge_ar || ''}
                  onChange={(e) => handleChange('hourly_badge_ar', e.target.value)}
                  dir="rtl"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة السحب الساعي (إنجليزي)' : 'Hourly Badge (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.hourly_badge_en || ''}
                  onChange={(e) => handleChange('hourly_badge_en', e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'وصف السحب الساعي (عربي)' : 'Hourly Description (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.hourly_description_ar || ''}
                  onChange={(e) => handleChange('hourly_description_ar', e.target.value)}
                  dir="rtl"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'وصف السحب الساعي (إنجليزي)' : 'Hourly Description (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.hourly_description_en || ''}
                  onChange={(e) => handleChange('hourly_description_en', e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
            </div>
          </div>

          {/* Daily Tier */}
          <div className="p-4 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-3">
            <h3 className="text-xs font-extrabold text-primary">
              {isAr ? 'بطاقة السحب اليومي ($6,000)' : 'Daily Draw Card ($6,000)'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة السحب اليومي (عربي)' : 'Daily Badge (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.daily_badge_ar || ''}
                  onChange={(e) => handleChange('daily_badge_ar', e.target.value)}
                  dir="rtl"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة السحب اليومي (إنجليزي)' : 'Daily Badge (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.daily_badge_en || ''}
                  onChange={(e) => handleChange('daily_badge_en', e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'وصف السحب اليومي (عربي)' : 'Daily Description (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.daily_description_ar || ''}
                  onChange={(e) => handleChange('daily_description_ar', e.target.value)}
                  dir="rtl"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'وصف السحب اليومي (إنجليزي)' : 'Daily Description (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.daily_description_en || ''}
                  onChange={(e) => handleChange('daily_description_en', e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
            </div>
          </div>

          {/* Weekly Tier */}
          <div className="p-4 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-3">
            <h3 className="text-xs font-extrabold text-emerald-500">
              {isAr ? 'بطاقة السحب الأسبوعي ($30,000)' : 'Weekly Draw Card ($30,000)'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة السحب الأسبوعي (عربي)' : 'Weekly Badge (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.weekly_badge_ar || ''}
                  onChange={(e) => handleChange('weekly_badge_ar', e.target.value)}
                  dir="rtl"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة السحب الأسبوعي (إنجليزي)' : 'Weekly Badge (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.weekly_badge_en || ''}
                  onChange={(e) => handleChange('weekly_badge_en', e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'وصف السحب الأسبوعي (عربي)' : 'Weekly Description (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.weekly_description_ar || ''}
                  onChange={(e) => handleChange('weekly_description_ar', e.target.value)}
                  dir="rtl"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'وصف السحب الأسبوعي (إنجليزي)' : 'Weekly Description (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.weekly_description_en || ''}
                  onChange={(e) => handleChange('weekly_description_en', e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
            </div>
          </div>

          {/* Monthly Tier */}
          <div className="p-4 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-3">
            <h3 className="text-xs font-extrabold text-amber-500">
              {isAr ? 'بطاقة السحب الشهري الكبير ($100,000)' : 'Monthly Grand Draw Card ($100,000)'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة السحب الشهري (عربي)' : 'Monthly Badge (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.monthly_badge_ar || ''}
                  onChange={(e) => handleChange('monthly_badge_ar', e.target.value)}
                  dir="rtl"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة السحب الشهري (إنجليزي)' : 'Monthly Badge (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.monthly_badge_en || ''}
                  onChange={(e) => handleChange('monthly_badge_en', e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'وصف السحب الشهري (عربي)' : 'Monthly Description (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.monthly_description_ar || ''}
                  onChange={(e) => handleChange('monthly_description_ar', e.target.value)}
                  dir="rtl"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'وصف السحب الشهري (إنجليزي)' : 'Monthly Description (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.monthly_description_en || ''}
                  onChange={(e) => handleChange('monthly_description_en', e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                />
              </div>
            </div>
          </div>

          {/* Card CTA Button & Link */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'نص زر بطاقة السحب (عربي)' : 'Draw Card CTA Label (AR)'}
              </label>
              <input
                type="text"
                value={formData.cta_label_ar || ''}
                onChange={(e) => handleChange('cta_label_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'نص زر بطاقة السحب (إنجليزي)' : 'Draw Card CTA Label (EN)'}
              </label>
              <input
                type="text"
                value={formData.cta_label_en || ''}
                onChange={(e) => handleChange('cta_label_en', e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'رابط زر بطاقة السحب' : 'Draw Card CTA URL'}
              </label>
              <input
                type="text"
                value={formData.cta_url || ''}
                onChange={(e) => handleChange('cta_url', e.target.value)}
                dir="ltr"
                placeholder="/#catalog"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary font-mono"
              />
            </div>
          </div>
        </div>
      </CmsFormLayout>
    </AdminGuard>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { useAdminCmsSection } from '@/hooks/admin/useAdminCms';
import { HeroSectionContent } from '@/types/cms';
import { CmsFormLayout } from '@/components/admin/cms/CmsFormLayout';
import { Sparkles, Loader2, Trophy, Clock, Image as ImageIcon } from 'lucide-react';

export default function AdminHeroCmsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const { content, isLoading, isUpdating, isSuccess, error, updateContent } =
    useAdminCmsSection<HeroSectionContent>('hero');

  const [formData, setFormData] = useState<HeroSectionContent | null>(null);

  useEffect(() => {
    if (content) {
      setFormData(content);
    }
  }, [content]);

  const handleChange = (field: keyof HeroSectionContent, value: any) => {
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
            {isAr ? 'جارِ تحميل إعدادات البانر...' : 'Loading hero configuration...'}
          </p>
        </div>
      </AdminGuard>
    );
  }

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <CmsFormLayout
        title={
          isAr
            ? '1. الصفحة الرئيسية: البانر والعداد التنازلي وآخر 3 فائزين'
            : '1. Home Page: Hero Banner, Countdown Card & Last 3 Winners'
        }
        description={
          isAr
            ? 'تحكم كامل في النصوص، الشارات، الخلفية، بطاقة العداد التنازلي للسحب، وقسم آخر 3 فائزين في أعلى الصفحة الرئيسية.'
            : 'Full control over hero headlines, badges, backdrop image, live draw countdown card labels, and last 3 winners row.'
        }
        icon={Sparkles}
        targetRoute="/#hero"
        isSaving={isUpdating}
        isSaved={isSuccess}
        errorMessage={error?.message}
        onSave={handleSave}
      >
        <div className="space-y-6">
          {/* Visibility toggle */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-content-primary">
                {isAr ? 'ظهور محتوى البانر الرئيسي (Hero Stage)' : 'Hero Stage Visibility'}
              </h3>
              <p className="text-xs text-content-secondary mt-0.5">
                {isAr
                  ? 'إظهار أو إخفاء العنوان الرئيسي والوصف وأزرار التوجيه في أعلى الصفحة الرئيسية.'
                  : 'Show or hide the main hero headline, subheading, and CTA buttons on the home page.'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={formData.is_visible !== false}
              onChange={(e) => handleChange('is_visible', e.target.checked)}
              className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
            />
          </div>

          {/* Badge */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'شارة أعلى العنوان (Badge)' : 'Top Badge Text'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'النص بالعربية' : 'Arabic Text'}
                </label>
                <input
                  type="text"
                  value={formData.badge_ar || ''}
                  onChange={(e) => handleChange('badge_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'النص بالإنجليزية' : 'English Text'}
                </label>
                <input
                  type="text"
                  value={formData.badge_en || ''}
                  onChange={(e) => handleChange('badge_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Heading */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'العنوان الرئيسي (Main Heading)' : 'Main Heading'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'العنوان بالعربية' : 'Arabic Heading'}
                </label>
                <input
                  type="text"
                  value={formData.heading_ar || ''}
                  onChange={(e) => handleChange('heading_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none font-bold"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'العنوان بالإنجليزية' : 'English Heading'}
                </label>
                <input
                  type="text"
                  value={formData.heading_en || ''}
                  onChange={(e) => handleChange('heading_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none font-bold"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Subheading */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'النص التوضيحي (Subheading)' : 'Subheading Narrative'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الوصف بالعربية' : 'Arabic Subheading'}
                </label>
                <textarea
                  rows={3}
                  value={formData.subheading_ar || ''}
                  onChange={(e) => handleChange('subheading_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none resize-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الوصف بالإنجليزية' : 'English Subheading'}
                </label>
                <textarea
                  rows={3}
                  value={formData.subheading_en || ''}
                  onChange={(e) => handleChange('subheading_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none resize-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Hero Image URL */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-primary" />
              <span>{isAr ? 'صورة خلفية البانر الرئيسي (Hero Background Image)' : 'Hero Background Image URL'}</span>
            </h3>
            <div>
              <input
                type="text"
                value={formData.hero_image_url || ''}
                onChange={(e) => handleChange('hero_image_url', e.target.value)}
                placeholder="/images/hero/hero-direction-1-architectural-stage.jpg"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none font-mono"
                dir="ltr"
              />
            </div>
          </div>

          {/* Call to Actions */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'أزرار الدعوة للإجراء (CTA Buttons)' : 'Call To Action Buttons'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الزر الرئيسي (عربي)' : 'Primary CTA Label (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.primary_cta_label_ar || ''}
                  onChange={(e) => handleChange('primary_cta_label_ar', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الزر الرئيسي (إنجليزي)' : 'Primary CTA Label (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.primary_cta_label_en || ''}
                  onChange={(e) => handleChange('primary_cta_label_en', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'رابط الزر الرئيسي' : 'Primary CTA Link/Anchor'}
                </label>
                <input
                  type="text"
                  value={formData.primary_cta_url || ''}
                  onChange={(e) => handleChange('primary_cta_url', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الزر الثانوي (عربي - اختياري)' : 'Secondary CTA Label (AR - Optional)'}
                </label>
                <input
                  type="text"
                  value={formData.secondary_cta_label_ar || ''}
                  onChange={(e) => handleChange('secondary_cta_label_ar', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الزر الثانوي (إنجليزي - اختياري)' : 'Secondary CTA Label (EN - Optional)'}
                </label>
                <input
                  type="text"
                  value={formData.secondary_cta_label_en || ''}
                  onChange={(e) => handleChange('secondary_cta_label_en', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'رابط الزر الثانوي' : 'Secondary CTA Link/Anchor'}
                </label>
                <input
                  type="text"
                  value={formData.secondary_cta_url || ''}
                  onChange={(e) => handleChange('secondary_cta_url', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Interactive Draw Countdown Card Settings */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-content-primary">
                  {isAr
                    ? 'بطاقة العداد التنازلي للسحوبات الحية في الصفحة الرئيسية'
                    : 'Live Draw Countdown Card on Home Page'}
                </h3>
              </div>
              <input
                type="checkbox"
                id="timer_active"
                checked={formData.timer_active !== false}
                onChange={(e) => handleChange('timer_active', e.target.checked)}
                className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة بطاقة العداد (عربي)' : 'Countdown Card Badge (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.countdown_badge_ar || ''}
                  onChange={(e) => handleChange('countdown_badge_ar', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة بطاقة العداد (إنجليزي)' : 'Countdown Card Badge (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.countdown_badge_en || ''}
                  onChange={(e) => handleChange('countdown_badge_en', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'تسمية قيمة الجائزة (عربي)' : 'Prize Value Label (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.countdown_prize_label_ar || ''}
                  onChange={(e) => handleChange('countdown_prize_label_ar', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'تسمية قيمة الجائزة (إنجليزي)' : 'Prize Value Label (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.countdown_prize_label_en || ''}
                  onChange={(e) => handleChange('countdown_prize_label_en', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'زر مشاهدة السحوبات المباشرة (عربي)' : 'Watch Live Draws Button (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.countdown_watch_cta_ar || ''}
                  onChange={(e) => handleChange('countdown_watch_cta_ar', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'زر مشاهدة السحوبات المباشرة (إنجليزي)' : 'Watch Live Draws Button (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.countdown_watch_cta_en || ''}
                  onChange={(e) => handleChange('countdown_watch_cta_en', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'زر تصفح الدورات للدخول (عربي)' : 'Browse Courses Button (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.countdown_browse_cta_ar || ''}
                  onChange={(e) => handleChange('countdown_browse_cta_ar', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'زر تصفح الدورات للدخول (إنجليزي)' : 'Browse Courses Button (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.countdown_browse_cta_en || ''}
                  onChange={(e) => handleChange('countdown_browse_cta_en', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Last 3 Winners Column Settings */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-brand-gold" />
                <h3 className="text-sm font-bold text-content-primary">
                  {isAr
                    ? 'قسم آخر 3 فائزين في الصفحة الرئيسية (Last 3 Winners Column)'
                    : 'Last 3 Winners Column on Home Page'}
                </h3>
              </div>
              <input
                type="checkbox"
                checked={formData.latest_winners_visible !== false}
                onChange={(e) => handleChange('latest_winners_visible', e.target.checked)}
                className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'عنوان قسم آخر الفائزين (عربي)' : 'Recent Winners Heading (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.latest_winners_title_ar || ''}
                  onChange={(e) => handleChange('latest_winners_title_ar', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'عنوان قسم آخر الفائزين (إنجليزي)' : 'Recent Winners Heading (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.latest_winners_title_en || ''}
                  onChange={(e) => handleChange('latest_winners_title_en', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'زر استكشف جميع الفائزين (عربي)' : 'Explore All Winners CTA (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.latest_winners_cta_ar || ''}
                  onChange={(e) => handleChange('latest_winners_cta_ar', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'زر استكشف جميع الفائزين (إنجليزي)' : 'Explore All Winners CTA (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.latest_winners_cta_en || ''}
                  onChange={(e) => handleChange('latest_winners_cta_en', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>
        </div>
      </CmsFormLayout>
    </AdminGuard>
  );
}

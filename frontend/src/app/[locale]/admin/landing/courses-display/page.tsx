'use client';

import React, { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { useAdminCmsSection } from '@/hooks/admin/useAdminCms';
import { CoursesDisplaySectionContent, CourseCategoryFilterItem } from '@/types/cms';
import { CmsFormLayout } from '@/components/admin/cms/CmsFormLayout';
import { BookOpen, Loader2, Plus, Trash2, Filter } from 'lucide-react';

export default function AdminCoursesDisplayCmsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const { content, isLoading, isUpdating, isSuccess, error, updateContent } =
    useAdminCmsSection<CoursesDisplaySectionContent>('courses_display');

  const [formData, setFormData] = useState<CoursesDisplaySectionContent | null>(null);

  useEffect(() => {
    if (content) {
      setFormData(content);
    }
  }, [content]);

  const handleChange = (field: keyof CoursesDisplaySectionContent, value: any) => {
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
            {isAr ? 'جارِ تحميل إعدادات العرض...' : 'Loading display configuration...'}
          </p>
        </div>
      </AdminGuard>
    );
  }

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <CmsFormLayout
        title={isAr ? '1. الصفحة الرئيسية: عرض الدورات والمناهج التدريبية' : '1. Home Page: Courses Display & Curricula'}
        description={
          isAr
            ? 'التحكم في الشارة، العنوان، الوصف الفرعي، شارة خصم الباقة الكاملة، وشريط تصنيفات الدورات في الصفحة الرئيسية.'
            : 'Configure public course grid badge, headings, bundle savings badge, and category filter tabs.'
        }
        icon={BookOpen}
        targetRoute="/#catalog"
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
                {isAr ? 'ظهور ترويسة قسم الدورات في الصفحة الرئيسية' : 'Section Header Visibility'}
              </h3>
              <p className="text-xs text-content-secondary mt-0.5">
                {isAr ? 'إظهار عنوان ووصف قسم الدورات والمناهج في الواجهة العامة.' : 'Show or hide the course catalog header on the public landing page.'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={formData.is_visible}
              onChange={(e) => handleChange('is_visible', e.target.checked)}
              className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
            />
          </div>

          {/* Section Badge */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'شارة أعلى قسم الدورات (Section Badge)' : 'Section Top Badge'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الشارة بالعربية' : 'Arabic Badge'}
                </label>
                <input
                  type="text"
                  value={formData.section_badge_ar || ''}
                  onChange={(e) => handleChange('section_badge_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الشارة بالإنجليزية' : 'English Badge'}
                </label>
                <input
                  type="text"
                  value={formData.section_badge_en || ''}
                  onChange={(e) => handleChange('section_badge_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Section Titles */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'عنوان القسم (Section Title)' : 'Section Title'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'العنوان بالعربية' : 'Arabic Title'}
                </label>
                <input
                  type="text"
                  value={formData.section_title_ar || ''}
                  onChange={(e) => handleChange('section_title_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'العنوان بالإنجليزية' : 'English Title'}
                </label>
                <input
                  type="text"
                  value={formData.section_title_en || ''}
                  onChange={(e) => handleChange('section_title_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Section Subtitle */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'الوصف الفرعي (Section Subtitle)' : 'Section Subtitle'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الوصف بالعربية' : 'Arabic Subtitle'}
                </label>
                <input
                  type="text"
                  value={formData.section_subtitle_ar || ''}
                  onChange={(e) => handleChange('section_subtitle_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الوصف بالإنجليزية' : 'English Subtitle'}
                </label>
                <input
                  type="text"
                  value={formData.section_subtitle_en || ''}
                  onChange={(e) => handleChange('section_subtitle_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Bundle Badge Configuration */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-content-primary">
                  {isAr ? 'شارة توفير الباقة الكاملة' : 'Complete Bundle Savings Badge'}
                </h3>
                <p className="text-xs text-content-secondary mt-0.5">
                  {isAr ? 'عرض شارة ترويجية مميزة توضح وفر الشراء الكامل والتذاكر الإضافية.' : 'Display savings incentive badge on complete course package.'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={formData.show_bundle_discount_badge}
                onChange={(e) => handleChange('show_bundle_discount_badge', e.target.checked)}
                className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'نص الشارة بالعربية' : 'Badge Text (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.bundle_badge_text_ar || ''}
                  onChange={(e) => handleChange('bundle_badge_text_ar', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'نص الشارة بالإنجليزية' : 'Badge Text (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.bundle_badge_text_en || ''}
                  onChange={(e) => handleChange('bundle_badge_text_en', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Course Filtration & Custom Category Names */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4" data-testid="cms-course-filtration-settings">
            <div className="flex items-center justify-between">
              <div className="flex items-start gap-2.5">
                <Filter className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-content-primary">
                    {isAr ? 'شريط فلترة وتصنيف الدورات (Course Filtration Tabs)' : 'Course Category Filtration Bar'}
                  </h3>
                  <p className="text-xs text-content-secondary mt-0.5">
                    {isAr
                      ? 'تفعيل أزرار تصفية الدورات حسب التصنيف في قسم المناهج والدورات، وتخصيص أسماء التصنيفات أو إضافتها مباشرة من صفحة كل دورة.'
                      : 'Enable category filter tabs in the Certified Curricula & Courses section and customize category names.'}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={formData.show_category_filter !== false}
                onChange={(e) => handleChange('show_category_filter', e.target.checked)}
                className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'اسم زر عرض الكل (بالعربية)' : '"All Courses" Tab Label (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.all_filter_label_ar ?? 'جميع الدورات'}
                  onChange={(e) => handleChange('all_filter_label_ar', e.target.value)}
                  placeholder="جميع الدورات"
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'اسم زر عرض الكل (بالإنجليزية)' : '"All Courses" Tab Label (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.all_filter_label_en ?? 'All Courses'}
                  onChange={(e) => handleChange('all_filter_label_en', e.target.value)}
                  placeholder="All Courses"
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Custom Category Filter Names Builder */}
            <div className="pt-3 border-t border-border-subtle space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-content-primary block">
                    {isAr ? 'أسماء تصنيفات إضافية مخصصة (اختياري)' : 'Custom Filter Category Names (Optional)'}
                  </span>
                  <span className="text-[11px] text-content-muted">
                    {isAr
                      ? 'تظهر التصنيفات المسندة للدورات تلقائياً في شريط الفلترة، ويمكنك أيضاً تعريف أسماء تصنيفات مخصصة هنا.'
                      : 'Categories assigned to courses appear automatically; you can also pre-define custom category tabs here.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const current = Array.isArray(formData.custom_categories) ? formData.custom_categories : [];
                    const nextItem: CourseCategoryFilterItem = {
                      id: `cat-${Date.now()}`,
                      name_ar: '',
                      name_en: '',
                    };
                    handleChange('custom_categories', [...current, nextItem]);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-primary transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة اسم تصنيف' : 'Add Category Name'}</span>
                </button>
              </div>

              {Array.isArray(formData.custom_categories) && formData.custom_categories.length > 0 && (
                <div className="space-y-2.5">
                  {formData.custom_categories.map((cat, idx) => (
                    <div
                      key={cat.id || idx}
                      className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-center p-3 rounded-xl bg-surface-elevated/60 border border-border-subtle"
                    >
                      <input
                        type="text"
                        value={cat.name_ar || ''}
                        onChange={(e) => {
                          const updated = [...(formData.custom_categories || [])];
                          updated[idx] = { ...updated[idx], name_ar: e.target.value };
                          handleChange('custom_categories', updated);
                        }}
                        placeholder={isAr ? 'اسم التصنيف بالعربية' : 'Arabic Category Name'}
                        dir="rtl"
                        className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary focus:border-primary outline-none"
                      />
                      <input
                        type="text"
                        value={cat.name_en || ''}
                        onChange={(e) => {
                          const updated = [...(formData.custom_categories || [])];
                          updated[idx] = { ...updated[idx], name_en: e.target.value };
                          handleChange('custom_categories', updated);
                        }}
                        placeholder={isAr ? 'اسم التصنيف بالإنجليزية' : 'English Category Name'}
                        dir="ltr"
                        className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary focus:border-primary outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const updated = (formData.custom_categories || []).filter((_, i) => i !== idx);
                          handleChange('custom_categories', updated);
                        }}
                        className="p-2 rounded-lg text-content-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer justify-self-end"
                        title={isAr ? 'حذف التصنيف' : 'Remove category'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </CmsFormLayout>
    </AdminGuard>
  );
}

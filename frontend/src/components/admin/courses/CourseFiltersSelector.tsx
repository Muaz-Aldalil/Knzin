'use client';

import React, { useMemo } from 'react';
import { CourseCategoryEntry } from '@/types/admin';
import { useAdminCourseFilters } from '@/hooks/admin/useAdminCourses';
import { Check, Filter, Plus, X } from 'lucide-react';

const DEFAULT_PRESET_FILTERS: CourseCategoryEntry[] = [
  { name_ar: 'الإلكترونيات والأنظمة الذكية', name_en: 'Electronics & Smart Systems' },
  { name_ar: 'الطاقة والتبريد والسيارات', name_en: 'Energy, HVAC & Auto' },
  { name_ar: 'التصميم والعمل الحر', name_en: 'Design & Freelancing' },
  { name_ar: 'المشاريع الخدمية والضيافة', name_en: 'Service & Hospitality' },
];

export function isSameCourseFilter(a: CourseCategoryEntry, b: CourseCategoryEntry): boolean {
  const aAr = (a.name_ar || '').trim().toLowerCase();
  const aEn = (a.name_en || '').trim().toLowerCase();
  const bAr = (b.name_ar || '').trim().toLowerCase();
  const bEn = (b.name_en || '').trim().toLowerCase();
  return Boolean((aEn && bEn && aEn === bEn) || (aAr && bAr && aAr === bAr));
}

export function mergePendingCourseFilters(
  selected: CourseCategoryEntry[],
  pendingAr: string,
  pendingEn: string
): CourseCategoryEntry[] {
  const ar = pendingAr.trim() || pendingEn.trim();
  const en = pendingEn.trim() || pendingAr.trim();
  if (!ar && !en) {
    return selected;
  }
  const candidate: CourseCategoryEntry = { name_ar: ar, name_en: en };
  if (selected.some((item) => isSameCourseFilter(item, candidate))) {
    return selected;
  }
  return [...selected, candidate];
}

interface CourseFiltersSelectorProps {
  isAr: boolean;
  selectedCategories: CourseCategoryEntry[];
  onChangeSelectedCategories: (next: CourseCategoryEntry[]) => void;
  newFilterAr: string;
  onChangeNewFilterAr: (val: string) => void;
  newFilterEn: string;
  onChangeNewFilterEn: (val: string) => void;
}

export function CourseFiltersSelector({
  isAr,
  selectedCategories,
  onChangeSelectedCategories,
  newFilterAr,
  onChangeNewFilterAr,
  newFilterEn,
  onChangeNewFilterEn,
}: CourseFiltersSelectorProps) {
  const { filters: existingFilterTabs } = useAdminCourseFilters();

  const availablePool = useMemo(() => {
    const merged: CourseCategoryEntry[] = [];
    const addUnique = (entry: CourseCategoryEntry) => {
      const ar = (entry.name_ar || entry.name_en || '').trim();
      const en = (entry.name_en || entry.name_ar || '').trim();
      if (!ar && !en) return;
      const normalized = { name_ar: ar, name_en: en };
      if (!merged.some((m) => isSameCourseFilter(m, normalized))) {
        merged.push(normalized);
      }
    };

    for (const tab of existingFilterTabs) {
      addUnique({ name_ar: tab.name_ar, name_en: tab.name_en });
    }
    for (const preset of DEFAULT_PRESET_FILTERS) {
      addUnique(preset);
    }
    for (const sel of selectedCategories) {
      addUnique(sel);
    }

    return merged;
  }, [existingFilterTabs, selectedCategories]);

  const handleToggleFilter = (filter: CourseCategoryEntry) => {
    const exists = selectedCategories.some((item) => isSameCourseFilter(item, filter));
    if (exists) {
      onChangeSelectedCategories(
        selectedCategories.filter((item) => !isSameCourseFilter(item, filter))
      );
    } else {
      onChangeSelectedCategories([...selectedCategories, filter]);
    }
  };

  const handleAddInlineNewFilter = () => {
    const ar = newFilterAr.trim() || newFilterEn.trim();
    const en = newFilterEn.trim() || newFilterAr.trim();
    if (!ar && !en) return;

    const entry: CourseCategoryEntry = { name_ar: ar, name_en: en };
    if (!selectedCategories.some((item) => isSameCourseFilter(item, entry))) {
      onChangeSelectedCategories([...selectedCategories, entry]);
    }
    onChangeNewFilterAr('');
    onChangeNewFilterEn('');
  };

  return (
    <div
      className="p-4 rounded-xl bg-surface-elevated/50 border border-border-subtle space-y-4"
      data-testid="course-category-fields"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs font-bold text-content-primary">
            {isAr
              ? 'تبويبات وفلاتر الدورة (يمكن ربط الدورة بفلتر واحد أو عدة فلاتر معاً)'
              : 'Course Filter Tabs (Link to one or multiple filters simultaneously)'}
          </span>
        </div>
        <p className="text-[11px] text-content-muted leading-relaxed">
          {isAr
            ? 'اختر فلترًا واحدًا أو أكثر من الفلاتر الحالية، أو أضف تبويب فلترة جديداً ليظهر فوراً في قسم المناهج والدورات المعتمدة.'
            : 'Select one or more existing filter tabs, or add a brand-new filter tab to appear in the Certified Curricula & Courses section.'}
        </p>
      </div>

      {/* 1. Multi-Select Existing Filters */}
      <div className="space-y-2">
        <span className="text-[11px] font-semibold text-content-secondary block">
          {isAr
            ? 'الفلاتر والتبويبات المتاحة (انقر لاختيار فلتر أو أكثر):'
            : 'Available Filter Tabs (Click to link/unlink one or more):'}
        </span>
        <div className="flex flex-wrap items-center gap-2" data-testid="existing-course-filters-pool">
          {availablePool.map((filter) => {
            const isSelected = selectedCategories.some((item) => isSameCourseFilter(item, filter));
            return (
              <button
                key={`${filter.name_en}-${filter.name_ar}`}
                type="button"
                role="checkbox"
                aria-checked={isSelected}
                onClick={() => handleToggleFilter(filter)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-white shadow-2xs'
                    : 'bg-surface border border-border-subtle text-content-secondary hover:text-content-primary hover:border-primary/40'
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                <span>{isAr ? filter.name_ar : filter.name_en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Currently Linked Filters Summary */}
      {selectedCategories.length > 0 && (
        <div className="pt-2 border-t border-border-subtle/70 space-y-2" data-testid="selected-course-filters-list">
          <span className="text-[11px] font-semibold text-emerald-500 dark:text-emerald-400 block">
            {isAr
              ? `الفلاتر المرتبطة بهذه الدورة (${selectedCategories.length}):`
              : `Filters Linked to This Course (${selectedCategories.length}):`}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {selectedCategories.map((cat) => (
              <span
                key={`linked-${cat.name_en}-${cat.name_ar}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold"
              >
                <span>
                  {cat.name_ar} {cat.name_en && cat.name_en !== cat.name_ar ? `• ${cat.name_en}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleFilter(cat)}
                  className="p-0.5 rounded hover:bg-primary/20 text-primary cursor-pointer"
                  title={isAr ? 'إلغاء ربط هذا الفلتر' : 'Unlink this filter'}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 3. Add a New Filter Tab Inline */}
      <div className="pt-3 border-t border-border-subtle/70 space-y-2.5">
        <span className="text-[11px] font-bold text-content-primary block">
          {isAr
            ? '+ إضافة تبويب / فلتر جديد وربطه بهذه الدورة:'
            : '+ Create a New Filter Tab & Link to This Course:'}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-semibold text-content-secondary mb-1">
              {isAr ? 'اسم الفلتر الجديد (بالعربية)' : 'New Filter Name (Arabic)'}
            </label>
            <input
              type="text"
              value={newFilterAr}
              onChange={(e) => onChangeNewFilterAr(e.target.value)}
              placeholder={isAr ? 'مثال: مسار الذكاء الاصطناعي' : 'e.g. مسار الذكاء الاصطناعي'}
              data-testid="course-category-ar-input"
              dir="rtl"
              className="w-full px-3.5 py-2 bg-surface-card border border-border-subtle rounded-xl text-xs sm:text-sm text-content-primary focus:outline-hidden focus:border-primary transition-colors"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-semibold text-content-secondary mb-1">
              {isAr ? 'اسم الفلتر الجديد (بالإنجليزية)' : 'New Filter Name (English)'}
            </label>
            <input
              type="text"
              value={newFilterEn}
              onChange={(e) => onChangeNewFilterEn(e.target.value)}
              placeholder="e.g. AI & Automation Track"
              data-testid="course-category-en-input"
              dir="ltr"
              className="w-full px-3.5 py-2 bg-surface-card border border-border-subtle rounded-xl text-xs sm:text-sm text-content-primary focus:outline-hidden focus:border-primary transition-colors"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="button"
              data-testid="add-course-filter-btn"
              onClick={handleAddInlineNewFilter}
              disabled={!newFilterAr.trim() && !newFilterEn.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'إضافة وربط' : 'Add & Link'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

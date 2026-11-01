'use client';

import React, { useState, useEffect } from 'react';
import { AdminCourse, AdminCourseFilterTab } from '@/types/admin';
import { useAdminCourseFilters } from '@/hooks/admin/useAdminCourses';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import {
  Check,
  Edit3,
  Filter,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';

interface ManageCourseFiltersModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAr: boolean;
  courses: AdminCourse[];
  onUpdated?: () => void;
}

export function ManageCourseFiltersModal({
  isOpen,
  onClose,
  isAr,
  courses,
  onUpdated,
}: ManageCourseFiltersModalProps) {
  const { showSuccess, showError, showWarning } = useAdminFeedback();
  const {
    filters,
    isLoading,
    upsertFilter,
    isSavingFilter,
    deleteFilter,
    isDeletingFilter,
  } = useAdminCourseFilters(isOpen);

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [oldNameAr, setOldNameAr] = useState('');
  const [oldNameEn, setOldNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const resetForm = () => {
    setEditingKey(null);
    setOldNameAr('');
    setOldNameEn('');
    setNameAr('');
    setNameEn('');
    setSelectedCourseIds([]);
  };

  const handleStartEdit = (tab: AdminCourseFilterTab) => {
    setEditingKey(tab.key);
    setOldNameAr(tab.name_ar);
    setOldNameEn(tab.name_en);
    setNameAr(tab.name_ar);
    setNameEn(tab.name_en);
    setSelectedCourseIds(tab.course_ids || []);
  };

  const handleToggleCourseId = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleSubmitFilter = async (e: React.FormEvent) => {
    e.preventDefault();
    const ar = nameAr.trim() || nameEn.trim();
    const en = nameEn.trim() || nameAr.trim();

    if (!ar && !en) {
      showWarning(
        isAr
          ? 'يرجى إدخال اسم الفلتر بالعربية أو الإنجليزية.'
          : 'Please enter the filter tab name in Arabic or English.'
      );
      return;
    }

    try {
      await upsertFilter({
        name_ar: ar,
        name_en: en,
        old_name_ar: editingKey ? oldNameAr : undefined,
        old_name_en: editingKey ? oldNameEn : undefined,
        course_ids: selectedCourseIds,
      });

      showSuccess(
        editingKey
          ? isAr
            ? 'تم تحديث الفلتر وربط الدورات المحددة بنجاح.'
            : 'Filter tab and linked courses updated successfully.'
          : isAr
          ? 'تم إنشاء تبويب الفلترة الجديد وربط الدورات بنجاح.'
          : 'New filter tab created and linked to courses successfully.'
      );
      resetForm();
      onUpdated?.();
    } catch (err: any) {
      console.error(err);
      showError(
        err,
        undefined,
        isAr ? 'حدث خطأ أثناء حفظ الفلتر.' : 'Failed to save filter tab.'
      );
    }
  };

  const handleDeleteTab = async (tab: AdminCourseFilterTab) => {
    try {
      await deleteFilter({
        name_ar: tab.name_ar,
        name_en: tab.name_en,
        key: tab.key,
      });
      if (editingKey === tab.key) {
        resetForm();
      }
      showSuccess(
        isAr
          ? 'تم حذف الفلتر وإلغاء ربطه مع بقاء الدورات نشطة تحت جميع الدورات.'
          : 'Filter tab deleted and unlinked while keeping courses active under All Courses.'
      );
      onUpdated?.();
    } catch (err: any) {
      console.error(err);
      showError(
        err,
        undefined,
        isAr ? 'تعذّر حذف الفلتر.' : 'Failed to delete filter tab.'
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      data-testid="manage-course-filters-modal"
    >
      <div className="bg-surface-card border border-border-subtle rounded-2xl max-w-3xl w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border-subtle flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Filter className="w-5 h-5 text-primary shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-content-primary">
                {isAr
                  ? 'إدارة تبويبات الفلترة وربط الدورات'
                  : 'Manage Filter Tabs & Course Linking'}
              </h2>
              <p className="text-xs text-content-secondary">
                {isAr
                  ? 'أضف تبويب فلترة جديداً أو عدّل الفلاتر الحالية واربط أي دورة بفلتر واحد أو أكثر.'
                  : 'Create new filter tabs, edit existing tabs, and link any course to one or multiple filters.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-surface-elevated hover:bg-surface-secondary text-content-secondary hover:text-content-primary transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* 1. Create / Edit Filter Form + Course Multi-Select */}
          <form
            onSubmit={handleSubmitFilter}
            className="p-4 rounded-2xl bg-surface-elevated/60 border border-border-subtle space-y-4"
            data-testid="upsert-course-filter-form"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-content-primary">
                {editingKey
                  ? isAr
                    ? `تعديل الفلتر وربط الدورات: ${oldNameAr}`
                    : `Edit Filter & Link Courses: ${oldNameEn}`
                  : isAr
                  ? '+ إنشاء تبويب فلترة جديد وربط الدورات به'
                  : '+ Create New Filter Tab & Link Courses'}
              </h3>
              {editingKey && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-content-secondary hover:text-content-primary cursor-pointer"
                >
                  {isAr ? 'إلغاء التعديل' : 'Cancel Edit'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'اسم الفلتر (بالعربية) *' : 'Filter Tab Name (Arabic) *'}
                </label>
                <input
                  type="text"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder={isAr ? 'مثال: الدورات الأكثر طلباً' : 'e.g. الدورات الأكثر طلباً'}
                  data-testid="modal-filter-name-ar-input"
                  dir="rtl"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-card border border-border-subtle text-sm text-content-primary focus:border-primary outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'اسم الفلتر (بالإنجليزية) *' : 'Filter Tab Name (English) *'}
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Most Popular Courses"
                  data-testid="modal-filter-name-en-input"
                  dir="ltr"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-card border border-border-subtle text-sm text-content-primary focus:border-primary outline-hidden"
                />
              </div>
            </div>

            {/* Course Linking Checkboxes */}
            {courses.length > 0 && (
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-semibold text-content-secondary">
                  {isAr
                    ? `اختر الدورات المرتبطة بهذا الفلتر (${selectedCourseIds.length} محددة):`
                    : `Select Courses Linked to This Filter (${selectedCourseIds.length} selected):`}
                </label>
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto p-2 rounded-xl bg-surface-card border border-border-subtle"
                  data-testid="modal-filter-courses-checklist"
                >
                  {courses.map((course) => {
                    const checked = selectedCourseIds.includes(course.id);
                    return (
                      <button
                        key={course.id}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => handleToggleCourseId(course.id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-start text-xs font-semibold transition-colors cursor-pointer ${
                          checked
                            ? 'bg-primary/15 text-primary border border-primary/40'
                            : 'hover:bg-surface-elevated text-content-secondary border border-transparent'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? 'bg-primary border-primary text-white'
                              : 'border-border-subtle bg-surface'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span className="truncate">
                          {isAr ? course.title_ar : course.title_en}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isSavingFilter}
                data-testid="modal-save-filter-btn"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSavingFilter ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : editingKey ? (
                  <Save className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>
                  {editingKey
                    ? isAr
                      ? 'حفظ تعديلات الفلتر والربط'
                      : 'Save Filter & Course Links'
                    : isAr
                    ? 'إضافة الفلتر وربط الدورات المحددة'
                    : 'Create Filter & Link Selected Courses'}
                </span>
              </button>
            </div>
          </form>

          {/* 2. Existing Filter Tabs List */}
          <div className="space-y-3">
            <h3 className="text-xs sm:text-sm font-bold text-content-primary">
              {isAr
                ? `التبويبات والفلاتر الحالية (${filters.length})`
                : `Existing Filter Tabs (${filters.length})`}
            </h3>

            {isLoading ? (
              <div className="py-8 flex items-center justify-center text-content-muted">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : filters.length === 0 ? (
              <p className="text-xs text-content-muted py-4 text-center">
                {isAr
                  ? 'لا توجد فلاتر مضافة بعد. استخدم النموذج أعلاه لإضافة أول فلتر.'
                  : 'No filter tabs yet. Use the form above to add your first filter tab.'}
              </p>
            ) : (
              <div className="space-y-2" data-testid="existing-filter-tabs-list">
                {filters.map((tab) => (
                  <div
                    key={tab.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-elevated/40 border border-border-subtle"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-content-primary">
                          {tab.name_ar}
                        </span>
                        <span className="text-xs text-content-muted">•</span>
                        <span className="text-xs font-semibold text-content-secondary" dir="ltr">
                          {tab.name_en}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] font-bold">
                          {tab.courses_count}{' '}
                          {isAr ? 'دورات مرتبطة' : 'linked courses'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(tab)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-xs font-bold text-content-primary hover:text-primary transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-primary" />
                        <span>{isAr ? 'تعديل / ربط دورات' : 'Edit / Link Courses'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isDeletingFilter}
                        onClick={() => handleDeleteTab(tab)}
                        className="p-1.5 rounded-lg bg-surface-card hover:bg-rose-500/10 border border-border-subtle text-content-muted hover:text-rose-400 transition-colors cursor-pointer"
                        title={
                          isAr
                            ? 'حذف التبويب وإلغاء ربطه (مع بقاء الدورات تحت جميع الدورات)'
                            : 'Delete filter tab and unlink from courses'
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { useAdminCourses, useAdminCourseFilters } from '@/hooks/admin/useAdminCourses';
import { AdminCourse } from '@/types/admin';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { DataTable, Column } from '@/components/admin/DataTable';
import {
  useSlidingTabIndicator,
  AdminSlidingPill,
} from '@/components/admin/AdminAnimatedTabs';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { ManageCourseFiltersModal } from '@/components/admin/courses/ManageCourseFiltersModal';
import { apiClient } from '@/lib/api-client';
import {
  BookOpen,
  Plus,
  Edit3,
  Search,
  Layers,
  CheckCircle,
  PauseCircle,
  Trash2,
  Ticket,
  DollarSign,
  PlayCircle,
  ExternalLink,
  BookMarked,
  Filter,
  ChevronUp,
  ChevronDown,
  ChevronsUp,
  ChevronsDown,
  Sparkles,
} from 'lucide-react';

export default function AdminCoursesPage() {
  const locale = useLocale();
  const router = useRouter();
  const isAr = locale === 'ar';
  const queryClient = useQueryClient();
  const { showError, showSuccess } = useAdminFeedback();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);

  const [courseToDelete, setCourseToDelete] = useState<AdminCourse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isManageFiltersOpen, setIsManageFiltersOpen] = useState(false);

  const { filters: filterTabs, refetch: refetchFilters } = useAdminCourseFilters();
  const { courses: allCoursesForModal } = useAdminCourses(undefined, undefined, 1, isManageFiltersOpen);

  const { trackRef: statusTrackRef, sliderMetrics: statusSlider } =
    useSlidingTabIndicator<HTMLDivElement>(statusFilter, isAr);
  const { trackRef: categoryTrackRef, sliderMetrics: categorySlider } =
    useSlidingTabIndicator<HTMLDivElement>(categoryFilter || '__all__', isAr, [filterTabs.length]);

  const getCourseFilterLabels = (item: AdminCourse): string[] => {
    if (Array.isArray(item.categories) && item.categories.length > 0) {
      return item.categories
        .map((c) => (isAr ? c.name_ar || c.name_en : c.name_en || c.name_ar))
        .filter(Boolean);
    }
    const single = isAr ? item.category_ar || item.category_en : item.category_en || item.category_ar;
    return single ? [single] : [];
  };

  const {
    courses,
    pagination,
    kpis,
    isLoading,
    refetch,
    reorderCourse,
    isReorderingCourse,
  } = useAdminCourses(
    search,
    statusFilter === 'all' ? undefined : statusFilter === 'active',
    page,
    true,
    categoryFilter || undefined
  );

  const handleReorderCourse = async (
    courseId: string,
    direction: 'up' | 'down' | 'top' | 'bottom'
  ) => {
    try {
      await reorderCourse({ courseId, direction });
      showSuccess(
        isAr
          ? 'تم تحديث ترتيب عرض الدورة بنجاح.'
          : 'Course display order updated successfully.'
      );
      refetch();
    } catch (err: any) {
      console.error(err);
      showError(
        err,
        undefined,
        isAr ? 'تعذّر تحديث ترتيب الدورة.' : 'Failed to update course order.'
      );
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    refetch();
  };

  const handleDeleteCourse = async () => {
    if (!courseToDelete) return;
    setIsDeleting(true);
    try {
      const res = await apiClient<{
        action_taken?: string;
        message?: string;
        message_ar?: string;
        message_en?: string;
      }>(`/admin/courses/${courseToDelete.id}`, {
        method: 'DELETE',
      });
      setCourseToDelete(null);
      const actionTaken = res?.action_taken;
      const localizedSuccessMsg = isAr
        ? res?.message_ar ||
          (actionTaken === 'archived'
            ? 'تم إيقاف وأرشفة الدورة بأمان للحفاظ على صلاحيات الطلاب المشتركين وسجل المشتريات.'
            : actionTaken === 'deleted'
              ? 'تم حذف الدورة وجميع أجزائها المسودة نهائياً بنجاح.'
              : 'تمت معالجة حذف أو أرشفة الدورة بنجاح.')
        : res?.message_en ||
          res?.message ||
          (actionTaken === 'archived'
            ? 'Course deactivated and archived to preserve active learner entitlements and purchase history.'
            : 'Course and draft parts deleted permanently.');

      showSuccess(localizedSuccessMsg);
      await Promise.all([
        refetch(),
        refetchFilters(),
        queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'courses', 'filters'] }),
        queryClient.invalidateQueries({ queryKey: ['courses'] }),
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      ]);
      router.refresh();
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّرت أرشفة أو حذف الدورة حالياً.' : 'Unable to delete or archive course right now.');
      void refetch();
      void refetchFilters();
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async (courseId: string) => {
    try {
      await apiClient(`/admin/courses/${courseId}/toggle-status`, {
        method: 'POST',
      });
      showSuccess(isAr ? 'تم تغيير حالة تفعيل الدورة بنجاح.' : 'Course activation status updated successfully.');
      await Promise.all([
        refetch(),
        refetchFilters(),
        queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'courses', 'filters'] }),
        queryClient.invalidateQueries({ queryKey: ['courses'] }),
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      ]);
      router.refresh();
    } catch (err: any) {
      console.error(err);
      showError(err, undefined, isAr ? 'تعذّر تغيير حالة الدورة.' : 'Failed to toggle course status.');
    }
  };

  const columns: Column<AdminCourse>[] = [
    {
      key: 'sort_order',
      header: isAr ? 'الترتيب' : 'Order',
      className: 'min-w-[108px] whitespace-nowrap',
      render: (item) => {
        const isFreeCourse = item.bundle_price_cents === 0;
        if (isFreeCourse) {
          return (
            <span
              data-testid={`course-pinned-free-${item.id}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[11px] font-extrabold border border-emerald-500/30"
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>{isAr ? 'مثبت بالأعلى (مجاني)' : 'Pinned Top (Free)'}</span>
            </span>
          );
        }

        return (
          <div className="flex items-center gap-1" data-testid={`course-reorder-controls-${item.id}`}>
            <button
              type="button"
              disabled={isReorderingCourse}
              onClick={() => void handleReorderCourse(item.id, 'top')}
              className="p-1 rounded-lg bg-surface-elevated hover:bg-primary/15 text-content-secondary hover:text-primary border border-border-subtle transition-colors cursor-pointer disabled:opacity-40"
              title={isAr ? 'نقل للأول (الأعلى)' : 'Move to Top (First)'}
            >
              <ChevronsUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={isReorderingCourse}
              onClick={() => void handleReorderCourse(item.id, 'up')}
              className="p-1 rounded-lg bg-surface-elevated hover:bg-primary/15 text-content-secondary hover:text-primary border border-border-subtle transition-colors cursor-pointer disabled:opacity-40"
              title={isAr ? 'تحريك خطوة للأعلى' : 'Move Up'}
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={isReorderingCourse}
              onClick={() => void handleReorderCourse(item.id, 'down')}
              className="p-1 rounded-lg bg-surface-elevated hover:bg-primary/15 text-content-secondary hover:text-primary border border-border-subtle transition-colors cursor-pointer disabled:opacity-40"
              title={isAr ? 'تحريك خطوة للأسفل' : 'Move Down'}
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={isReorderingCourse}
              onClick={() => void handleReorderCourse(item.id, 'bottom')}
              className="p-1 rounded-lg bg-surface-elevated hover:bg-primary/15 text-content-secondary hover:text-primary border border-border-subtle transition-colors cursor-pointer disabled:opacity-40"
              title={isAr ? 'نقل للأخير (الأسفل)' : 'Move to Bottom (Last)'}
            >
              <ChevronsDown className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      },
    },
    {
      key: 'title',
      header: isAr ? 'الدورة التدريبية' : 'Course',
      className: 'min-w-[180px] max-w-[260px]',
      render: (item) => (
        <div className="space-y-1.5 py-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={`/${locale}/admin/courses/${item.id}`}
              className="font-bold text-content-primary hover:text-primary text-sm transition-colors leading-snug line-clamp-2"
            >
              {isAr ? item.title_ar : item.title_en}
            </Link>
            <Link
              href={`/${locale}/courses/${item.slug}`}
              target="_blank"
              className="p-1 rounded-md text-content-muted hover:text-primary hover:bg-surface-elevated transition-colors shrink-0"
              title={isAr ? 'عرض في الموقع العام' : 'View in public catalog'}
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-content-muted flex-wrap">
            {getCourseFilterLabels(item).map((label) => (
              <span
                key={`${item.id}-${label}`}
                className="text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md inline-block max-w-[200px] truncate"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      ),
    },
    {
      key: 'pricing',
      header: isAr ? 'السعر والتذاكر' : 'Pricing & Tickets',
      className: 'min-w-[115px] whitespace-nowrap',
      render: (item) => (
        <div className="flex flex-col gap-1.5 whitespace-nowrap py-0.5">
          {/* Price row */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className="inline-flex items-center gap-0.5 text-emerald-500 dark:text-emerald-400 text-xs font-extrabold font-mono"
              dir="ltr"
            >
              <DollarSign className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>{(item.bundle_price_cents / 100).toFixed(2)}</span>
            </span>
            {(item.original_bundle_price_cents ?? 0) > item.bundle_price_cents && (
              <span
                className="text-[11px] font-medium text-content-muted line-through whitespace-nowrap font-mono"
                dir="ltr"
                data-testid={`course-original-price-${item.id}`}
              >
                ${((item.original_bundle_price_cents ?? 0) / 100).toFixed(2)}
              </span>
            )}
          </div>
          {/* Tickets pill */}
          <div className="inline-flex items-center gap-1.5 text-amber-500 dark:text-amber-400 text-[11px] font-semibold w-fit whitespace-nowrap">
            <Ticket className="w-3 h-3 shrink-0" />
            <span>
              {item.bundle_promotional_tickets} {isAr ? 'تذكرة سحب' : 'Tickets'}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'parts',
      header: isAr ? 'الأجزاء والدروس' : 'Parts & Lessons',
      className: 'min-w-[105px] whitespace-nowrap',
      render: (item) => {
        const count = item.parts_count ?? item.parts?.length ?? 0;
        const freeCount = item.parts?.filter((p) => p.is_free).length ?? 0;
        return (
          <div className="flex flex-col gap-1.5 whitespace-nowrap py-0.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-content-primary">
              <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>
                {count} {isAr ? 'أجزاء تدريبية' : 'Parts'}
              </span>
            </div>
            {freeCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 dark:text-emerald-400 w-fit">
                <PlayCircle className="w-3 h-3 shrink-0" />
                <span>
                  {freeCount} {isAr ? 'معاينة مجانية' : 'Free Preview'}
                </span>
              </span>
            ) : (
              <span className="text-[10px] text-content-muted font-medium">
                {isAr ? 'مدفوع بالكامل' : 'All Paid'}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: isAr ? 'الحالة' : 'Status',
      className: 'min-w-[105px] whitespace-nowrap',
      render: (item) => (
        <button
          onClick={() => handleToggleStatus(item.id)}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap w-fit cursor-pointer active:scale-95 ${
            item.is_active
              ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
              : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
          }`}
          title={isAr ? 'انقر لتغيير الحالة' : 'Click to toggle status'}
        >
          {item.is_active ? (
            <>
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{isAr ? 'نشط ومتاح' : 'Active'}</span>
            </>
          ) : (
            <>
              <PauseCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{isAr ? 'متوقف مؤقتاً' : 'Paused'}</span>
            </>
          )}
        </button>
      ),
    },
    {
      key: 'actions',
      header: isAr ? 'الإجراءات' : 'Actions',
      className: 'min-w-[125px] whitespace-nowrap text-end sticky end-0 bg-surface-card z-10',
      render: (item) => (
        <div className="flex items-center gap-1.5 whitespace-nowrap justify-end">
          <Link
            href={`/${locale}/admin/courses/${item.id}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-primary hover:text-primary transition-colors shadow-2xs"
            data-testid={`manage-course-${item.id}`}
          >
            <Edit3 className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{isAr ? 'إدارة المنهاج' : 'Manage'}</span>
          </Link>
          <button
            onClick={() => setCourseToDelete(item)}
            className="p-1.5 rounded-xl bg-surface-elevated hover:bg-rose-500/10 border border-border-subtle text-content-muted hover:text-rose-400 transition-colors cursor-pointer shadow-2xs"
            title={isAr ? 'أرشفة / حذف الدورة' : 'Archive / Delete Course'}
            aria-label={isAr ? 'أرشفة / حذف الدورة' : 'Archive / Delete Course'}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const renderCourseMobileCard = (item: AdminCourse) => {
    const partsCount = item.parts_count ?? item.parts?.length ?? 0;
    const freeCount = item.parts?.filter((p) => p.is_free).length ?? 0;

    return (
      <div className="space-y-3.5" data-testid={`course-card-${item.id}`}>
        {/* Top Header: Title, External Link, and Status Toggle */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-content-primary text-base leading-snug">
                {isAr ? item.title_ar : item.title_en}
              </h3>
              <Link
                href={`/${locale}/courses/${item.slug}`}
                target="_blank"
                className="text-content-muted hover:text-primary transition-colors inline-flex shrink-0 p-1"
                title={isAr ? 'عرض في الموقع العام' : 'View in public catalog'}
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              {getCourseFilterLabels(item).map((label) => (
                <span
                  key={`${item.id}-mobile-${label}`}
                  className="text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded inline-block"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* Status Toggle Button */}
          <button
            onClick={() => handleToggleStatus(item.id)}
            className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
              item.is_active
                ? 'bg-emerald-500/10 text-emerald-400 active:scale-95'
                : 'bg-amber-500/10 text-amber-400 active:scale-95'
            }`}
            title={isAr ? 'انقر لتغيير الحالة' : 'Click to toggle status'}
          >
            {item.is_active ? (
              <>
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isAr ? 'نشط' : 'Active'}</span>
              </>
            ) : (
              <>
                <PauseCircle className="w-3.5 h-3.5 text-amber-400" />
                <span>{isAr ? 'متوقف' : 'Paused'}</span>
              </>
            )}
          </button>
        </div>

        {/* Course Stats Grid */}
        <div className="space-y-2 p-3 rounded-xl bg-surface-elevated/60 text-xs">
          <div className="flex items-start justify-between gap-3">
            {/* Pricing */}
            <div className="space-y-1">
              <span className="text-[11px] text-content-muted block">
                {isAr ? 'السعر' : 'Price'}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className="inline-flex items-center gap-0.5 text-emerald-500 dark:text-emerald-400 text-xs font-extrabold font-mono"
                  dir="ltr"
                >
                  <DollarSign className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>{(item.bundle_price_cents / 100).toFixed(2)}</span>
                </span>
                {(item.original_bundle_price_cents ?? 0) > item.bundle_price_cents && (
                  <span
                    className="text-[10px] font-medium text-content-muted line-through whitespace-nowrap font-mono"
                    dir="ltr"
                  >
                    ${((item.original_bundle_price_cents ?? 0) / 100).toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            {/* Tickets */}
            <div className="space-y-1 text-end">
              <span className="text-[11px] text-content-muted block">
                {isAr ? 'تذاكر السحب' : 'Raffle Tickets'}
              </span>
              <div className="inline-flex items-center gap-1.5 text-amber-500 dark:text-amber-400 text-[11px] font-semibold whitespace-nowrap">
                <Ticket className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {item.bundle_promotional_tickets} {isAr ? 'تذكرة' : 'Tickets'}
                </span>
              </div>
            </div>
          </div>

          {/* Modular Parts */}
          <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
            <div className="flex items-center gap-1.5 text-content-secondary font-medium">
              <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>
                {partsCount} {isAr ? 'أجزاء تدريبية' : 'Training Parts'}
              </span>
            </div>
            {freeCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 dark:text-emerald-400">
                <PlayCircle className="w-3 h-3" />
                <span>{isAr ? `${freeCount} معاينة مجانية` : `${freeCount} Free`}</span>
              </span>
            ) : (
              <span className="text-[10px] text-content-muted font-medium">
                {isAr ? 'مدفوع بالكامل' : 'All Paid'}
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons Row */}
        <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
          {item.bundle_price_cents === 0 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[11px] font-extrabold border border-emerald-500/30">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>{isAr ? 'مثبت بالأعلى (مجاني)' : 'Pinned Top (Free)'}</span>
            </span>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isReorderingCourse}
                onClick={() => void handleReorderCourse(item.id, 'top')}
                className="p-1.5 rounded-lg bg-surface-elevated border border-border-subtle text-content-secondary hover:text-primary cursor-pointer"
                title={isAr ? 'نقل للأول' : 'Move First'}
              >
                <ChevronsUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={isReorderingCourse}
                onClick={() => void handleReorderCourse(item.id, 'up')}
                className="p-1.5 rounded-lg bg-surface-elevated border border-border-subtle text-content-secondary hover:text-primary cursor-pointer"
                title={isAr ? 'للأعلى' : 'Move Up'}
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={isReorderingCourse}
                onClick={() => void handleReorderCourse(item.id, 'down')}
                className="p-1.5 rounded-lg bg-surface-elevated border border-border-subtle text-content-secondary hover:text-primary cursor-pointer"
                title={isAr ? 'للأسفل' : 'Move Down'}
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={isReorderingCourse}
                onClick={() => void handleReorderCourse(item.id, 'bottom')}
                className="p-1.5 rounded-lg bg-surface-elevated border border-border-subtle text-content-secondary hover:text-primary cursor-pointer"
                title={isAr ? 'نقل للأخير' : 'Move Last'}
              >
                <ChevronsDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 flex-1 justify-end">
            <Link
              href={`/${locale}/admin/courses/${item.id}`}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-primary hover:text-primary transition-colors"
              data-testid={`manage-course-${item.id}`}
            >
              <Edit3 className="w-3.5 h-3.5 text-primary" />
              <span>{isAr ? 'إدارة المنهاج والمحتوى' : 'Manage Curriculum'}</span>
            </Link>
            <button
              onClick={() => setCourseToDelete(item)}
              className="p-2 rounded-xl bg-surface-elevated hover:bg-rose-500/10 border border-border-subtle text-content-muted hover:text-rose-400 transition-colors shrink-0 cursor-pointer"
              title={isAr ? 'أرشفة / حذف الدورة' : 'Archive / Delete Course'}
              aria-label={isAr ? 'أرشفة / حذف الدورة' : 'Archive / Delete Course'}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <div className="space-y-6" data-testid="admin-courses-page">
        {/* Page Title & Add Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
              <BookOpen className="w-7 h-7 text-primary" />
              <span>{isAr ? 'إدارة الدورات والمناهج التدريبية' : 'Courses & Vocational Curricula'}</span>
            </h1>
            <p className="text-sm text-content-secondary mt-1">
              {isAr
                ? 'إدارة محتوى الدورات، مخرجات التدريب، الدروس والأجزاء، أسعار الاشتراكات والوسائط التعليمية (فيديو و PDF).'
                : 'Manage course catalogs, learning outcomes, modular parts, subscription pricing, and media resources (Video & PDF).'}
            </p>
          </div>

          <div
            className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center sm:gap-3 sm:flex-wrap"
            data-testid="admin-courses-header-actions"
          >
            <button
              type="button"
              onClick={() => setIsManageFiltersOpen(true)}
              data-testid="manage-course-filters-btn"
              className="min-w-0 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl bg-surface-card hover:bg-surface-elevated border border-border-subtle text-content-primary font-bold text-xs sm:text-sm transition-colors shadow-xs cursor-pointer"
            >
              <Filter className="w-4 h-4 text-primary shrink-0" />
              <span className="truncate">{isAr ? 'إدارة تبويبات الفلترة' : 'Manage Filter Tabs'}</span>
            </button>

            <Link
              href={`/${locale}/admin/courses/guide`}
              className="min-w-0 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl bg-surface-card hover:bg-surface-elevated border border-border-subtle text-content-primary font-bold text-xs sm:text-sm transition-colors shadow-xs"
              data-testid="course-guide-button"
            >
              <BookMarked className="w-4 h-4 text-primary shrink-0" />
              <span className="truncate">{isAr ? 'دليل إعداد المناهج' : 'Authoring Guide'}</span>
            </Link>

            <Link
              href={`/${locale}/admin/courses/new`}
              className="col-span-2 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary-hover transition-colors shadow-xs"
              data-testid="create-course-button"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة دورة جديدة' : 'Add New Course'}</span>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        {kpis && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-surface-card border border-border-subtle rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-content-muted">
                  {isAr ? 'إجمالي الدورات' : 'Total Courses'}
                </span>
                <BookOpen className="w-4 h-4 text-primary" />
              </div>
              <p className="text-2xl font-bold text-content-primary mt-2">{kpis.total_courses}</p>
            </div>

            <div className="bg-surface-card border border-border-subtle rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-content-muted">
                  {isAr ? 'الدورات النشطة' : 'Active Courses'}
                </span>
                <CheckCircle className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-bold text-content-primary mt-2">{kpis.active_courses}</p>
            </div>

            <div className="bg-surface-card border border-border-subtle rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-content-muted">
                  {isAr ? 'إجمالي الأجزاء والدروس' : 'Total Training Parts'}
                </span>
                <Layers className="w-4 h-4 text-primary" />
              </div>
              <p className="text-2xl font-bold text-content-primary mt-2">{kpis.total_parts}</p>
            </div>
          </div>
        )}

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <form onSubmit={handleSearchSubmit} className="relative max-w-sm w-full">
              <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-content-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAr ? 'ابحث عن دورة أو مسار...' : 'Search courses...'}
                className="w-full ps-10 pe-4 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary placeholder:text-content-muted focus:outline-hidden focus:border-primary transition-colors"
              />
            </form>

            <input
              type="text"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              data-testid="admin-courses-category-filter"
              placeholder={isAr ? 'تصفية حسب اسم التصنيف...' : 'Filter by category name...'}
              className="w-full sm:w-56 px-3.5 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-sm text-content-primary placeholder:text-content-muted focus:outline-hidden focus:border-primary transition-colors"
            />
          </div>

          <div
            ref={statusTrackRef}
            role="tablist"
            className="relative flex items-center gap-1 bg-surface-elevated p-1 rounded-xl text-xs w-fit"
            data-testid="admin-courses-status-tabs"
          >
            <AdminSlidingPill
              sliderMetrics={statusSlider}
              variant="primary"
              roundedClassName="rounded-lg"
              data-testid="admin-courses-status-sliding-pill"
            />
            {[
              { id: 'all', labelAr: 'الكل', labelEn: 'All' },
              { id: 'active', labelAr: 'نشط', labelEn: 'Active' },
              { id: 'paused', labelAr: 'الأرشيف والمتوقفة', labelEn: 'Archived & Paused' },
            ].map((f) => {
              const isActive = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-active-tab={isActive ? 'true' : 'false'}
                  onClick={() => {
                    setStatusFilter(f.id);
                    setPage(1);
                  }}
                  className={`relative z-20 px-3 py-1.5 rounded-lg font-semibold transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? statusSlider.ready
                        ? 'bg-transparent text-white'
                        : 'bg-primary text-white shadow-xs'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  {isAr ? f.labelAr : f.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Tabs Quick Bar on Admin Courses Page */}
        {filterTabs.length > 0 && (
          <div
            ref={categoryTrackRef}
            role="tablist"
            className="relative flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
            data-testid="admin-courses-filter-tabs-bar"
          >
            <AdminSlidingPill
              sliderMetrics={categorySlider}
              variant="primary"
              roundedClassName="rounded-xl"
              data-testid="admin-courses-category-sliding-pill"
            />
            <button
              type="button"
              role="tab"
              aria-selected={!categoryFilter}
              data-active-tab={!categoryFilter ? 'true' : 'false'}
              onClick={() => {
                setCategoryFilter('');
                setPage(1);
              }}
              className={`relative z-20 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                !categoryFilter
                  ? categorySlider.ready
                    ? 'bg-transparent text-white'
                    : 'bg-primary text-white'
                  : 'bg-surface-elevated text-content-secondary hover:text-content-primary border border-border-subtle'
              }`}
            >
              {isAr ? 'جميع التبويبات' : 'All Filter Tabs'}
            </button>
            {filterTabs.map((tab) => {
              const activeVal = isAr ? tab.name_ar : tab.name_en;
              const isSelected =
                categoryFilter === tab.name_ar || categoryFilter === tab.name_en;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-active-tab={isSelected ? 'true' : 'false'}
                  onClick={() => {
                    setCategoryFilter(isSelected ? '' : activeVal);
                    setPage(1);
                  }}
                  className={`relative z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    isSelected
                      ? categorySlider.ready
                        ? 'bg-transparent text-white'
                        : 'bg-primary text-white'
                      : 'bg-surface-elevated text-content-secondary hover:text-content-primary border border-border-subtle'
                  }`}
                >
                  <span>{activeVal}</span>
                  <span className="px-1.5 py-0.2 rounded bg-black/15 text-[10px]">
                    {tab.courses_count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Courses Table */}
        <DataTable
          columns={columns}
          data={courses}
          keyExtractor={(item) => item.id}
          isLoading={isLoading}
          emptyMessage={isAr ? 'لا توجد دورات تدريبية مطابقة.' : 'No courses found.'}
          mobileRenderer={renderCourseMobileCard}
          breakpoint="lg"
          minWidth="min-w-[740px]"
          transitionKey={`${statusFilter}::${categoryFilter}::${search}::${page}`}
        />

        {/* Pagination if applicable */}
        {pagination && pagination.last_page > 1 && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-content-muted">
              {isAr
                ? `عرض صفحة ${pagination.current_page} من ${pagination.last_page}`
                : `Page ${pagination.current_page} of ${pagination.last_page}`}
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={pagination.current_page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-surface-elevated border border-border-subtle disabled:opacity-50"
              >
                {isAr ? 'السابق' : 'Previous'}
              </button>
              <button
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-surface-elevated border border-border-subtle disabled:opacity-50"
              >
                {isAr ? 'التالي' : 'Next'}
              </button>
            </div>
          </div>
        )}

        {/* Archive/Delete Confirm Dialog */}
        <ConfirmDialog
          isOpen={!!courseToDelete}
          title={isAr ? 'حذف أو أرشفة الدورة التدريبية بالكامل' : 'Delete or Archive Entire Course'}
          description={
            isAr
              ? `هل أنت متأكد من رغبتك في حذف الدورة بالكامل "${courseToDelete?.title_ar}"؟ إذا لم يكن هناك طلاب مشتركون أو طلبات سابقة، فسيتم حذف الدورة وجميع دروسها نهائياً من قاعدة البيانات. أما إذا كان هناك طلاب مشتركون، فسيتم إلغاء تفعيلها وأرشفتها بأمان لحماية بيانات الطلاب.`
              : `Are you sure you want to delete the entire course "${courseToDelete?.title_en}"? If no active student enrollments exist, the course and all its lessons will be permanently deleted. If active students exist, it will be safely deactivated and archived.`
          }
          confirmText={isAr ? 'تأكيد حذف الدورة بالكامل' : 'Confirm Delete Course'}
          cancelText={isAr ? 'إلغاء' : 'Cancel'}
          isDestructive={true}
          isLoading={isDeleting}
          onConfirm={handleDeleteCourse}
          onClose={() => setCourseToDelete(null)}
        />
        {/* Manage Filter Tabs & Bulk Course Linking Modal */}
        <ManageCourseFiltersModal
          isOpen={isManageFiltersOpen}
          onClose={() => setIsManageFiltersOpen(false)}
          isAr={isAr}
          courses={allCoursesForModal.length > 0 ? allCoursesForModal : courses}
          onUpdated={() => {
            refetch();
            refetchFilters();
          }}
        />
      </div>
    </AdminGuard>
  );
}

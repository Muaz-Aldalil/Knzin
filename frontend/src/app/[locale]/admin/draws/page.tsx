'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useAdminDraws } from '@/hooks/admin/useAdminDraws';
import { DrawRecord } from '@/types/admin';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { DataTable, Column } from '@/components/admin/DataTable';
import {
  useSlidingTabIndicator,
  AdminSlidingPill,
} from '@/components/admin/AdminAnimatedTabs';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { formatDate } from '@/lib/admin/format';
import { toKsaDateTimeInputValue, ksaDateTimeInputToIso } from '@/lib/timezone';
import { uploadAdminImage, validateLocalImageFile } from '@/lib/api/media';
import { AppImage } from '@/components/ui/AppImage';
import {
  Sparkles,
  Plus,
  Edit3,
  Power,
  Trophy,
  Loader2,
  X,
  Trash2,
  Upload,
  Ticket,
  Gift,
  Eye,
  EyeOff,
  AlertTriangle,
} from 'lucide-react';
import { DrawCard } from '@/components/draws/DrawCard';

function isDrawExpiredUnclosed(item: DrawRecord): boolean {
  if (item.status === 'completed' || item.status === 'cancelled' || !item.is_published) {
    return false;
  }
  if (item.effective_status === 'locked' || item.status === 'locked') {
    return true;
  }
  const endsAtMs = item.ends_at ? Date.parse(item.ends_at) : Number.NaN;
  return Number.isFinite(endsAtMs) && endsAtMs <= Date.now();
}

function defaultUsdForTier(tier?: string): number {
  switch (tier) {
    case 'monthly':
      return 100000;
    case 'weekly':
      return 30000;
    case 'hourly':
      return 100;
    case 'daily':
    default:
      return 6000;
  }
}

export default function AdminDrawsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();

  const [statusFilter, setStatusFilter] = useState('all');
  const { trackRef: statusTrackRef, sliderMetrics: statusSlider } =
    useSlidingTabIndicator<HTMLDivElement>(statusFilter, isAr);
  const {
    draws,
    isLoading,
    createDraw,
    isCreating,
    toggleActiveDraw,
    isTogglingActive,
    deleteDraw,
    isDeleting,
  } = useAdminDraws(statusFilter);

  const [busyDrawId, setBusyDrawId] = useState<string | number | null>(null);
  const [isDisablingExpired, setIsDisablingExpired] = useState(false);
  const [drawToDelete, setDrawToDelete] = useState<DrawRecord | null>(null);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isQuickCardPreviewOpen, setIsQuickCardPreviewOpen] = useState(false);

  const expiredPublishedDraws = draws.filter(isDrawExpiredUnclosed);

  // Quick-Add Active Draw form state
  const [quickTitleAr, setQuickTitleAr] = useState('');
  const [quickTitleEn, setQuickTitleEn] = useState('');
  const [quickTier, setQuickTier] = useState<'monthly' | 'weekly' | 'daily' | 'hourly'>('monthly');
  const [quickExecution, setQuickExecution] = useState<'live_broadcast' | 'automated_electronic'>('live_broadcast');
  const [quickPrizeUsd, setQuickPrizeUsd] = useState('100000');
  const [quickPrizeImageUrl, setQuickPrizeImageUrl] = useState('');
  const [isUploadingQuickImage, setIsUploadingQuickImage] = useState(false);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);
  const [quickEndsAt, setQuickEndsAt] = useState(() =>
    toKsaDateTimeInputValue(Date.now() + 7 * 86400000)
  );

  const handleQuickImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateLocalImageFile(file, isAr);
    if (validationError) {
      showError(validationError);
      if (quickFileInputRef.current) quickFileInputRef.current.value = '';
      return;
    }

    setIsUploadingQuickImage(true);
    try {
      const uploaded = await uploadAdminImage(file, 'prizes');
      setQuickPrizeImageUrl(uploaded.url);
      showSuccess(
        isAr
          ? 'تم رفع صورة السحب من جهازك وفحص أمانها بنجاح.'
          : 'Draw prize image uploaded and verified from your device.'
      );
    } catch (err: any) {
      showError(
        err,
        undefined,
        isAr
          ? 'تعذر رفع الصورة. تأكد من أن الملف صورة حقيقية.'
          : 'Failed to upload image. Ensure the file is a valid image.'
      );
    } finally {
      setIsUploadingQuickImage(false);
      if (quickFileInputRef.current) quickFileInputRef.current.value = '';
    }
  };

  const handleToggleActive = async (item: DrawRecord) => {
    setBusyDrawId(item.id);
    try {
      const updated = await toggleActiveDraw({ id: String(item.id) });
      const title = isAr ? item.title_ar : item.title_en;
      showSuccess(
        updated.is_published
          ? isAr
            ? `تم تفعيل السحب "${title}" على العداد التنازلي المباشر.`
            : `"${title}" is now active on the live countdown.`
          : isAr
            ? `تم تعطيل وإخفاء السحب "${title}" من العداد التنازلي.`
            : `"${title}" was disabled and hidden from the live countdown.`
      );
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذر تغيير حالة تفعيل السحب.' : 'Failed to toggle draw state.');
    } finally {
      setBusyDrawId(null);
    }
  };

  const handleDisableExpiredDraws = async () => {
    if (expiredPublishedDraws.length === 0 || isDisablingExpired) return;
    setIsDisablingExpired(true);
    let disabledCount = 0;
    let firstError: unknown = null;
    try {
      for (const draw of expiredPublishedDraws) {
        try {
          await toggleActiveDraw({ id: String(draw.id), active: false });
          disabledCount += 1;
        } catch (err) {
          if (!firstError) firstError = err;
        }
      }
      if (disabledCount > 0) {
        showSuccess(
          isAr
            ? `تم تعطيل وإغلاق ${disabledCount} سحوبات منتهية الموعد من العداد التنازلي بنجاح.`
            : `Disabled and cleared ${disabledCount} expired draw(s) from the live countdown.`
        );
      }
      if (firstError) {
        showError(
          firstError,
          undefined,
          isAr
            ? 'تعذّر تعطيل بعض السحوبات المنتهية. يرجى المحاولة مرة أخرى.'
            : 'Some expired draws could not be disabled. Please try again.'
        );
      }
    } finally {
      setIsDisablingExpired(false);
    }
  };

  const handleConfirmDeleteDraw = async () => {
    if (!drawToDelete) return;
    const target = drawToDelete;
    try {
      await deleteDraw(String(target.id));
      setDrawToDelete(null);
      showSuccess(
        isAr
          ? `تم حذف السحب "${target.title_ar}" نهائياً بنجاح.`
          : `Draw "${target.title_en}" was permanently deleted.`
      );
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذر حذف السحب.' : 'Failed to delete draw.');
    }
  };

  const handleQuickCreateAndActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitleAr.trim() || !quickTitleEn.trim()) return;
    try {
      await createDraw({
        title_ar: quickTitleAr.trim(),
        title_en: quickTitleEn.trim(),
        tier: quickTier,
        execution_type: quickExecution,
        starts_at: new Date().toISOString(),
        ends_at: ksaDateTimeInputToIso(quickEndsAt, Date.now() + 86400000),
        activate_immediately: true,
        prize_valuation_usd: Math.max(1, Number(quickPrizeUsd) || defaultUsdForTier(quickTier)),
        prize_image_url: quickPrizeImageUrl.trim() || undefined,
      });
      setIsQuickAddOpen(false);
      setQuickTitleAr('');
      setQuickTitleEn('');
      setQuickPrizeImageUrl('');
      if (statusFilter !== 'all' && statusFilter !== 'active') {
        setStatusFilter('all');
      }
      showSuccess(
        isAr
          ? 'تم إنشاء وتفعيل السحب الجديد بنجاح! يظهر الآن في أعلى الجدول وفي صفحة السحوبات.'
          : 'New draw created and activated! It now appears at the top of the table and on the Raffle page.'
      );
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّرت إضافة السحب.' : 'Failed to add draw.');
    }
  };

  const renderTierBadge = (tier: string) => {
    const labelMap: Record<string, { ar: string; en: string; cls: string }> = {
      monthly: {
        ar: 'شهري (Monthly)',
        en: 'Monthly',
        cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      },
      weekly: {
        ar: 'أسبوعي (Weekly)',
        en: 'Weekly',
        cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      },
      daily: {
        ar: 'يومي (Daily)',
        en: 'Daily',
        cls: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
      },
      hourly: {
        ar: 'ساعي (Hourly)',
        en: 'Hourly',
        cls: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
      },
    };
    const info = labelMap[tier] || {
      ar: tier,
      en: tier,
      cls: 'bg-primary/10 text-primary border-primary/20',
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold ${info.cls}`}>
        {isAr ? info.ar : info.en}
      </span>
    );
  };

  const renderUnifiedStatusBadge = (item: DrawRecord) => {
    if (item.status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-500/15 text-slate-300">
          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
          {isAr ? 'مكتمل (Completed)' : 'Completed'}
        </span>
      );
    }
    if (isDrawExpiredUnclosed(item)) {
      return (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400"
          data-testid={`draw-status-expired-${item.id}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
          {isAr ? 'منتهي الموعد — بانتظار الإغلاق' : 'Expired — Action Needed'}
        </span>
      );
    }
    if (item.is_published) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
          {isAr ? 'نشط في العد التنازلي' : 'Active on Countdown'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400">
        <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
        {isAr ? 'مسودة / معطّل' : 'Draft / Disabled'}
      </span>
    );
  };

  const columns: Column<DrawRecord>[] = [
    {
      key: 'title',
      header: isAr ? 'عنوان السحب والفئة' : 'Draw Title & Tier',
      render: (item) => (
        <div className="space-y-1">
          <span className="font-bold text-content-primary block text-sm">
            {isAr ? item.title_ar : item.title_en}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {renderTierBadge(item.tier)}
            <span className="text-[11px] text-content-muted">
              {item.execution_type === 'live_broadcast'
                ? isAr
                  ? 'بث مباشر'
                  : 'Live Broadcast'
                : isAr
                  ? 'سحب إلكتروني مؤتمت'
                  : 'Automated Draw'}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'prize',
      header: isAr ? 'الجائزة والقيمة' : 'Prize & Value',
      render: (item) => {
        const firstPrize = item.prizes?.[0];
        const rawUsd = firstPrize ? Math.round((firstPrize.valuation_usd_cents || 0) / 100) : 0;
        const usd = rawUsd > 0 ? rawUsd : defaultUsdForTier(item.tier);
        return (
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-lg overflow-hidden border border-border-subtle bg-surface shrink-0">
              <AppImage
                src={firstPrize?.image_url}
                alt={firstPrize ? (isAr ? firstPrize.title_ar : firstPrize.title_en) : (isAr ? item.title_ar : item.title_en)}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <span className="font-mono font-extrabold text-brand-gold text-sm block tabular-nums">
                <bdi dir="ltr">${usd.toLocaleString()} USD</bdi>
              </span>
              {firstPrize && (
                <span className="text-[11px] text-content-secondary truncate block max-w-[180px]">
                  {isAr ? firstPrize.title_ar : firstPrize.title_en}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'dates',
      header: isAr ? 'موعد السحب (بتوقيت السعودية)' : 'Draw Schedule (KSA UTC+3)',
      render: (item) => (
        <div className="text-xs text-content-secondary">
          <span className="font-semibold text-content-primary block">
            {formatDate(item.ends_at, locale)}
          </span>
          <span className="text-[11px] text-content-muted block">
            {isAr ? 'يبدأ: ' : 'Starts: '}
            {formatDate(item.starts_at, locale)}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: isAr ? 'حالة الظهور' : 'Status',
      render: (item) => renderUnifiedStatusBadge(item),
    },
    {
      key: 'winner',
      header: isAr ? 'تذكرة الفائز' : 'Winner Ticket',
      render: (item) => {
        if (item.winner?.winning_ticket_serial) {
          return (
            <div className="space-y-0.5">
              <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-brand-gold">
                <Ticket className="w-3.5 h-3.5 shrink-0" />
                <bdi dir="ltr">{item.winner.winning_ticket_serial}</bdi>
              </span>
              {item.winner.winner_masked_name && (
                <span className="block text-[11px] text-content-secondary">
                  {item.winner.winner_masked_name}
                </span>
              )}
            </div>
          );
        }
        return (
          <span className="text-xs text-content-muted">
            {isAr ? 'لم يُحدّد بعد' : 'Not set yet'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: isAr ? 'الإجراءات' : 'Actions',
      render: (item) => {
        const isCompleted = item.status === 'completed';
        const isRowBusy = busyDrawId === item.id && isTogglingActive;
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {!isCompleted && (
              <button
                type="button"
                disabled={isRowBusy}
                onClick={() => void handleToggleActive(item)}
                data-testid={`toggle-active-draw-${item.id}`}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                  item.is_published
                    ? 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 text-amber-400'
                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                }`}
                title={
                  item.is_published
                    ? isAr
                      ? 'تعطيل السحب وإخفاؤه من العداد التنازلي'
                      : 'Disable draw from live countdown'
                    : isAr
                      ? 'تفعيل السحب وإظهاره على العداد التنازلي'
                      : 'Activate draw on live countdown'
                }
              >
                <Power className="w-3.5 h-3.5" />
                <span>
                  {item.is_published
                    ? isAr
                      ? 'تعطيل'
                      : 'Disable'
                    : isAr
                      ? 'تفعيل بالعداد'
                      : 'Activate'}
                </span>
              </button>
            )}

            <Link
              href={`/${locale}/admin/draws/${item.id}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-primary transition-colors"
              data-testid={`manage-draw-${item.id}`}
            >
              <Edit3 className="w-3.5 h-3.5 text-primary" />
              <span>{isAr ? 'إدارة / اختيار الفائز' : 'Manage / Winner'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setDrawToDelete(item)}
              data-testid={`delete-draw-${item.id}`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold transition-colors cursor-pointer"
              title={isAr ? 'حذف السحب نهائياً' : 'Delete Draw'}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'حذف' : 'Delete'}</span>
            </button>
          </div>
        );
      },
    },
  ];

  const renderDrawMobileCard = (item: DrawRecord) => {
    const isCompleted = item.status === 'completed';
    const isRowBusy = busyDrawId === item.id && isTogglingActive;
    const firstPrize = item.prizes?.[0];
    const rawUsd = firstPrize ? Math.round((firstPrize.valuation_usd_cents || 0) / 100) : 0;
    const usd = rawUsd > 0 ? rawUsd : defaultUsdForTier(item.tier);

    return (
      <div className="space-y-3" data-testid={`draw-card-${item.id}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="font-bold text-content-primary text-sm">
              {isAr ? item.title_ar : item.title_en}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {renderTierBadge(item.tier)}
              <span className="text-[11px] text-content-muted">
                {item.execution_type === 'live_broadcast'
                  ? isAr
                    ? 'بث مباشر'
                    : 'Live Broadcast'
                  : isAr
                    ? 'سحب إلكتروني مؤتمت'
                    : 'Automated Draw'}
              </span>
              <span className="font-mono font-extrabold text-brand-gold text-xs">
                <bdi dir="ltr">${usd.toLocaleString()} USD</bdi>
              </span>
            </div>
          </div>
          {renderUnifiedStatusBadge(item)}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-xl bg-surface-elevated/60 text-xs">
          <div>
            <span className="text-[11px] text-content-muted block">
              {isAr ? (
                <>
                  موعد السحب (بتوقيت السعودية <bdi dir="ltr">UTC+3</bdi>)
                </>
              ) : (
                'Draw End Time (KSA UTC+3)'
              )}
            </span>
            <span className="text-[11px] font-semibold text-content-primary block mt-0.5">
              {formatDate(item.ends_at, locale)}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-content-muted block">
              {isAr ? 'تذكرة الفائز' : 'Winner Ticket'}
            </span>
            {item.winner?.winning_ticket_serial ? (
              <span className="font-mono font-bold text-brand-gold text-[11px] block mt-0.5">
                <bdi dir="ltr">{item.winner.winning_ticket_serial}</bdi>
              </span>
            ) : (
              <span className="text-[11px] text-content-muted block mt-0.5">
                {isAr ? 'لم يُحدّد بعد' : 'Not set yet'}
              </span>
            )}
          </div>
        </div>

        <div className="pt-1 flex flex-wrap gap-2">
          {!isCompleted && (
            <button
              type="button"
              disabled={isRowBusy}
              onClick={() => void handleToggleActive(item)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                item.is_published
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>
                {item.is_published
                  ? isAr
                    ? 'تعطيل السحب'
                    : 'Disable'
                  : isAr
                    ? 'تفعيل بالعداد'
                    : 'Activate'}
              </span>
            </button>
          )}

          <Link
            href={`/${locale}/admin/draws/${item.id}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-primary transition-colors"
            data-testid={`manage-draw-${item.id}`}
          >
            <Edit3 className="w-3.5 h-3.5 text-primary" />
            <span>{isAr ? 'إدارة السحب' : 'Manage'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawToDelete(item)}
            data-testid={`delete-mobile-draw-${item.id}`}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'حذف' : 'Delete'}</span>
          </button>
        </div>
      </div>
    );
  };

  const statusTabs = [
    { key: 'all', ar: 'كل السحوبات', en: 'All Draws' },
    { key: 'active', ar: 'نشط في العد التنازلي', en: 'Active on Countdown' },
    { key: 'upcoming', ar: 'مسودة / قادم', en: 'Draft / Upcoming' },
    { key: 'completed', ar: 'مكتمل', en: 'Completed' },
  ];

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <div className="space-y-6" data-testid="admin-draws-page">
        {/* Header & Primary Action Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
              <Sparkles className="w-7 h-7 text-primary" />
              <span>
                {isAr
                  ? 'إدارة السحوبات والجوائز والفائزين'
                  : 'Draws, Prizes & Winners Management'}
              </span>
            </h1>
            <p className="text-sm text-content-secondary mt-1">
              {isAr
                ? 'إدارة جميع السحوبات بسهولة: إنشاء سحب جديد مع رفع صورته، تفعيله في العد التنازلي بنقرة واحدة، اختيار الفائز، أو حذف أي سحب.'
                : 'Manage all draws effortlessly: create a draw with a local image, activate it on the live countdown with 1 click, pick a winner, or delete any draw.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/${locale}/admin/draws/new`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-bold text-xs sm:text-sm hover:bg-primary-hover transition-colors shadow-xs"
              data-testid="create-draw-button"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إنشاء سحب جديد (مع صورة)' : 'Create New Draw'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsQuickAddOpen((prev) => !prev)}
              data-testid="quick-add-active-draw-btn"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة سحب سريع للعداد' : 'Quick-Add Active Draw'}</span>
            </button>

            <Link
              href={`/${locale}/admin/draws/hall-of-fame`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-border-subtle hover:border-brand-gold/50 text-content-primary font-bold text-xs sm:text-sm transition-colors shadow-xs"
            >
              <Trophy className="w-4 h-4 text-brand-gold" />
              <span>{isAr ? 'إدارة آخر 10 فائزين' : 'Last 10 Winners'}</span>
            </Link>

            <Link
              href={`/${locale}/admin/winner-claims`}
              data-testid="open-winner-claims-center-btn"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 text-amber-400 font-bold text-xs sm:text-sm transition-colors shadow-xs"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>
                {isAr
                  ? 'طلبات الفائزين والردود'
                  : 'Winner Claims & Responses'}
              </span>
            </Link>
          </div>
        </div>

        {/* Collapsible 1-Step Quick-Add Active Draw Panel (with Local Image Upload) */}
        {isQuickAddOpen && (
          <form
            onSubmit={handleQuickCreateAndActivate}
            data-testid="quick-add-draw-panel"
            className="p-5 rounded-2xl bg-surface border-2 border-emerald-500/30 space-y-4 shadow-md"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-bold text-content-primary">
                  {isAr
                    ? 'إضافة وتفعيل سحب جديد مباشرة في العداد التنازلي'
                    : 'Add & Activate New Draw Immediately on Live Countdown'}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsQuickCardPreviewOpen((prev) => !prev)}
                  data-testid="toggle-draw-card-preview-btn"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    isQuickCardPreviewOpen
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-elevated border-border-subtle text-content-primary hover:border-primary/40'
                  }`}
                >
                  {isQuickCardPreviewOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-primary" />}
                  <span>{isAr ? 'معاينة البطاقة' : 'Card Preview'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="p-1.5 rounded-lg text-content-muted hover:text-content-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {isQuickCardPreviewOpen && (
              <div
                data-testid="draw-single-card-preview"
                className="rounded-2xl bg-surface-elevated border border-primary/30 p-4 space-y-2"
              >
                <div className="max-w-md mx-auto">
                  <DrawCard
                    draw={{
                      id: 'preview-quick-draw',
                      tier: quickTier,
                      title:
                        (isAr ? quickTitleAr.trim() || quickTitleEn.trim() : quickTitleEn.trim() || quickTitleAr.trim()) ||
                        (isAr ? 'سحب مباشر جديد' : 'New Live Draw'),
                      status: 'active',
                      execution_type: quickExecution,
                      starts_at: new Date().toISOString(),
                      ends_at: ksaDateTimeInputToIso(quickEndsAt, Date.now() + 86400000),
                      badge_label: quickTier,
                      prize: {
                        title:
                          (isAr ? quickTitleAr.trim() : quickTitleEn.trim()) ||
                          (isAr ? 'جائزة السحب' : 'Draw Prize'),
                        description: '',
                        category: 'cash',
                        image_url: quickPrizeImageUrl.trim(),
                        valuation_usd: Math.max(1, Number(quickPrizeUsd) || defaultUsdForTier(quickTier)),
                      },
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-content-secondary block mb-1">
                  {isAr ? 'عنوان السحب (عربي)' : 'Draw Title (AR)'}
                </label>
                <input
                  type="text"
                  required
                  value={quickTitleAr}
                  onChange={(e) => setQuickTitleAr(e.target.value)}
                  placeholder="مثال: السحب الشهري الاستثنائي — $100,000 كاش"
                  dir="rtl"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-content-secondary block mb-1">
                  {isAr ? 'عنوان السحب (إنجليزي)' : 'Draw Title (EN)'}
                </label>
                <input
                  type="text"
                  required
                  value={quickTitleEn}
                  onChange={(e) => setQuickTitleEn(e.target.value)}
                  placeholder="e.g. Special Monthly Draw — $100,000 Cash"
                  dir="ltr"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-content-secondary block mb-1">
                  {isAr ? 'قيمة الجائزة بالدولار ($ USD)' : 'Prize Value ($ USD)'}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={quickPrizeUsd}
                  onChange={(e) => setQuickPrizeUsd(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm font-mono text-content-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-content-secondary block mb-1">
                  {isAr ? 'فئة السحب (Tier)' : 'Draw Tier'}
                </label>
                <select
                  value={quickTier}
                  onChange={(e) => {
                    const nextTier = e.target.value as 'monthly' | 'weekly' | 'daily' | 'hourly';
                    setQuickTier(nextTier);
                    setQuickPrizeUsd(String(defaultUsdForTier(nextTier)));
                  }}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
                >
                  <option value="monthly">{isAr ? 'شهري (Monthly - $100,000)' : 'Monthly ($100,000)'}</option>
                  <option value="weekly">{isAr ? 'أسبوعي (Weekly - $30,000)' : 'Weekly ($30,000)'}</option>
                  <option value="daily">{isAr ? 'يومي (Daily - $6,000)' : 'Daily ($6,000)'}</option>
                  <option value="hourly">{isAr ? 'ساعي (Hourly - $100)' : 'Hourly ($100)'}</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-content-secondary block mb-1">
                  {isAr ? 'طريقة السحب' : 'Execution Mode'}
                </label>
                <select
                  value={quickExecution}
                  onChange={(e) => setQuickExecution(e.target.value as any)}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
                >
                  <option value="live_broadcast">
                    {isAr ? 'بث مباشر (Live Broadcast)' : 'Live Broadcast'}
                  </option>
                  <option value="automated_electronic">
                    {isAr ? 'إلكتروني مؤتمت (Automated)' : 'Automated Electronic'}
                  </option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-content-secondary block mb-1">
                  {isAr ? (
                    <>
                      موعد انتهاء العداد التنازلي (بتوقيت السعودية <bdi dir="ltr">UTC+3</bdi>)
                    </>
                  ) : (
                    'Countdown End Time (KSA Time UTC+3)'
                  )}
                </label>
                <input
                  type="datetime-local"
                  required
                  value={quickEndsAt}
                  onChange={(e) => setQuickEndsAt(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm font-mono text-content-primary"
                />
              </div>
            </div>

            {/* Quick Local Image Upload */}
            <div className="p-3.5 rounded-xl bg-surface-elevated border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {quickPrizeImageUrl && (
                  <div className="w-12 h-12 rounded-lg overflow-hidden border border-border-subtle bg-surface shrink-0">
                    <AppImage
                      src={quickPrizeImageUrl}
                      alt="Prize Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div>
                  <span className="text-xs font-bold text-content-primary block">
                    {isAr ? 'صورة بطاقة السحب والجائزة (اختياري)' : 'Draw Card & Prize Image (Optional)'}
                  </span>
                  <span className="text-[11px] text-content-muted">
                    {isAr
                      ? 'ارفع صورة من جهازك مباشرة (يتم فحصها أمنياً لمنع الملفات غير الصورية).'
                      : 'Upload an image directly from your device (security-checked against non-image files).'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={quickFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleQuickImageFileSelect}
                  className="hidden"
                  data-testid="quick-draw-image-file-input"
                />
                <button
                  type="button"
                  disabled={isUploadingQuickImage}
                  onClick={() => quickFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-border-subtle hover:border-primary/40 text-xs font-bold text-content-primary cursor-pointer"
                >
                  {isUploadingQuickImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  ) : (
                    <Upload className="w-3.5 h-3.5 text-primary" />
                  )}
                  <span>{isAr ? 'اختر صورة من جهازك' : 'Upload from Device'}</span>
                </button>
                {quickPrizeImageUrl && (
                  <button
                    type="button"
                    onClick={() => setQuickPrizeImageUrl('')}
                    className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsQuickAddOpen(false)}
                className="px-4 py-2 rounded-xl border border-border-subtle text-xs font-bold text-content-secondary hover:text-content-primary cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isCreating || isUploadingQuickImage}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isCreating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isAr ? 'إضافة وتفعيل بالعداد الآن' : 'Add & Activate on Countdown'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Past-due Published Draws Cleanup Alert */}
        {expiredPublishedDraws.length > 0 && (
          <div
            data-testid="expired-draws-warning-banner"
            className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-bold text-content-primary">
                  {isAr
                    ? `توجد ${expiredPublishedDraws.length} سحوبات انتهى موعدها وما زالت مفعّلة بدون فائز`
                    : `${expiredPublishedDraws.length} past-due draw(s) are still published without a winner`}
                </p>
                <p className="text-xs text-content-secondary">
                  {isAr
                    ? 'قم بتعطيلها وإخفائها من العداد التنازلي قبل الإطلاق، أو افتح كل سحب لتحديد الفائز وإغلاقه رسمياً.'
                    : 'Disable them from the live countdown before launch, or open each draw to assign a winner and conclude it.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={isDisablingExpired || isTogglingActive}
              onClick={() => void handleDisableExpiredDraws()}
              data-testid="disable-expired-draws-btn"
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {isDisablingExpired ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Power className="w-3.5 h-3.5" />
              )}
              <span>
                {isAr
                  ? `تعطيل السحوبات المنتهية (${expiredPublishedDraws.length})`
                  : `Disable Expired Draws (${expiredPublishedDraws.length})`}
              </span>
            </button>
          </div>
        )}

        {/* Filters */}
        <div
          ref={statusTrackRef}
          role="tablist"
          className="relative flex flex-wrap items-center gap-1 bg-surface-elevated p-1 rounded-xl text-xs w-fit"
          data-testid="admin-draws-status-tabs"
        >
          <AdminSlidingPill
            sliderMetrics={statusSlider}
            variant="primary"
            roundedClassName="rounded-lg"
            data-testid="admin-draws-status-sliding-pill"
          />
          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-active-tab={isActive ? 'true' : 'false'}
                onClick={() => setStatusFilter(tab.key)}
                className={`relative z-20 px-3 py-1.5 rounded-lg font-semibold transition-colors duration-200 cursor-pointer ${
                  isActive
                    ? statusSlider.ready
                      ? 'bg-transparent text-white'
                      : 'bg-primary text-white shadow-xs'
                    : 'text-content-secondary hover:text-content-primary'
                }`}
              >
                {isAr ? tab.ar : tab.en}
              </button>
            );
          })}
        </div>

        {/* Draws Table — Right at the Top for Immediate Visibility */}
        <DataTable
          columns={columns}
          data={draws}
          keyExtractor={(item) => item.id}
          isLoading={isLoading}
          emptyMessage={isAr ? 'لا توجد سحوبات مطابقة.' : 'No draws found.'}
          mobileRenderer={renderDrawMobileCard}
          transitionKey={statusFilter}
        />

        {/* Delete Draw Confirmation Modal */}
        <ConfirmDialog
          isOpen={drawToDelete !== null}
          title={isAr ? 'تأكيد حذف السحب' : 'Confirm Draw Deletion'}
          description={
            drawToDelete
              ? isAr
                ? `هل أنت متأكد من حذف السحب "${drawToDelete.title_ar}" نهائياً مع الجوائز المرتبطة به؟ لا يمكن التراجع عن هذا الإجراء.`
                : `Are you sure you want to permanently delete "${drawToDelete.title_en}" and its associated prizes? This action cannot be undone.`
              : ''
          }
          confirmText={isAr ? 'نعم، احذف السحب' : 'Yes, Delete Draw'}
          cancelText={isAr ? 'إلغاء' : 'Cancel'}
          isDestructive
          isLoading={isDeleting}
          onConfirm={handleConfirmDeleteDraw}
          onClose={() => setDrawToDelete(null)}
        />
      </div>
    </AdminGuard>
  );
}

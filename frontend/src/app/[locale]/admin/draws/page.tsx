'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useAdminDraws } from '@/hooks/admin/useAdminDraws';
import { DrawRecord } from '@/types/admin';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { DataTable, Column } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { formatDate } from '@/lib/admin/format';
import {
  Sparkles,
  Plus,
  Lock,
  Edit3,
  Power,
  ArrowLeftRight,
  Trophy,
  Loader2,
  X,
} from 'lucide-react';

export default function AdminDrawsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();

  const [statusFilter, setStatusFilter] = useState('all');
  const {
    draws,
    isLoading,
    createDraw,
    isCreating,
    toggleActiveDraw,
    isTogglingActive,
    alternateDraw,
    isAlternating,
  } = useAdminDraws(statusFilter);

  const [busyDrawId, setBusyDrawId] = useState<string | number | null>(null);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  // Quick-Add Active Draw form state
  const [quickTitleAr, setQuickTitleAr] = useState('');
  const [quickTitleEn, setQuickTitleEn] = useState('');
  const [quickTier, setQuickTier] = useState<'monthly' | 'weekly' | 'daily' | 'hourly'>('monthly');
  const [quickExecution, setQuickExecution] = useState<'live_broadcast' | 'automated_electronic'>('live_broadcast');
  const [quickPrizeUsd, setQuickPrizeUsd] = useState('50000');
  const [quickEndsAt, setQuickEndsAt] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16)
  );

  const handleToggleActive = async (item: DrawRecord) => {
    setBusyDrawId(item.id);
    try {
      const updated = await toggleActiveDraw({ id: String(item.id) });
      showSuccess(
        updated.is_published
          ? isAr
            ? `تم تفعيل السحب #${item.id} على العداد التنازلي المباشر.`
            : `Draw #${item.id} enabled on the live countdown.`
          : isAr
            ? `تم تعطيل وإخفاء السحب #${item.id} من العداد التنازلي.`
            : `Draw #${item.id} disabled and removed from the live countdown.`
      );
    } catch (err: any) {
      showError(err?.message || (isAr ? 'تعذر تغيير حالة تفعيل السحب.' : 'Failed to toggle draw state.'));
    } finally {
      setBusyDrawId(null);
    }
  };

  const handleAlternate = async (item: DrawRecord) => {
    setBusyDrawId(item.id);
    try {
      await alternateDraw({ id: String(item.id) });
      showSuccess(
        isAr
          ? `تم تبديل السحب النشط بنجاح (#${item.id}).`
          : `Successfully alternated active draw (#${item.id}).`
      );
    } catch (err: any) {
      showError(err?.message || (isAr ? 'تعذر تبديل السحب النشط.' : 'Failed to alternate draw.'));
    } finally {
      setBusyDrawId(null);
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
        ends_at: new Date(quickEndsAt).toISOString(),
        activate_immediately: true,
        prize_valuation_usd: Math.max(1, Number(quickPrizeUsd) || 1000),
      });
      setIsQuickAddOpen(false);
      setQuickTitleAr('');
      setQuickTitleEn('');
      showSuccess(
        isAr
          ? 'تم إضافة وتفعيل السحب الجديد على العداد التنازلي بنجاح!'
          : 'New draw added and activated on the live countdown!'
      );
    } catch (err: any) {
      showError(err?.message || (isAr ? 'فشل إضافة السحب.' : 'Failed to add draw.'));
    }
  };

  const columns: Column<DrawRecord>[] = [
    {
      key: 'id',
      header: isAr ? 'المعرف' : 'ID',
      render: (item) => <span className="font-mono text-xs font-bold text-content-primary">#{item.id}</span>,
    },
    {
      key: 'title',
      header: isAr ? 'عنوان السحب والجائزة' : 'Title & Prize',
      render: (item) => {
        const firstPrize = item.prizes?.[0];
        const usd = firstPrize
          ? Math.round((firstPrize.valuation_usd_cents || 0) / 100)
          : null;
        return (
          <div>
            <span className="font-bold text-content-primary block">
              {isAr ? item.title_ar : item.title_en}
            </span>
            <span className="text-xs text-primary capitalize">
              {item.tier} • {item.execution_type}
              {usd ? ` • $${usd.toLocaleString()}` : ''}
            </span>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: isAr ? 'الحالة' : 'Status',
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: 'is_published',
      header: isAr ? 'الظهور بالعداد' : 'Live Countdown',
      render: (item) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
            item.is_published && item.status !== 'completed'
              ? 'bg-emerald-500/10 text-emerald-400'
              : 'bg-amber-500/10 text-amber-500'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
          {item.is_published
            ? isAr
              ? 'مفعّل بالعداد (Published)'
              : 'Active on Countdown'
            : isAr
              ? 'معطّل / مسودة'
              : 'Disabled / Draft'}
        </span>
      ),
    },
    {
      key: 'commitment',
      header: isAr ? 'الالتزام التشفيري' : 'Cryptographic Proof',
      render: (item) => (
        <div className="text-xs">
          {item.server_seed_hash || item.seed_commitment_hash ? (
            <div className="flex items-center gap-1 font-mono text-[11px] text-primary">
              <Lock className="w-3 h-3 text-primary shrink-0" />
              <span>{(item.server_seed_hash || item.seed_commitment_hash)!.slice(0, 10)}...</span>
            </div>
          ) : (
            <span className="text-content-muted">{isAr ? 'غير مولد' : 'Not generated'}</span>
          )}
        </div>
      ),
    },
    {
      key: 'dates',
      header: isAr ? 'فترة السحب' : 'Window',
      render: (item) => (
        <div className="text-xs text-content-secondary">
          <span>{formatDate(item.starts_at, locale)}</span>
          <span className="block text-content-muted">→ {formatDate(item.ends_at, locale)}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: isAr ? 'التحكم السريع والإدارة' : 'Live Controls & Actions',
      render: (item) => {
        const isCompleted = item.status === 'completed';
        const isRowBusy = busyDrawId === item.id && (isTogglingActive || isAlternating);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {!isCompleted && (
              <>
                <button
                  type="button"
                  disabled={isRowBusy}
                  onClick={() => void handleToggleActive(item)}
                  data-testid={`toggle-active-draw-${item.id}`}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                    item.is_published
                      ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30 text-rose-400'
                      : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                  }`}
                  title={
                    item.is_published
                      ? isAr
                        ? 'تعطيل السحب وإخفاؤه من العداد التنازلي'
                        : 'Disable draw from live countdown'
                      : isAr
                        ? 'تفعيل السحب وإظهاره على العداد التنازلي'
                        : 'Enable draw on live countdown'
                  }
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>
                    {item.is_published
                      ? isAr
                        ? 'تعطيل'
                        : 'Disable'
                      : isAr
                        ? 'تفعيل'
                        : 'Enable'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isRowBusy}
                  onClick={() => void handleAlternate(item)}
                  data-testid={`alternate-draw-${item.id}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  title={
                    isAr
                      ? 'تبديل السحب النشط في هذه الفئة على العداد التنازلي'
                      : 'Alternate active draw in this tier on the live countdown'
                  }
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تبديل' : 'Alternate'}</span>
                </button>
              </>
            )}

            <Link
              href={`/${locale}/admin/draws/${item.id}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-primary transition-colors"
              data-testid={`manage-draw-${item.id}`}
            >
              <Edit3 className="w-3.5 h-3.5 text-primary" />
              <span>{isAr ? 'إدارة السحب' : 'Manage'}</span>
            </Link>
          </div>
        );
      },
    },
  ];

  const renderDrawMobileCard = (item: DrawRecord) => {
    const isCompleted = item.status === 'completed';
    const isRowBusy = busyDrawId === item.id && (isTogglingActive || isAlternating);
    return (
      <div className="space-y-3" data-testid={`draw-card-${item.id}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-content-primary text-sm">
              {isAr ? item.title_ar : item.title_en}
            </h3>
            <span className="font-mono text-[11px] text-content-muted">#{item.id}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
              item.is_published
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-amber-500/10 text-amber-500'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
            {item.is_published ? (isAr ? 'مفعّل' : 'Active') : (isAr ? 'معطّل' : 'Disabled')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-xl bg-surface-elevated/60 text-xs">
          <div>
            <span className="text-[11px] text-content-muted block">
              {isAr ? 'الالتزام التشفيري' : 'Cryptographic Proof'}
            </span>
            {item.server_seed_hash || item.seed_commitment_hash ? (
              <div className="flex items-center gap-1 font-mono text-[11px] text-primary mt-0.5">
                <Lock className="w-3 h-3 text-primary shrink-0" />
                <span className="truncate">
                  {(item.server_seed_hash || item.seed_commitment_hash)!.slice(0, 16)}...
                </span>
              </div>
            ) : (
              <span className="text-content-muted text-[11px]">
                {isAr ? 'غير مولد' : 'Not generated'}
              </span>
            )}
          </div>
          <div>
            <span className="text-[11px] text-content-muted block">
              {isAr ? 'فترة السحب' : 'Window'}
            </span>
            <span className="text-[11px] text-content-secondary block mt-0.5">
              {formatDate(item.starts_at, locale)} → {formatDate(item.ends_at, locale)}
            </span>
          </div>
        </div>

        <div className="pt-1 flex flex-wrap gap-2">
          {!isCompleted && (
            <>
              <button
                type="button"
                disabled={isRowBusy}
                onClick={() => void handleToggleActive(item)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  item.is_published
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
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
                      : 'Enable'}
                </span>
              </button>

              <button
                type="button"
                disabled={isRowBusy}
                onClick={() => void handleAlternate(item)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{isAr ? 'تبديل النشط' : 'Alternate'}</span>
              </button>
            </>
          )}

          <Link
            href={`/${locale}/admin/draws/${item.id}`}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-primary transition-colors"
            data-testid={`manage-draw-${item.id}`}
          >
            <Edit3 className="w-3.5 h-3.5 text-primary" />
            <span>{isAr ? 'إدارة السحب' : 'Manage Draw'}</span>
          </Link>
        </div>
      </div>
    );
  };

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <div className="space-y-6" data-testid="admin-draws-page">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
              <Sparkles className="w-7 h-7 text-primary" />
              <span>
                {isAr
                  ? 'إدارة السحوبات النشطة والعداد التنازلي'
                  : 'Live Draws & Countdown Switchboard'}
              </span>
            </h1>
            <p className="text-sm text-content-secondary mt-1">
              {isAr
                ? 'إضافة سحب جديد للعداد، تعطيل أو تفعيل أي سحب بنقرة واحدة، تبديل السحب النشط، وإدارة قائمة آخر 10 فائزين.'
                : 'Add new draws to the live countdown, disable or enable any draw with 1 click, alternate active draws, and manage Last 10 Winners.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/${locale}/admin/draws/hall-of-fame`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-border-subtle hover:border-brand-gold/50 text-content-primary font-bold text-xs sm:text-sm transition-colors shadow-xs"
            >
              <Trophy className="w-4 h-4 text-brand-gold" />
              <span>{isAr ? 'إدارة آخر 10 فائزين' : 'Manage Last 10 Winners'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsQuickAddOpen((prev) => !prev)}
              data-testid="quick-add-active-draw-btn"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة سحب نشط للعداد فوراً' : 'Quick-Add Active Draw'}</span>
            </button>

            <Link
              href={`/${locale}/admin/draws/new`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-bold text-xs sm:text-sm hover:bg-primary-hover transition-colors shadow-xs"
              data-testid="create-draw-button"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إنشاء مسودة سحب جديدة' : 'Create Draw Draft'}</span>
            </Link>
          </div>
        </div>

        {/* 1-Step Quick-Add Active Draw Panel */}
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
              <button
                type="button"
                onClick={() => setIsQuickAddOpen(false)}
                className="p-1.5 rounded-lg text-content-muted hover:text-content-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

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
                  placeholder="مثال: السحب الشهري الاستثنائي — $50,000 كاش"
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
                  placeholder="e.g. Special Monthly Draw — $50,000 Cash"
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
                  onChange={(e) => setQuickTier(e.target.value as any)}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary"
                >
                  <option value="monthly">{isAr ? 'شهري (Monthly)' : 'Monthly'}</option>
                  <option value="weekly">{isAr ? 'أسبوعي (Weekly)' : 'Weekly'}</option>
                  <option value="daily">{isAr ? 'يومي (Daily)' : 'Daily'}</option>
                  <option value="hourly">{isAr ? 'ساعي (Hourly)' : 'Hourly'}</option>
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
                  {isAr ? 'موعد انتهاء العداد التنازلي' : 'Countdown End Time'}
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
                disabled={isCreating}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isCreating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isAr ? 'إضافة وتفعيل بالعداد الآن' : 'Add & Activate on Countdown'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Filters */}
        <div className="flex items-center gap-1 bg-surface-elevated p-1 rounded-xl text-xs w-fit">
          {['all', 'upcoming', 'locked', 'completed'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors capitalize cursor-pointer ${
                statusFilter === status
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-content-secondary hover:text-content-primary'
              }`}
            >
              {status === 'all' ? (isAr ? 'الكل' : 'All') : status}
            </button>
          ))}
        </div>

        {/* Draws Table */}
        <DataTable
          columns={columns}
          data={draws}
          keyExtractor={(item) => item.id}
          isLoading={isLoading}
          emptyMessage={isAr ? 'لا توجد سحوبات مطابقة.' : 'No draws found.'}
          mobileRenderer={renderDrawMobileCard}
        />
      </div>
    </AdminGuard>
  );
}

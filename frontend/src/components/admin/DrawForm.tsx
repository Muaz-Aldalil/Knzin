'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { DrawRecord } from '@/types/admin';
import { CreateDrawPayload, UpdateDrawPayload } from '@/hooks/admin/useAdminDraws';
import { Sparkles, Loader2, Gift, Zap } from 'lucide-react';

interface DrawFormProps {
  initialDraw?: DrawRecord;
  onSubmit: (payload: CreateDrawPayload | UpdateDrawPayload) => Promise<any>;
  isLoading?: boolean;
}

export function DrawForm({ initialDraw, onSubmit, isLoading = false }: DrawFormProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const isEditing = !!initialDraw;
  const isCompleted =
    initialDraw?.status === 'completed' || initialDraw?.effective_status === 'completed';
  const isScheduleLocked = Boolean(isCompleted);

  const [tier, setTier] = useState<'hourly' | 'daily' | 'weekly' | 'monthly'>(
    initialDraw?.tier ?? 'monthly'
  );
  const [executionType, setExecutionType] = useState<'automated_electronic' | 'live_broadcast'>(
    initialDraw?.execution_type ?? 'automated_electronic'
  );
  const [titleAr, setTitleAr] = useState(initialDraw?.title_ar ?? '');
  const [titleEn, setTitleEn] = useState(initialDraw?.title_en ?? '');
  const [startsAt, setStartsAt] = useState(
    initialDraw?.starts_at ? initialDraw.starts_at.slice(0, 16) : new Date().toISOString().slice(0, 16)
  );
  const [endsAt, setEndsAt] = useState(
    initialDraw?.ends_at
      ? initialDraw.ends_at.slice(0, 16)
      : new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 16)
  );

  // 1-Step Live Countdown Activation & Prize Fields (for new draws)
  const [activateImmediately, setActivateImmediately] = useState(false);
  const [prizeValuationUsd, setPrizeValuationUsd] = useState<string>('10000');
  const [prizeTitleAr, setPrizeTitleAr] = useState('');
  const [prizeTitleEn, setPrizeTitleEn] = useState('');
  const [prizeImageUrl, setPrizeImageUrl] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = {
      title_ar: titleAr.trim(),
      title_en: titleEn.trim(),
      starts_at: new Date(startsAt).toISOString(),
      ends_at: new Date(endsAt).toISOString(),
    };

    if (!isEditing) {
      payload.tier = tier;
      payload.execution_type = executionType;
      if (activateImmediately) {
        payload.activate_immediately = true;
        payload.prize_valuation_usd = Math.max(1, Number(prizeValuationUsd) || 1000);
        if (prizeTitleAr.trim()) payload.prize_title_ar = prizeTitleAr.trim();
        if (prizeTitleEn.trim()) payload.prize_title_en = prizeTitleEn.trim();
        if (prizeImageUrl.trim()) payload.prize_image_url = prizeImageUrl.trim();
      }
    }

    await onSubmit(payload);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-5"
      data-testid="admin-draw-form"
    >
      <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-primary" />
        <span>
          {isEditing
            ? isAr
              ? 'تعديل بيانات السحب'
              : 'Edit Draw Details'
            : isAr
              ? 'إنشاء سحب جديد (مسودة أو تفعيل مباشر بالعداد)'
              : 'Create New Draw (Draft or Instant Countdown Activation)'}
        </span>
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-bold text-content-primary block mb-1">
            {isAr ? 'عنوان السحب (بالعربية):' : 'Title (Arabic):'}
          </label>
          <input
            type="text"
            required
            value={titleAr}
            onChange={(e) => setTitleAr(e.target.value)}
            placeholder="مثال: سحب الجائزة الكبرى الشهري"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden"
            data-testid="input-draw-title-ar"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-content-primary block mb-1">
            {isAr ? 'عنوان السحب (بالإنجليزية):' : 'Title (English):'}
          </label>
          <input
            type="text"
            required
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="e.g. Monthly Grand Prize Draw"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden"
            data-testid="input-draw-title-en"
          />
        </div>
      </div>

      {!isEditing && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-content-primary block mb-1">
              {isAr ? 'دورية السحب (Tier):' : 'Draw Tier:'}
            </label>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden"
              data-testid="select-draw-tier"
            >
              <option value="hourly">{isAr ? 'ساعي (Hourly)' : 'Hourly'}</option>
              <option value="daily">{isAr ? 'يومي (Daily)' : 'Daily'}</option>
              <option value="weekly">{isAr ? 'أسبوعي (Weekly)' : 'Weekly'}</option>
              <option value="monthly">{isAr ? 'شهري (Monthly)' : 'Monthly'}</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-content-primary block mb-1">
              {isAr ? 'طريقة التنفيذ:' : 'Execution Type:'}
            </label>
            <select
              value={executionType}
              onChange={(e) => setExecutionType(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden"
              data-testid="select-draw-execution"
            >
              <option value="automated_electronic">
                {isAr ? 'إلكتروني مؤتمت (Automated)' : 'Automated Electronic'}
              </option>
              <option value="live_broadcast">
                {isAr ? 'بث مباشر مرئي (Live Broadcast)' : 'Live Broadcast'}
              </option>
            </select>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-bold text-content-primary block mb-1">
            {isAr ? 'تاريخ ووقت البدء:' : 'Start Date & Time:'}
          </label>
          <input
            type="datetime-local"
            required
            disabled={isScheduleLocked}
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary font-mono text-sm focus:border-primary focus:outline-hidden disabled:opacity-50"
            data-testid="input-draw-starts-at"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-content-primary block mb-1">
            {isAr ? 'تاريخ ووقت الإغلاق (العداد التنازلي):' : 'End Date & Time (Countdown Target):'}
          </label>
          <input
            type="datetime-local"
            required
            disabled={isScheduleLocked}
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary font-mono text-sm focus:border-primary focus:outline-hidden disabled:opacity-50"
            data-testid="input-draw-ends-at"
          />
        </div>
      </div>

      {/* 1-Step Live Countdown Activation & Inline Prize Builder */}
      {!isEditing && (
        <div className="p-4 rounded-2xl bg-surface-elevated/60 border border-border-subtle space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Zap className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <label
                  htmlFor="activate-draw-immediately"
                  className="text-xs sm:text-sm font-bold text-content-primary cursor-pointer block"
                >
                  {isAr
                    ? 'تفعيل ونشر السحب فوراً على العداد التنازلي للمستخدمين'
                    : 'Activate & Publish Immediately on Live User Countdown'}
                </label>
                <span className="text-[11px] text-content-secondary">
                  {isAr
                    ? 'يقوم بتوليد البذرة التشفيرية وإضافة الجائزة وإظهار السحب مباشرة في العداد التنازلي بصفحة السحوبات والرئيسية.'
                    : 'Automatically commits cryptographic seed, attaches the prize, and displays the draw on the live countdown.'}
                </span>
              </div>
            </div>
            <input
              id="activate-draw-immediately"
              type="checkbox"
              checked={activateImmediately}
              onChange={(e) => setActivateImmediately(e.target.checked)}
              data-testid="checkbox-activate-immediately"
              className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
            />
          </div>

          {activateImmediately && (
            <div className="pt-3 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-content-primary block mb-1 flex items-center gap-1">
                  <Gift className="w-3.5 h-3.5 text-brand-gold" />
                  <span>{isAr ? 'قيمة الجائزة بالدولار ($ USD):' : 'Prize Valuation ($ USD):'}</span>
                </label>
                <input
                  type="number"
                  min={1}
                  value={prizeValuationUsd}
                  onChange={(e) => setPrizeValuationUsd(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-content-primary font-mono text-sm"
                  data-testid="input-draw-prize-usd"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-content-primary block mb-1">
                  {isAr ? 'صورة الجائزة (URL - اختياري):' : 'Prize Image URL (Optional):'}
                </label>
                <input
                  type="text"
                  value={prizeImageUrl}
                  onChange={(e) => setPrizeImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  dir="ltr"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-content-primary font-mono text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-content-primary block mb-1">
                  {isAr ? 'عنوان الجائزة (عربي - اختياري):' : 'Prize Title (AR - Optional):'}
                </label>
                <input
                  type="text"
                  value={prizeTitleAr}
                  onChange={(e) => setPrizeTitleAr(e.target.value)}
                  placeholder="مثال: $10,000 جائزة نقدية كاش"
                  dir="rtl"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-content-primary text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-content-primary block mb-1">
                  {isAr ? 'عنوان الجائزة (إنجليزي - اختياري):' : 'Prize Title (EN - Optional):'}
                </label>
                <input
                  type="text"
                  value={prizeTitleEn}
                  onChange={(e) => setPrizeTitleEn(e.target.value)}
                  placeholder="e.g. $10,000 Cash Prize"
                  dir="ltr"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-content-primary text-sm"
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end pt-3 border-t border-border-subtle">
        <button
          type="submit"
          disabled={isLoading}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
          data-testid="submit-draw-form-button"
        >
          {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {isEditing
              ? isAr
                ? 'حفظ التعديلات'
                : 'Save Changes'
              : activateImmediately
                ? isAr
                  ? 'إضافة وتفعيل السحب الآن'
                  : 'Add & Activate Draw Now'
                : isAr
                  ? 'إنشاء المسودة'
                  : 'Create Draft'}
          </span>
        </button>
      </div>
    </form>
  );
}

'use client';

import React, { useState, useRef } from 'react';
import { useLocale } from 'next-intl';
import { DrawRecord } from '@/types/admin';
import { CreateDrawPayload, UpdateDrawPayload } from '@/hooks/admin/useAdminDraws';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { uploadAdminImage, validateLocalImageFile } from '@/lib/api/media';
import {
  toKsaDateTimeInputValue,
  ksaDateTimeInputToIso,
  parseKsaDateTimeToMs,
} from '@/lib/timezone';
import { DrawCard } from '@/components/draws/DrawCard';
import { AppImage } from '@/components/ui/AppImage';
import { Sparkles, Loader2, Gift, Zap, Upload, ImageIcon, X, Link2, Eye, EyeOff } from 'lucide-react';

interface DrawFormProps {
  initialDraw?: DrawRecord;
  onSubmit: (payload: CreateDrawPayload | UpdateDrawPayload) => Promise<any>;
  isLoading?: boolean;
}

export function toLocalDateTimeInputValue(input?: string | Date): string {
  return toKsaDateTimeInputValue(input);
}

export function defaultEndsAtForTier(
  drawTier: 'hourly' | 'daily' | 'weekly' | 'monthly',
  startLocalValue?: string
): string {
  const baseMs = parseKsaDateTimeToMs(startLocalValue);
  const durationMs =
    drawTier === 'hourly'
      ? 3600 * 1000
      : drawTier === 'daily'
        ? 24 * 3600 * 1000
        : drawTier === 'weekly'
          ? 7 * 24 * 3600 * 1000
          : 30 * 24 * 3600 * 1000;
  return toKsaDateTimeInputValue(baseMs + durationMs);
}

export function DrawForm({ initialDraw, onSubmit, isLoading = false }: DrawFormProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError, showWarning } = useAdminFeedback();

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
  const [startsAt, setStartsAt] = useState(() =>
    initialDraw?.starts_at ? toLocalDateTimeInputValue(initialDraw.starts_at) : toLocalDateTimeInputValue()
  );
  const [endsAt, setEndsAt] = useState(() =>
    initialDraw?.ends_at
      ? toLocalDateTimeInputValue(initialDraw.ends_at)
      : defaultEndsAtForTier(initialDraw?.tier ?? 'monthly')
  );
  const [hasCustomEndsAt, setHasCustomEndsAt] = useState<boolean>(Boolean(initialDraw?.ends_at));

  // 1-Step Live Countdown Activation & Always-Visible Prize + Local Image Upload Fields
  const initialPrimaryPrize = initialDraw?.prizes?.[0];
  const [activateImmediately, setActivateImmediately] = useState(true);
  const [prizeValuationUsd, setPrizeValuationUsd] = useState<string>(() =>
    initialPrimaryPrize?.valuation_usd_cents
      ? String(Math.max(1, Math.round(initialPrimaryPrize.valuation_usd_cents / 100)))
      : '10000'
  );
  const [prizeTitleAr, setPrizeTitleAr] = useState(initialPrimaryPrize?.title_ar ?? '');
  const [prizeTitleEn, setPrizeTitleEn] = useState(initialPrimaryPrize?.title_en ?? '');
  const [prizeImageUrl, setPrizeImageUrl] = useState(initialPrimaryPrize?.image_url ?? '');
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isCardPreviewOpen, setIsCardPreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const check = validateLocalImageFile(file, isAr);
    if (!check.valid) {
      showWarning(check.error || (isAr ? 'يرجى اختيار ملف صورة صالح.' : 'Please select a valid image file.'));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploadingImage(true);
    try {
      const uploaded = await uploadAdminImage(file, 'draws');
      if (uploaded?.url) {
        setPrizeImageUrl(uploaded.url);
        showSuccess(isAr ? 'تم رفع صورة الجائزة بنجاح.' : 'Prize image uploaded successfully.');
      }
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّر رفع الصورة. تأكد من أن الملف صورة صالحة.' : 'Failed to upload image.');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = {
      title_ar: titleAr.trim(),
      title_en: titleEn.trim(),
    };

    if (!isEditing) {
      payload.starts_at = ksaDateTimeInputToIso(startsAt);
      payload.ends_at = ksaDateTimeInputToIso(endsAt);
      payload.tier = tier;
      payload.execution_type = executionType;
      payload.activate_immediately = activateImmediately;
      payload.prize_valuation_usd = Math.max(1, Number(prizeValuationUsd) || 1000);
      if (prizeTitleAr.trim()) payload.prize_title_ar = prizeTitleAr.trim();
      if (prizeTitleEn.trim()) payload.prize_title_en = prizeTitleEn.trim();
      if (prizeImageUrl.trim()) payload.prize_image_url = prizeImageUrl.trim();
    } else {
      const initialStartsKsa = initialDraw?.starts_at
        ? toKsaDateTimeInputValue(initialDraw.starts_at)
        : '';
      const initialEndsKsa = initialDraw?.ends_at
        ? toKsaDateTimeInputValue(initialDraw.ends_at)
        : '';

      if (startsAt !== initialStartsKsa) {
        payload.starts_at = ksaDateTimeInputToIso(startsAt);
      }
      if (endsAt !== initialEndsKsa) {
        payload.ends_at = ksaDateTimeInputToIso(endsAt);
      }
      if (executionType !== initialDraw?.execution_type) {
        payload.execution_type = executionType;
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
      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <button
          type="button"
          onClick={() => setIsCardPreviewOpen((prev) => !prev)}
          data-testid="toggle-draw-card-preview-btn"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
            isCardPreviewOpen
              ? 'bg-primary text-white border-primary'
              : 'bg-surface-elevated border-border-subtle text-content-primary hover:border-primary/40'
          }`}
        >
          {isCardPreviewOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-primary" />}
          <span>{isAr ? 'معاينة بطاقة السحب' : 'Draw Card Preview'}</span>
        </button>
      </div>

      {isCardPreviewOpen && (
        <div
          data-testid="draw-single-card-preview"
          className="rounded-2xl bg-surface border-2 border-primary/30 p-4 space-y-3"
        >
          <div className="text-xs font-extrabold text-primary">
            {isAr ? 'معاينة حية لبطاقة السحب المستهدفة:' : 'Targeted Single-Card Live Preview:'}
          </div>
          <div className="max-w-md mx-auto">
            <DrawCard
              draw={{
                id: String(initialDraw?.id || 'preview-draw'),
                tier,
                title:
                  (isAr ? titleAr.trim() || titleEn.trim() : titleEn.trim() || titleAr.trim()) ||
                  (isAr ? 'عنوان السحب المباشر' : 'Live Draw Title'),
                status: 'active',
                execution_type: executionType,
                starts_at: ksaDateTimeInputToIso(startsAt, Date.now()),
                ends_at: ksaDateTimeInputToIso(endsAt, Date.now() + 86400000),
                badge_label: tier,
                prize: {
                  title:
                    (isAr ? prizeTitleAr.trim() || titleAr.trim() : prizeTitleEn.trim() || titleEn.trim()) ||
                    (isAr ? 'جائزة نقدية كبرى' : 'Grand Cash Prize'),
                  description: '',
                  category: 'cash',
                  image_url: prizeImageUrl.trim(),
                  valuation_usd: Math.max(1, Number(prizeValuationUsd) || 10000),
                },
              }}
            />
          </div>
        </div>
      )}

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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {!isEditing && (
          <div>
            <label className="text-xs font-bold text-content-primary block mb-1">
              {isAr ? 'دورية السحب (Tier):' : 'Draw Tier:'}
            </label>
            <select
              value={tier}
              onChange={(e) => {
                const nextTier = e.target.value as 'hourly' | 'daily' | 'weekly' | 'monthly';
                setTier(nextTier);
                if (!hasCustomEndsAt) {
                  setEndsAt(defaultEndsAtForTier(nextTier, startsAt));
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden"
              data-testid="select-draw-tier"
            >
              <option value="hourly">{isAr ? 'ساعي (Hourly)' : 'Hourly'}</option>
              <option value="daily">{isAr ? 'يومي (Daily)' : 'Daily'}</option>
              <option value="weekly">{isAr ? 'أسبوعي (Weekly)' : 'Weekly'}</option>
              <option value="monthly">{isAr ? 'شهري (Monthly)' : 'Monthly'}</option>
            </select>
          </div>
        )}
        <div className={isEditing ? 'sm:col-span-2' : ''}>
          <label className="text-xs font-bold text-content-primary block mb-1">
            {isAr ? 'طريقة التنفيذ:' : 'Execution Type:'}
          </label>
          <select
            value={executionType}
            disabled={isScheduleLocked}
            onChange={(e) => setExecutionType(e.target.value as any)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden disabled:opacity-50"
            data-testid="select-draw-execution"
          >
            <option value="automated_electronic">
              {isAr ? 'سحب إلكتروني مؤتمت (Automated)' : 'Automated Draw'}
            </option>
            <option value="live_broadcast">
              {isAr ? 'بث مباشر (Live Broadcast)' : 'Live Broadcast'}
            </option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <div
          className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-semibold text-content-secondary"
          data-testid="draw-schedule-ksa-timezone-notice"
        >
          <span>
            {isAr
              ? 'جميع مواعيد السحب والعداد التنازلي مضبوطة بتوقيت السعودية'
              : 'All draw schedules and countdown timers are locked to KSA Time'}
          </span>
          <bdi dir="ltr" className="font-mono font-bold text-primary tabular-nums">
            (UTC+3)
          </bdi>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-content-primary block mb-1">
              {isAr ? (
                <>
                  تاريخ ووقت البدء (بتوقيت السعودية <bdi dir="ltr">UTC+3</bdi>):
                </>
              ) : (
                'Start Date & Time (KSA Time UTC+3):'
              )}
            </label>
            <input
              type="datetime-local"
              required
              disabled={isScheduleLocked}
              value={startsAt}
              onChange={(e) => {
                const nextStarts = e.target.value;
                setStartsAt(nextStarts);
                if (!isEditing && !hasCustomEndsAt) {
                  setEndsAt(defaultEndsAtForTier(tier, nextStarts));
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary font-mono text-sm focus:border-primary focus:outline-hidden disabled:opacity-50"
              data-testid="input-draw-starts-at"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-content-primary block mb-1">
              {isAr ? (
                <>
                  تاريخ ووقت الإغلاق — العداد التنازلي (بتوقيت السعودية <bdi dir="ltr">UTC+3</bdi>):
                </>
              ) : (
                'End Date & Time — Countdown Target (KSA Time UTC+3):'
              )}
            </label>
            <input
              type="datetime-local"
              required
              disabled={isScheduleLocked}
              value={endsAt}
              onChange={(e) => {
                setHasCustomEndsAt(true);
                setEndsAt(e.target.value);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary font-mono text-sm focus:border-primary focus:outline-hidden disabled:opacity-50"
              data-testid="input-draw-ends-at"
            />
          </div>
        </div>
      </div>

      {/* Prize Details & Local Device Image Upload (Always Visible on New Draw) */}
      {!isEditing && (
        <div className="p-4 sm:p-5 rounded-2xl bg-surface-elevated/60 border border-border-subtle space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-subtle">
            <div className="flex items-start gap-2.5">
              <Zap className="w-4 h-4 text-primary mt-0.5 shrink-0" />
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
                    ? 'يظهر السحب مباشرة في العداد التنازلي بصفحة السحوبات وأعلى جدول إدارة السحوبات.'
                    : 'Immediately displays the draw on the live countdown on /raffle and at the top of Draw Management.'}
                </span>
              </div>
            </div>
            <input
              id="activate-draw-immediately"
              type="checkbox"
              checked={activateImmediately}
              onChange={(e) => setActivateImmediately(e.target.checked)}
              data-testid="checkbox-activate-immediately"
              className="w-5 h-5 rounded accent-primary text-primary focus:ring-primary cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-content-primary font-mono text-sm focus:border-primary focus:outline-hidden"
                data-testid="input-draw-prize-usd"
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
                className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden"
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
                className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden"
              />
            </div>
          </div>

          {/* Local Image Upload + Optional URL Fallback */}
          <div className="pt-2 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-primary" />
                <span>{isAr ? 'صورة الجائزة (رفع من الجهاز أو رابط):' : 'Prize Image (Device Upload or URL):'}</span>
              </label>
              <div className="inline-flex rounded-xl bg-surface p-0.5 border border-border-subtle">
                <button
                  type="button"
                  onClick={() => setImageMode('upload')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    imageMode === 'upload'
                      ? 'bg-primary text-white'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  {isAr ? 'رفع من الجهاز' : 'Upload from Device'}
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('url')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    imageMode === 'url'
                      ? 'bg-primary text-white'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  {isAr ? 'رابط خارجي (اختياري)' : 'External URL'}
                </button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.avif,.bmp,.gif,.heic,.heif,.ico,.jfif,.jpeg,.jpg,.png,.svg,.tif,.tiff,.webp"
              onChange={handleImageFileSelect}
              className="hidden"
              data-testid="input-draw-prize-image-file"
            />

            {imageMode === 'upload' ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  disabled={isUploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="button-upload-draw-image"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isUploadingImage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>
                    {isUploadingImage
                      ? isAr
                        ? 'جاري فحص ورفع الصورة...'
                        : 'Verifying & Uploading...'
                      : isAr
                        ? 'اختر صورة من جهازك (جميع صيغ الصور مدعومة)'
                        : 'Choose Image from Device (All Image Formats)'}
                  </span>
                </button>
                <span className="text-[11px] text-content-muted">
                  {isAr
                    ? 'يدعم PNG, JPG, WEBP, GIF, AVIF, SVG, BMP, ICO, TIFF, HEIC (يتم فحص الملف أمنياً لمنع غير الصور).'
                    : 'Supports all image formats with binary security validation against non-image files.'}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-content-muted shrink-0" />
                <input
                  type="text"
                  value={prizeImageUrl}
                  onChange={(e) => setPrizeImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  dir="ltr"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-content-primary font-mono text-xs focus:border-primary focus:outline-hidden"
                  data-testid="input-draw-prize-image-url"
                />
              </div>
            )}

            {prizeImageUrl && (
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface border border-border-subtle">
                <div className="flex items-center gap-3 min-w-0">
                  <AppImage
                    src={prizeImageUrl}
                    alt="Prize preview"
                    className="w-14 h-10 rounded-lg object-cover border border-border-subtle shrink-0 bg-surface-elevated"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-emerald-400">
                      {isAr ? 'تم إرفاق صورة الجائزة بنجاح' : 'Prize image attached'}
                    </p>
                    <p className="text-[11px] font-mono text-content-muted truncate" dir="ltr">
                      {prizeImageUrl}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPrizeImageUrl('')}
                  className="p-1.5 rounded-lg text-content-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title={isAr ? 'إزالة الصورة' : 'Remove image'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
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

'use client';

import React, { useState, useRef } from 'react';
import { useLocale } from 'next-intl';
import { PrizeRecord } from '@/types/admin';
import { CreatePrizePayload } from '@/hooks/admin/useAdminDraws';
import { MoneyText } from './MoneyText';
import { ConfirmDialog } from './ConfirmDialog';
import { useAdminFeedback } from './AdminFeedbackContext';
import { uploadAdminImage, validateLocalImageFile } from '@/lib/api/media';
import { Gift, Plus, Trash2, Loader2, Upload, ImageIcon, X } from 'lucide-react';

interface PrizeEditorProps {
  prizes: PrizeRecord[];
  isLocked: boolean;
  onAddPrize: (payload: CreatePrizePayload) => Promise<any>;
  onDeletePrize: (prizeId: number) => Promise<any>;
}

export function PrizeEditor({ prizes, isLocked, onAddPrize, onDeletePrize }: PrizeEditorProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError, showWarning } = useAdminFeedback();

  const [isOpen, setIsOpen] = useState(false);
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [category, setCategory] = useState<'cash' | 'merchandise'>('cash');
  const [usdValue, setUsdValue] = useState<number>(100);
  const [iqdLabel, setIqdLabel] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deletingPrizeId, setDeletingPrizeId] = useState<number | null>(null);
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
      const uploaded = await uploadAdminImage(file, 'prizes');
      if (uploaded?.url) {
        setImageUrl(uploaded.url);
        showSuccess(isAr ? 'تم رفع صورة الجائزة بنجاح.' : 'Prize image uploaded successfully.');
      }
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّر رفع الصورة.' : 'Failed to upload image.');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || isLoading) return;

    try {
      setIsLoading(true);
      const cents = Math.round(usdValue * 100);
      await onAddPrize({
        title_ar: titleAr.trim(),
        title_en: titleEn.trim(),
        category,
        retail_value_usd_cents: cents,
        valuation_usd_cents: cents,
        display_iqd_label: iqdLabel.trim() || undefined,
        rank_order: prizes.length + 1,
        image_url: imageUrl.trim() || undefined,
      } as any);
      setTitleAr('');
      setTitleEn('');
      setIqdLabel('');
      setImageUrl('');
      setIsOpen(false);
      showSuccess(isAr ? 'تمت إضافة الجائزة بنجاح.' : 'Prize added successfully.');
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّرت إضافة الجائزة.' : 'Failed to add prize.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isLocked || deletingPrizeId === null) return;
    try {
      setIsLoading(true);
      await onDeletePrize(deletingPrizeId);
      setDeletingPrizeId(null);
      showSuccess(isAr ? 'تم حذف الجائزة بنجاح.' : 'Prize deleted successfully.');
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّر حذف الجائزة.' : 'Failed to delete prize.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
            <Gift className="w-5 h-5 text-primary" />
            <span>{isAr ? 'جوائز السحب المعتمدة' : 'Draw Prize Inventory'}</span>
          </h3>
          <p className="text-xs text-content-secondary mt-0.5">
            {isAr
              ? 'ارفع صورة الجائزة من جهازك وحدد قيمتها بالدولار.'
              : 'Upload the prize image from your device and configure its USD value.'}
          </p>
        </div>

        {!isLocked && (
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 text-content-primary border border-border-subtle text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-primary" />
            <span>{isAr ? 'إضافة جائزة' : 'Add Prize'}</span>
          </button>
        )}
      </div>

      {/* Add Prize Form */}
      {isOpen && !isLocked && (
        <form onSubmit={handleAdd} className="p-4 rounded-xl bg-surface-elevated/60 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-content-primary block mb-1">
                {isAr ? 'اسم الجائزة (بالعربية):' : 'Title (Arabic):'}
              </label>
              <input
                type="text"
                required
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                placeholder="مثال: جائزة نقدية أو عينية"
                className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-content-primary block mb-1">
                {isAr ? 'اسم الجائزة (بالإنجليزية):' : 'Title (English):'}
              </label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g. Cash or Merchandise Prize"
                className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-content-primary block mb-1">
                {isAr ? 'النوع:' : 'Category:'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
              >
                <option value="cash">{isAr ? 'نقدي (Cash)' : 'Cash'}</option>
                <option value="merchandise">{isAr ? 'عيني (Merchandise)' : 'Merchandise'}</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-content-primary block mb-1">
                {isAr ? 'القيمة ($ USD):' : 'Value ($ USD):'}
              </label>
              <input
                type="number"
                min="1"
                required
                value={usdValue}
                onChange={(e) => setUsdValue(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border-subtle text-xs text-content-primary font-mono focus:border-primary focus:outline-hidden"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-content-secondary block mb-1">
                {isAr ? 'تسمية إضافية (اختياري):' : 'Custom Label (Optional):'}
              </label>
              <input
                type="text"
                value={iqdLabel}
                onChange={(e) => setIqdLabel(e.target.value)}
                placeholder="$100 USD"
                className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>
          </div>

          {/* Local Device Image Upload + Optional URL */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-primary" />
                <span>{isAr ? 'صورة الجائزة:' : 'Prize Image:'}</span>
              </label>
              <div className="inline-flex rounded-lg bg-surface-card p-0.5 border border-border-subtle">
                <button
                  type="button"
                  onClick={() => setImageMode('upload')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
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
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    imageMode === 'url'
                      ? 'bg-primary text-white'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  {isAr ? 'رابط خارجي' : 'External URL'}
                </button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.avif,.bmp,.gif,.heic,.heif,.ico,.jfif,.jpeg,.jpg,.png,.svg,.tif,.tiff,.webp"
              onChange={handleImageFileSelect}
              className="hidden"
            />

            {imageMode === 'upload' ? (
              <button
                type="button"
                disabled={isUploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isUploadingImage ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>
                  {isUploadingImage
                    ? isAr
                      ? 'جاري الفحص والرفع...'
                      : 'Uploading...'
                    : isAr
                      ? 'اختر صورة من الجهاز'
                      : 'Choose Image from Device'}
                </span>
              </button>
            ) : (
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                dir="ltr"
                className="w-full px-3 py-2 rounded-lg bg-surface-card border border-border-subtle text-xs font-mono text-content-primary focus:border-primary focus:outline-hidden"
              />
            )}

            {imageUrl && (
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-surface-card border border-border-subtle">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={imageUrl}
                    alt="Prize preview"
                    className="w-10 h-8 rounded object-cover border border-border-subtle shrink-0"
                  />
                  <span className="text-[11px] font-mono text-content-secondary truncate" dir="ltr">
                    {imageUrl}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="p-1 rounded text-content-muted hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-border-subtle text-xs font-semibold text-content-secondary cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-white font-bold text-xs shadow-xs cursor-pointer"
            >
              {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isAr ? 'حفظ الجائزة' : 'Save Prize'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Prizes List */}
      <div className="divide-y divide-border-subtle">
        {prizes.length === 0 ? (
          <p className="text-xs text-content-muted py-4 text-center">
            {isAr ? 'لا توجد جوائز مضافة لهذا السحب بعد.' : 'No prizes added to this draw yet.'}
          </p>
        ) : (
          prizes.map((p) => {
            const cents = p.valuation_usd_cents ?? p.retail_value_usd_cents ?? 0;
            return (
              <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {p.image_url && (
                    <img
                      src={p.image_url}
                      alt={isAr ? p.title_ar : p.title_en}
                      className="w-12 h-9 rounded-lg object-cover border border-border-subtle shrink-0 bg-surface-elevated"
                    />
                  )}
                  <div className="space-y-0.5 min-w-0">
                    <span className="font-bold text-sm text-content-primary block truncate">
                      {isAr ? p.title_ar : p.title_en}
                    </span>
                    <span className="text-xs text-content-secondary">
                      {p.category === 'cash' ? (isAr ? 'نقدي' : 'Cash') : (isAr ? 'عيني' : 'Merchandise')} •{' '}
                      {p.display_iqd_label || `$${Math.round(cents / 100)}`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <MoneyText cents={cents} className="text-sm font-bold text-emerald-400" />
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => setDeletingPrizeId(p.id)}
                      className="p-1.5 rounded-lg text-content-muted hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmDialog
        isOpen={deletingPrizeId !== null}
        title={isAr ? 'حذف الجائزة' : 'Delete Prize'}
        description={
          isAr
            ? 'هل أنت متأكد من حذف هذه الجائزة من السحب؟'
            : 'Are you sure you want to delete this prize from the draw?'
        }
        isLoading={isLoading}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingPrizeId(null)}
      />
    </div>
  );
}

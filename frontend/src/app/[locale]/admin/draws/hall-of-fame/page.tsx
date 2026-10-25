'use client';

import React, { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { useAdminCmsSection } from '@/hooks/admin/useAdminCms';
import { useAdminConcludedWinners } from '@/hooks/admin/useAdminDraws';
import { DrawContentSectionContent } from '@/types/cms';
import { ConcludedDrawItem } from '@/types/draws';
import { CmsFormLayout } from '@/components/admin/cms/CmsFormLayout';
import {
  useSlidingTabIndicator,
  AdminSlidingPill,
  AdminAnimatedContent,
} from '@/components/admin/AdminAnimatedTabs';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import {
  Trophy,
  Loader2,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Sparkles,
  X,
  Save,
} from 'lucide-react';

export default function AdminHallOfFameCmsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();

  // 1. Hall of Fame CMS Section
  const { content, isLoading, isUpdating, isSuccess, error, updateContent } =
    useAdminCmsSection<DrawContentSectionContent>('draw_content');

  // 2. Last 10 Winners Live CRUD Hook
  const {
    winners,
    isLoading: isLoadingWinners,
    addWinner,
    isAddingWinner,
    updateWinner,
    isUpdatingWinner,
    removeWinner,
    isRemovingWinner,
  } = useAdminConcludedWinners();

  const [formData, setFormData] = useState<DrawContentSectionContent | null>(null);

  // Add Winner Form State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<'custom' | 'random_real' | 'admin_reserve'>('custom');
  const { trackRef: addModeTrackRef, sliderMetrics: addModeSlider } =
    useSlidingTabIndicator<HTMLDivElement>(addMode, isAr, [isAddOpen]);
  const [newTier, setNewTier] = useState<'monthly' | 'weekly' | 'daily' | 'hourly'>('daily');
  const [newPrizeUsd, setNewPrizeUsd] = useState('6000');
  const [newPrizeTitle, setNewPrizeTitle] = useState('');
  const [newMaskedName, setNewMaskedName] = useState('');
  const [newFirstName, setNewFirstName] = useState('');
  const [newTicketSerial, setNewTicketSerial] = useState('');
  const [newCountryCode, setNewCountryCode] = useState('SA');
  const [newPrizeDelivered, setNewPrizeDelivered] = useState(true);

  // Edit Winner State
  const [editingWinner, setEditingWinner] = useState<ConcludedDrawItem | null>(null);
  const [editMaskedName, setEditMaskedName] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editTicketSerial, setEditTicketSerial] = useState('');
  const [editCountryCode, setEditCountryCode] = useState('SA');
  const [editTier, setEditTier] = useState<'monthly' | 'weekly' | 'daily' | 'hourly'>('daily');
  const [editPrizeUsd, setEditPrizeUsd] = useState('6000');
  const [editPrizeDelivered, setEditPrizeDelivered] = useState(true);

  // Delete Winner Confirmation State
  const [winnerToDelete, setWinnerToDelete] = useState<ConcludedDrawItem | null>(null);

  useEffect(() => {
    if (content) {
      setFormData(content);
    }
  }, [content]);

  const handleChange = (field: keyof DrawContentSectionContent, value: any) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleSave = async () => {
    if (!formData) return;
    await updateContent(formData);
  };

  const handleCreateWinner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addWinner({
        tier: newTier,
        prize_valuation_usd: Math.max(1, Number(newPrizeUsd) || 100),
        prize_title: newPrizeTitle.trim() || undefined,
        selection_mode: addMode === 'custom' ? 'targeted' : addMode,
        masked_name: addMode === 'custom' ? newMaskedName.trim() : undefined,
        first_name: addMode === 'custom' ? newFirstName.trim() || undefined : undefined,
        winning_ticket_serial: addMode === 'custom' ? newTicketSerial.trim() || undefined : undefined,
        country_code: newCountryCode.trim() || 'SA',
        prize_delivered: newPrizeDelivered,
      });
      setIsAddOpen(false);
      setNewMaskedName('');
      setNewFirstName('');
      setNewTicketSerial('');
      setNewPrizeTitle('');
      showSuccess(
        isAr
          ? 'تمت إضافة الفائز إلى قائمة آخر 10 فائزين وتحديث الصفحة العامة فوراً!'
          : 'Winner added to the Last 10 Winners list and synced live!'
      );
    } catch (err: any) {
      showError(err?.message || (isAr ? 'فشلت إضافة الفائز.' : 'Failed to add winner.'));
    }
  };

  const startEditingWinner = (item: ConcludedDrawItem) => {
    setEditingWinner(item);
    setEditMaskedName(item.winner?.masked_name || '');
    setEditFirstName(item.winner?.first_name || '');
    setEditTicketSerial(item.winner?.winning_ticket_serial || '');
    setEditCountryCode(item.winner?.country_code || 'SA');
    setEditTier((item.tier as any) || 'daily');
    setEditPrizeUsd(String(item.prize?.valuation_usd || 6000));
    setEditPrizeDelivered(item.winner?.prize_delivered !== false);
  };

  const handleSaveWinnerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWinner) return;
    try {
      await updateWinner({
        id: editingWinner.id,
        payload: {
          masked_name: editMaskedName.trim(),
          first_name: editFirstName.trim() || undefined,
          winning_ticket_serial: editTicketSerial.trim(),
          country_code: editCountryCode.trim(),
          tier: editTier,
          prize_valuation_usd: Math.max(1, Number(editPrizeUsd) || 100),
          prize_delivered: editPrizeDelivered,
        },
      });
      setEditingWinner(null);
      showSuccess(
        isAr ? 'تم تحديث بيانات الفائز بنجاح!' : 'Winner details updated successfully!'
      );
    } catch (err: any) {
      showError(err?.message || (isAr ? 'تعذر تحديث بيانات الفائز.' : 'Failed to update winner.'));
    }
  };

  const handleConfirmDeleteWinner = async () => {
    if (!winnerToDelete) return;
    try {
      await removeWinner(winnerToDelete.id);
      setWinnerToDelete(null);
      showSuccess(
        isAr
          ? 'تم حذف الفائز من قائمة آخر 10 فائزين بنجاح.'
          : 'Winner removed from the Last 10 Winners list.'
      );
    } catch (err: any) {
      showError(err?.message || (isAr ? 'تعذر حذف الفائز.' : 'Failed to remove winner.'));
    }
  };

  if (isLoading || !formData) {
    return (
      <AdminGuard requiredCapability="manage_platform_settings">
        <div className="p-12 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-xs text-content-secondary">
            {isAr ? 'جارِ تحميل إعدادات لوحة الشرف والفائزين...' : 'Loading Hall of Fame & Winners...'}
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
            ? '2. إدارة قائمة آخر 10 فائزين ونصوص لوحة الشرف'
            : '2. Last 10 Winners Manager & Hall of Fame Presentation'
        }
        description={
          isAr
            ? 'تحكم كامل في إضافة فائز جديد (تلقائياً أو يدوياً)، تعديل بيانات أي فائز، أو حذفه من قائمة آخر 10 فائزين + تعديل عناوين القسم.'
            : 'Full permission to add (auto or custom), edit, or remove any winner in the Last 10 Winners list + customize Hall of Fame headings.'
        }
        icon={Trophy}
        targetRoute="/draws#hall-of-fame"
        isSaving={isUpdating}
        isSaved={isSuccess}
        errorMessage={error?.message}
        onSave={handleSave}
      >
        <div className="space-y-6">
          {/* =================================================================
              PART 1: LIVE LAST 10 WINNERS MANAGER (إضافة / تعديل / حذف)
             ================================================================= */}
          <div
            data-testid="admin-last-10-winners-manager"
            className="p-6 rounded-2xl bg-surface border-2 border-brand-gold/30 space-y-5 shadow-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-content-primary flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-brand-gold" />
                  <span>
                    {isAr
                      ? `قائمة آخر 10 فائزين المعروضة للمستخدمين (${winners.length})`
                      : `Live Last 10 Winners List (${winners.length})`}
                  </span>
                </h2>
                <p className="text-xs text-content-secondary mt-0.5">
                  {isAr
                    ? 'يدخل الفائزون تلقائياً عند انتهاء السحب، ويمكنك في أي وقت إضافة فائز جديد أو تعديل أو حذف أي فائز من القائمة.'
                    : 'Winners enter automatically when draws conclude, and you have full permission to add, edit, or remove any winner at any time.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddOpen((prev) => !prev)}
                data-testid="open-add-winner-btn"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-gold-hover text-brand-navy-dark text-xs font-extrabold transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة فائز لقائمة آخر 10 فائزين' : 'Add Winner to Last 10'}</span>
              </button>
            </div>

            {/* Add Winner Drawer/Form */}
            {isAddOpen && (
              <form
                onSubmit={handleCreateWinner}
                data-testid="add-winner-form"
                className="p-5 rounded-2xl bg-surface-elevated border border-border-subtle space-y-4"
              >
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-brand-gold" />
                    <h3 className="text-sm font-bold text-content-primary">
                      {isAr ? 'إضافة فائز جديد إلى قائمة آخر 10 فائزين' : 'Add New Winner to Last 10 Winners'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="p-1 text-content-muted hover:text-content-primary cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Selection Mode Selector */}
                <div
                  ref={addModeTrackRef}
                  role="tablist"
                  className="relative flex flex-wrap items-center gap-2"
                >
                  <AdminSlidingPill
                    sliderMetrics={addModeSlider}
                    variant="primary"
                    roundedClassName="rounded-xl"
                    data-testid="hall-of-fame-add-mode-sliding-pill"
                  />
                  <button
                    type="button"
                    role="tab"
                    aria-selected={addMode === 'custom'}
                    data-active-tab={addMode === 'custom' ? 'true' : 'false'}
                    onClick={() => setAddMode('custom')}
                    className={`relative z-20 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
                      addMode === 'custom'
                        ? addModeSlider.ready
                          ? 'bg-transparent text-white'
                          : 'bg-primary text-white'
                        : 'bg-surface border border-border-subtle text-content-secondary'
                    }`}
                  >
                    {isAr ? 'إدخال بيانات الفائز يدوياً' : 'Custom Winner Details'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={addMode === 'random_real'}
                    data-active-tab={addMode === 'random_real' ? 'true' : 'false'}
                    onClick={() => setAddMode('random_real')}
                    className={`relative z-20 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
                      addMode === 'random_real'
                        ? addModeSlider.ready
                          ? 'bg-transparent text-white'
                          : 'bg-primary text-white'
                        : 'bg-surface border border-border-subtle text-content-secondary'
                    }`}
                  >
                    {isAr ? 'اختيار تلقائي عشوائي من تذاكر المتدربين' : 'Auto-Pick from Real Learner Tickets'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={addMode === 'admin_reserve'}
                    data-active-tab={addMode === 'admin_reserve' ? 'true' : 'false'}
                    onClick={() => setAddMode('admin_reserve')}
                    className={`relative z-20 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
                      addMode === 'admin_reserve'
                        ? addModeSlider.ready
                          ? 'bg-transparent text-white'
                          : 'bg-primary text-white'
                        : 'bg-surface border border-border-subtle text-content-secondary'
                    }`}
                  >
                    {isAr ? 'توليد تذكرة فائزة نظامية (#KNZ-26)' : 'Auto-Generate Standard Winner Ticket (#KNZ-26)'}
                  </button>
                </div>

                <AdminAnimatedContent
                  activeKey={addMode}
                  orderedKeys={['custom', 'random_real', 'admin_reserve']}
                  isAr={isAr}
                >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {addMode === 'custom' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-content-secondary mb-1">
                          {isAr ? 'اسم الفائز المعروض (مثال: سامر ل. خ.)' : 'Winner Display Name'}
                        </label>
                        <input
                          type="text"
                          required
                          value={newMaskedName}
                          onChange={(e) => setNewMaskedName(e.target.value)}
                          placeholder={isAr ? 'مثال: سامر ل. خ.' : 'e.g. Samer L. K.'}
                          data-testid="input-winner-masked-name"
                          className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-content-secondary mb-1">
                          {isAr ? 'الاسم الأول (لبطاقة الصفحة الرئيسية)' : 'First Name (Home Card)'}
                        </label>
                        <input
                          type="text"
                          value={newFirstName}
                          onChange={(e) => setNewFirstName(e.target.value)}
                          placeholder={isAr ? 'مثال: سامر' : 'e.g. Samer'}
                          className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-content-secondary mb-1">
                          {isAr ? 'رقم التذكرة الفائزة (#KNZ-26-XXXX-YYYY)' : 'Winning Ticket Serial (#KNZ-26-XXXX-YYYY)'}
                        </label>
                        <input
                          type="text"
                          value={newTicketSerial}
                          onChange={(e) => setNewTicketSerial(e.target.value)}
                          placeholder="#KNZ-26-7K4M-9P2X"
                          dir="ltr"
                          data-testid="input-winner-ticket-serial"
                          className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs font-mono text-content-primary"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'فئة السحب (Tier)' : 'Draw Tier'}
                    </label>
                    <select
                      value={newTier}
                      onChange={(e) => {
                        const t = e.target.value as any;
                        setNewTier(t);
                        if (t === 'monthly') setNewPrizeUsd('100000');
                        else if (t === 'weekly') setNewPrizeUsd('30000');
                        else if (t === 'daily') setNewPrizeUsd('6000');
                        else setNewPrizeUsd('100');
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                    >
                      <option value="monthly">{isAr ? 'شهري ($100,000)' : 'Monthly ($100,000)'}</option>
                      <option value="weekly">{isAr ? 'أسبوعي ($30,000)' : 'Weekly ($30,000)'}</option>
                      <option value="daily">{isAr ? 'يومي ($6,000)' : 'Daily ($6,000)'}</option>
                      <option value="hourly">{isAr ? 'ساعي ($100)' : 'Hourly ($100)'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'قيمة الجائزة بالدولار ($ USD)' : 'Prize Value ($ USD)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={newPrizeUsd}
                      onChange={(e) => setNewPrizeUsd(e.target.value)}
                      data-testid="input-winner-prize-usd"
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs font-mono text-content-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'رمز الدولة (Country Code)' : 'Country Code (ISO-2)'}
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      value={newCountryCode}
                      onChange={(e) => setNewCountryCode(e.target.value.toUpperCase())}
                      placeholder="SA, AE, EG, JO, IQ..."
                      dir="ltr"
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs font-mono text-content-primary"
                    />
                  </div>
                </div>
                </AdminAnimatedContent>

                <div className="flex items-center justify-between pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-content-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPrizeDelivered}
                      onChange={(e) => setNewPrizeDelivered(e.target.checked)}
                      className="w-4 h-4 rounded text-primary"
                    />
                    <span>{isAr ? 'تم تسليم الجائزة رسمياً' : 'Prize Officially Delivered'}</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddOpen(false)}
                      className="px-4 py-2 rounded-xl border border-border-subtle text-xs font-bold text-content-secondary cursor-pointer"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      disabled={isAddingWinner}
                      data-testid="submit-add-winner-btn"
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isAddingWinner && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{isAr ? 'إضافة الفائز الآن' : 'Add Winner Now'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Edit Winner Modal/Panel */}
            {editingWinner && (
              <form
                onSubmit={handleSaveWinnerEdit}
                data-testid="edit-winner-form"
                className="p-5 rounded-2xl bg-surface-elevated border-2 border-primary/40 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <h3 className="text-sm font-bold text-content-primary">
                    {isAr
                      ? `تعديل بيانات الفائز (#${editingWinner.id})`
                      : `Edit Winner Details (#${editingWinner.id})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingWinner(null)}
                    className="p-1 text-content-muted hover:text-content-primary cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'اسم الفائز المعروض' : 'Winner Display Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={editMaskedName}
                      onChange={(e) => setEditMaskedName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'الاسم الأول' : 'First Name'}
                    </label>
                    <input
                      type="text"
                      value={editFirstName}
                      onChange={(e) => setEditFirstName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'رقم التذكرة الفائزة (#KNZ)' : 'Winning Ticket Serial'}
                    </label>
                    <input
                      type="text"
                      required
                      value={editTicketSerial}
                      onChange={(e) => setEditTicketSerial(e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs font-mono text-content-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'فئة السحب' : 'Draw Tier'}
                    </label>
                    <select
                      value={editTier}
                      onChange={(e) => setEditTier(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                    >
                      <option value="monthly">{isAr ? 'شهري' : 'Monthly'}</option>
                      <option value="weekly">{isAr ? 'أسبوعي' : 'Weekly'}</option>
                      <option value="daily">{isAr ? 'يومي' : 'Daily'}</option>
                      <option value="hourly">{isAr ? 'ساعي' : 'Hourly'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'قيمة الجائزة ($ USD)' : 'Prize Value ($ USD)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={editPrizeUsd}
                      onChange={(e) => setEditPrizeUsd(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs font-mono text-content-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'رمز الدولة' : 'Country Code'}
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      value={editCountryCode}
                      onChange={(e) => setEditCountryCode(e.target.value.toUpperCase())}
                      dir="ltr"
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs font-mono text-content-primary"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-content-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editPrizeDelivered}
                      onChange={(e) => setEditPrizeDelivered(e.target.checked)}
                      className="w-4 h-4 rounded text-primary"
                    />
                    <span>{isAr ? 'تم تسليم الجائزة' : 'Prize Delivered'}</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingWinner(null)}
                      className="px-4 py-2 rounded-xl border border-border-subtle text-xs font-bold text-content-secondary cursor-pointer"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      disabled={isUpdatingWinner}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer"
                    >
                      {isUpdatingWinner ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>{isAr ? 'حفظ تعديل الفائز' : 'Save Winner Update'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Winners Table */}
            {isLoadingWinners ? (
              <div className="p-8 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
              </div>
            ) : winners.length === 0 ? (
              <div className="p-8 rounded-xl bg-surface-elevated/50 border border-border-subtle text-center text-xs text-content-secondary">
                {isAr
                  ? 'لا يوجد فائزون في القائمة حالياً. اضغط "إضافة فائز" لإضافة فائز جديد.'
                  : 'No winners in the list currently. Click "Add Winner" to add one.'}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border-subtle">
                <table className="w-full text-start text-xs">
                  <thead className="bg-surface-elevated text-content-secondary">
                    <tr>
                      <th className="py-2.5 px-3 text-start font-bold">#</th>
                      <th className="py-2.5 px-3 text-start font-bold">
                        {isAr ? 'الفائز' : 'Winner'}
                      </th>
                      <th className="py-2.5 px-3 text-start font-bold">
                        {isAr ? 'التذكرة (#KNZ)' : 'Ticket'}
                      </th>
                      <th className="py-2.5 px-3 text-start font-bold">
                        {isAr ? 'الفئة' : 'Tier'}
                      </th>
                      <th className="py-2.5 px-3 text-start font-bold">
                        {isAr ? 'الجائزة ($)' : 'Prize ($)'}
                      </th>
                      <th className="py-2.5 px-3 text-start font-bold">
                        {isAr ? 'الحالة' : 'Status'}
                      </th>
                      <th className="py-2.5 px-3 text-end font-bold">
                        {isAr ? 'إجراءات' : 'Actions'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {winners.slice(0, 10).map((item, idx) => (
                      <tr key={item.id} data-testid={`admin-winner-row-${idx + 1}`}>
                        <td className="py-2.5 px-3 font-bold text-content-muted">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-content-primary">
                          {item.winner?.masked_name}
                          {item.winner?.country_code ? (
                            <span className="ms-1.5 text-[10px] font-mono text-content-muted">
                              ({item.winner.country_code})
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-primary">
                          <bdi dir="ltr">{item.winner?.winning_ticket_serial}</bdi>
                        </td>
                        <td className="py-2.5 px-3 capitalize text-content-secondary">
                          {item.tier}
                        </td>
                        <td className="py-2.5 px-3 font-black text-brand-gold tabular-nums">
                          <bdi dir="ltr">${(item.prize?.valuation_usd || 0).toLocaleString()}</bdi>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {item.winner?.prize_delivered
                                ? isAr
                                  ? 'تم التسليم'
                                  : 'Delivered'
                                : isAr
                                  ? 'قيد التسليم'
                                  : 'Processing'}
                            </span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-end">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditingWinner(item)}
                              data-testid={`edit-winner-${item.id}`}
                              className="p-1.5 rounded-lg bg-surface-elevated hover:bg-surface-secondary border border-border-subtle text-content-primary cursor-pointer"
                              title={isAr ? 'تعديل الفائز' : 'Edit Winner'}
                            >
                              <Edit3 className="w-3.5 h-3.5 text-primary" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setWinnerToDelete(item)}
                              data-testid={`delete-winner-${item.id}`}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 cursor-pointer"
                              title={isAr ? 'حذف من قائمة آخر 10 فائزين' : 'Remove from Last 10 Winners'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* =================================================================
              PART 2: HALL OF FAME CMS HEADINGS & BADGES
             ================================================================= */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-content-primary">
                {isAr ? 'ظهور جدول آخر 10 فائزين في صفحة السحوبات' : 'Hall of Fame Section Visibility'}
              </h3>
              <p className="text-xs text-content-secondary mt-0.5">
                {isAr
                  ? 'إظهار أو إخفاء قسم آخر 10 فائزين (#hall-of-fame) في صفحة السحوبات.'
                  : 'Show or hide the Last 10 Winners section on the public Draws page.'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={formData.is_visible !== false}
              onChange={(e) => handleChange('is_visible', e.target.checked)}
              className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
            />
          </div>

          {/* Badges */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'شارات التوثيق ولوحة الشرف' : 'Hall of Fame & Verification Badges'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الشارة العلوية (عربي)' : 'Top Badge (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.hall_of_fame_badge_ar || ''}
                  onChange={(e) => handleChange('hall_of_fame_badge_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الشارة العلوية (إنجليزي)' : 'Top Badge (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.hall_of_fame_badge_en || ''}
                  onChange={(e) => handleChange('hall_of_fame_badge_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة التوثيق الرسمي 100% (عربي)' : 'Verified Delivery Badge (AR)'}
                </label>
                <input
                  type="text"
                  value={formData.verified_badge_ar || ''}
                  onChange={(e) => handleChange('verified_badge_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'شارة التوثيق الرسمي 100% (إنجليزي)' : 'Verified Delivery Badge (EN)'}
                </label>
                <input
                  type="text"
                  value={formData.verified_badge_en || ''}
                  onChange={(e) => handleChange('verified_badge_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Titles */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'عنوان لوحة الشرف (آخر 10 فائزين)' : 'Hall of Fame Heading'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'العنوان بالعربية' : 'Arabic Heading'}
                </label>
                <input
                  type="text"
                  value={formData.hall_of_fame_title_ar || ''}
                  onChange={(e) => handleChange('hall_of_fame_title_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'العنوان بالإنجليزية' : 'English Heading'}
                </label>
                <input
                  type="text"
                  value={formData.hall_of_fame_title_en || ''}
                  onChange={(e) => handleChange('hall_of_fame_title_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Subtitles */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <h3 className="text-sm font-bold text-content-primary">
              {isAr ? 'الوصف الفرعي ورسالة التوثيق' : 'Documentation Subtitle Copy'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الوصف بالعربية' : 'Arabic Subtitle'}
                </label>
                <textarea
                  rows={3}
                  value={formData.hall_of_fame_subtitle_ar || ''}
                  onChange={(e) => handleChange('hall_of_fame_subtitle_ar', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none resize-none"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-content-secondary mb-1">
                  {isAr ? 'الوصف بالإنجليزية' : 'English Subtitle'}
                </label>
                <textarea
                  rows={3}
                  value={formData.hall_of_fame_subtitle_en || ''}
                  onChange={(e) => handleChange('hall_of_fame_subtitle_en', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary outline-none resize-none"
                  dir="ltr"
                />
              </div>
            </div>
          </div>
        </div>
      </CmsFormLayout>

      <ConfirmDialog
        isOpen={winnerToDelete !== null}
        title={isAr ? 'حذف الفائز من قائمة آخر 10 فائزين' : 'Remove Winner from Last 10 Winners'}
        description={
          isAr
            ? `هل أنت متأكد من رغبتك في حذف الفائز "${winnerToDelete?.winner?.masked_name}" (${winnerToDelete?.winner?.winning_ticket_serial}) من قائمة آخر 10 فائزين؟`
            : `Are you sure you want to remove "${winnerToDelete?.winner?.masked_name}" (${winnerToDelete?.winner?.winning_ticket_serial}) from the Last 10 Winners list?`
        }
        confirmText={isRemovingWinner ? (isAr ? 'جارِ الحذف...' : 'Removing...') : (isAr ? 'تأكيد الحذف' : 'Confirm Remove')}
        cancelText={isAr ? 'إلغاء' : 'Cancel'}
        isDestructive={true}
        onConfirm={handleConfirmDeleteWinner}
        onClose={() => setWinnerToDelete(null)}
      />
    </AdminGuard>
  );
}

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
import { uploadAdminImage, validateLocalImageContentAsync } from '@/lib/api/media';
import { resolveAvatarUrl } from '@/lib/api/profile';
import { AppImage } from '@/components/ui/AppImage';
import { countryCodeToFlagEmoji } from '@/components/layout/ActivityTicker';
import {
  WINNER_NAME_FORMAT_OPTIONS,
  DEFAULT_VIRTUAL_WINNER_PROFILES,
  WinnerNameFormatMode,
  VirtualWinnerProfile,
  formatWinnerName,
  isValidWinnerNameFormat,
} from '@/lib/winnerNameFormat';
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
  Upload,
  ShieldCheck,
  Users,
  Eye,
  Shuffle,
  RotateCcw,
} from 'lucide-react';

const ARAB_COUNTRY_OPTIONS = [
  { code: 'SA', label_ar: 'السعودية (SA)', label_en: 'Saudi Arabia (SA)' },
  { code: 'AE', label_ar: 'الإمارات (AE)', label_en: 'UAE (AE)' },
  { code: 'QA', label_ar: 'قطر (QA)', label_en: 'Qatar (QA)' },
  { code: 'KW', label_ar: 'الكويت (KW)', label_en: 'Kuwait (KW)' },
  { code: 'IQ', label_ar: 'العراق (IQ)', label_en: 'Iraq (IQ)' },
  { code: 'OM', label_ar: 'عُمان (OM)', label_en: 'Oman (OM)' },
  { code: 'BH', label_ar: 'البحرين (BH)', label_en: 'Bahrain (BH)' },
  { code: 'EG', label_ar: 'مصر (EG)', label_en: 'Egypt (EG)' },
  { code: 'JO', label_ar: 'الأردن (JO)', label_en: 'Jordan (JO)' },
  { code: 'SD', label_ar: 'السودان (SD)', label_en: 'Sudan (SD)' },
  { code: 'MA', label_ar: 'المغرب (MA)', label_en: 'Morocco (MA)' },
  { code: 'DZ', label_ar: 'الجزائر (DZ)', label_en: 'Algeria (DZ)' },
  { code: 'TN', label_ar: 'تونس (TN)', label_en: 'Tunisia (TN)' },
  { code: 'LY', label_ar: 'ليبيا (LY)', label_en: 'Libya (LY)' },
  { code: 'PS', label_ar: 'فلسطين (PS)', label_en: 'Palestine (PS)' },
  { code: 'LB', label_ar: 'لبنان (LB)', label_en: 'Lebanon (LB)' },
  { code: 'SY', label_ar: 'سوريا (SY)', label_en: 'Syria (SY)' },
  { code: 'YE', label_ar: 'اليمن (YE)', label_en: 'Yemen (YE)' },
];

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
  const [newAvatarUrl, setNewAvatarUrl] = useState('');
  const [isUploadingNewAvatar, setIsUploadingNewAvatar] = useState(false);
  const [newPrizeDelivered, setNewPrizeDelivered] = useState(true);

  // Edit Winner State
  const [editingWinner, setEditingWinner] = useState<ConcludedDrawItem | null>(null);
  const [editMaskedName, setEditMaskedName] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editTicketSerial, setEditTicketSerial] = useState('');
  const [editCountryCode, setEditCountryCode] = useState('SA');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [isUploadingEditAvatar, setIsUploadingEditAvatar] = useState(false);
  const [editTier, setEditTier] = useState<'monthly' | 'weekly' | 'daily' | 'hourly'>('daily');
  const [editPrizeUsd, setEditPrizeUsd] = useState('6000');
  const [editPrizeDelivered, setEditPrizeDelivered] = useState(true);

  // Non-Real Winner Profiles Pool State
  const [poolDraftName, setPoolDraftName] = useState('');
  const [poolDraftCountry, setPoolDraftCountry] = useState('SA');
  const [poolDraftAvatar, setPoolDraftAvatar] = useState('');
  const [isUploadingPoolAvatar, setIsUploadingPoolAvatar] = useState(false);
  const [liveSampleInput, setLiveSampleInput] = useState(
    isAr ? 'أحمد محمد علي' : 'Ahmed Mohammed Ali'
  );

  // Delete Winner Confirmation State
  const [winnerToDelete, setWinnerToDelete] = useState<ConcludedDrawItem | null>(null);

  useEffect(() => {
    if (content) {
      setFormData({
        ...content,
        winner_name_format: isValidWinnerNameFormat(content.winner_name_format)
          ? content.winner_name_format
          : 'first_and_starred_rest',
        virtual_winner_profiles:
          Array.isArray(content.virtual_winner_profiles) &&
          content.virtual_winner_profiles.length > 0
            ? content.virtual_winner_profiles
            : DEFAULT_VIRTUAL_WINNER_PROFILES,
      });
    }
  }, [content]);

  const activeNameFormat: WinnerNameFormatMode = isValidWinnerNameFormat(
    formData?.winner_name_format
  )
    ? formData.winner_name_format
    : 'first_and_starred_rest';

  const virtualProfilesPool: VirtualWinnerProfile[] =
    Array.isArray(formData?.virtual_winner_profiles) &&
    formData.virtual_winner_profiles.length > 0
      ? formData.virtual_winner_profiles
      : DEFAULT_VIRTUAL_WINNER_PROFILES;

  const handleChange = (field: keyof DrawContentSectionContent, value: any) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleSave = async () => {
    if (!formData) return;
    await updateContent(formData);
  };

  const handleUploadAvatarHelper = async (
    file: File,
    setBusy: (busy: boolean) => void,
    onUploaded: (url: string) => void
  ) => {
    const validation = await validateLocalImageContentAsync(file, isAr);
    if (!validation.valid) {
      showError(
        validation.error ||
          (isAr ? 'ملف الصورة غير صالح أو محظور أمنياً.' : 'Invalid or blocked image file.')
      );
      return;
    }

    try {
      setBusy(true);
      const res = await uploadAdminImage(file, 'avatars');
      const uploadedUrl = res.relative_url || res.url;
      onUploaded(uploadedUrl);
      showSuccess(
        isAr
          ? 'تم فحص ورفع الصورة الشخصية بنجاح.'
          : 'Profile avatar scanned and uploaded securely.'
      );
    } catch (err: any) {
      showError(
        err,
        undefined,
        isAr ? 'تعذّر رفع صورة الفائز.' : 'Failed to upload winner avatar.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePickFromPoolForNewWinner = (profile: VirtualWinnerProfile) => {
    const formatted = formatWinnerName(profile.name, activeNameFormat);
    setNewMaskedName(formatted);
    setNewFirstName(profile.name.split(/\s+/)[0] || formatted);
    setNewCountryCode(profile.governorate || 'SA');
    if (profile.avatar_url) {
      setNewAvatarUrl(profile.avatar_url);
    }
  };

  const handleAddProfileToPool = () => {
    const cleanName = poolDraftName.trim();
    if (!cleanName || !formData) return;

    const newItem: VirtualWinnerProfile = {
      id: `vwp-${Date.now()}`,
      name: cleanName,
      governorate: poolDraftCountry.trim() || 'SA',
      avatar_url: poolDraftAvatar.trim() || '',
    };

    const nextPool = [newItem, ...virtualProfilesPool];
    handleChange('virtual_winner_profiles', nextPool);
    setPoolDraftName('');
    setPoolDraftAvatar('');
    showSuccess(
      isAr
        ? 'تمت إضافة الحساب غير الحقيقي إلى القائمة (اضغط حفظ لتثبيت التغييرات).'
        : 'Non-real profile added to pool (click Save to persist).'
    );
  };

  const handleRemoveProfileFromPool = (id: string) => {
    const nextPool = virtualProfilesPool.filter((p) => p.id !== id);
    handleChange('virtual_winner_profiles', nextPool);
  };

  const handleUpdatePoolItemAvatar = async (id: string, file: File) => {
    await handleUploadAvatarHelper(file, setIsUploadingPoolAvatar, (url) => {
      const nextPool = virtualProfilesPool.map((p) =>
        p.id === id ? { ...p, avatar_url: url } : p
      );
      handleChange('virtual_winner_profiles', nextPool);
    });
  };

  const handleCreateWinner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const trimmedMask = newMaskedName.trim();
      const formattedMask = trimmedMask
        ? formatWinnerName(trimmedMask, activeNameFormat)
        : undefined;

      await addWinner({
        tier: newTier,
        prize_valuation_usd: Math.max(1, Number(newPrizeUsd) || 100),
        prize_title: newPrizeTitle.trim() || undefined,
        selection_mode: addMode === 'custom' ? 'targeted' : addMode,
        masked_name: formattedMask,
        first_name: newFirstName.trim() || undefined,
        winning_ticket_serial:
          addMode === 'custom' ? newTicketSerial.trim() || undefined : undefined,
        country_code: newCountryCode.trim() || 'SA',
        winner_avatar_url: newAvatarUrl.trim() || null,
        winner_name_format: activeNameFormat,
        prize_delivered: newPrizeDelivered,
      });
      setIsAddOpen(false);
      setNewMaskedName('');
      setNewFirstName('');
      setNewTicketSerial('');
      setNewPrizeTitle('');
      setNewAvatarUrl('');
      showSuccess(
        isAr
          ? 'تمت إضافة الفائز إلى قائمة آخر 10 فائزين وتحديث الصفحة العامة فوراً!'
          : 'Winner added to the Last 10 Winners list and synced live!'
      );
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّرت إضافة الفائز.' : 'Failed to add winner.');
    }
  };

  const startEditingWinner = (item: ConcludedDrawItem) => {
    setEditingWinner(item);
    setEditMaskedName(item.winner?.masked_name || '');
    setEditFirstName(item.winner?.first_name || '');
    setEditTicketSerial(item.winner?.winning_ticket_serial || '');
    setEditCountryCode(item.winner?.country_code || 'SA');
    setEditAvatarUrl(item.winner?.avatar_url || item.winner?.winner_avatar_url || '');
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
          winner_avatar_url: editAvatarUrl.trim() || null,
          winner_name_format: activeNameFormat,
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
      showError(err, undefined, isAr ? 'تعذر تحديث بيانات الفائز.' : 'Failed to update winner.');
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
      showError(err, undefined, isAr ? 'تعذر حذف الفائز.' : 'Failed to remove winner.');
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
            ? '2. إدارة قائمة آخر 10 فائزين، حسابات الفائزين الافتراضية، ونصوص لوحة الشرف'
            : '2. Last 10 Winners Manager, Non-Real Winner Profiles Pool & Hall of Fame'
        }
        description={
          isAr
            ? 'تحكم كامل في إضافة فائز جديد (مع رفع صورة شخصية آمنة بجميع الصيغ)، تغذية قائمة حسابات الفائزين غير الحقيقيين، واختيار طريقة تنسيق الأسماء مع أمثلة حية.'
            : 'Full control to add/edit winners (with secure all-format avatar upload), feed the Non-Real Winner Profiles Pool, and select the Name Formatting rule with live examples.'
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
                    ? 'يدخل الفائزون تلقائياً عند انتهاء السحب، ويمكنك في أي وقت إضافة فائز جديد، رفع صورته الشخصية، أو تعديل أو حذف أي فائز من القائمة.'
                    : 'Winners enter automatically when draws conclude, and you have full permission to add, upload avatars, edit, or remove any winner at any time.'}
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
                    {isAr ? 'توليد تذكرة فائزة نظامية (#KNZ-26) / مستخدم غير حقيقي' : 'Auto-Generate Standard Winner Ticket (#KNZ-26) / Non-Real User'}
                  </button>
                </div>

                {/* Quick Pick from Non-Real Profiles Pool + Avatar Upload */}
                <div className="p-3.5 rounded-xl bg-surface border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {resolveAvatarUrl(newAvatarUrl) ? (
                      <AppImage
                        src={resolveAvatarUrl(newAvatarUrl)}
                        alt="New Winner Avatar"
                        className="w-11 h-11 rounded-full object-cover border border-primary/40 bg-surface-elevated shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-surface-elevated border border-border-subtle flex items-center justify-center text-xs font-black text-primary shrink-0">
                        {(newMaskedName || 'K').trim().charAt(0)}
                      </div>
                    )}
                    <div>
                      <span className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>
                          {isAr
                            ? 'صورة الفائز الشخصية واختيار حساب من القائمة الافتراضية'
                            : 'Winner Profile Image & Non-Real Pool Quick-Pick'}
                        </span>
                      </span>
                      <span className="text-[11px] text-content-secondary block">
                        {isAr
                          ? 'يدعم جميع صيغ الصور (SVG, PNG, JPG, WEBP, GIF, AVIF, BMP, ICO, TIFF, HEIC) مع حماية ضد البرمجيات الخبيثة.'
                          : 'Supports all image extensions (SVG, PNG, JPG, WEBP, GIF, AVIF, BMP, ICO, TIFF, HEIC) with anti-malware protection.'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={isAr ? 'اختر حساباً غير حقيقي' : 'Pick non-real profile'}
                      defaultValue=""
                      onChange={(e) => {
                        const found = virtualProfilesPool.find((p) => p.id === e.target.value);
                        if (found) handlePickFromPoolForNewWinner(found);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-subtle text-xs font-semibold text-content-primary"
                    >
                      <option value="">
                        {isAr ? '— اختر اسماً ودولة من القائمة —' : '— Pick Name & Country from Pool —'}
                      </option>
                      {virtualProfilesPool.map((p) => (
                        <option key={p.id} value={p.id}>
                          {countryCodeToFlagEmoji(p.governorate)} {p.name} ({formatWinnerName(p.name, activeNameFormat)})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        if (virtualProfilesPool.length > 0) {
                          const rnd =
                            virtualProfilesPool[
                              Math.floor(Math.random() * virtualProfilesPool.length)
                            ];
                          handlePickFromPoolForNewWinner(rnd);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-secondary border border-border-subtle text-xs font-bold text-primary cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>{isAr ? 'اختيار عشوائي' : 'Auto-Pick'}</span>
                    </button>

                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold cursor-pointer">
                      {isUploadingNewAvatar ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{isAr ? 'رفع صورة الفائز' : 'Upload Avatar'}</span>
                      <input
                        type="file"
                        accept="image/*,.svg,.png,.jpg,.jpeg,.jfif,.webp,.gif,.avif,.bmp,.ico,.tif,.tiff,.heic,.heif"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) {
                            handleUploadAvatarHelper(f, setIsUploadingNewAvatar, setNewAvatarUrl);
                          }
                        }}
                        className="hidden"
                      />
                    </label>

                    {newAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setNewAvatarUrl('')}
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 cursor-pointer"
                        title={isAr ? 'حذف الصورة' : 'Remove Avatar'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <AdminAnimatedContent
                  activeKey={addMode}
                  orderedKeys={['custom', 'random_real', 'admin_reserve']}
                  isAr={isAr}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(addMode === 'custom' || addMode === 'admin_reserve') && (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-content-secondary mb-1">
                            {isAr
                              ? 'اسم الفائز (اكتب الاسم أو اتركه ليُولد تلقائياً من القائمة)'
                              : 'Winner Name (Type or leave blank for auto-pool)'}
                          </label>
                          <input
                            type="text"
                            required={addMode === 'custom'}
                            value={newMaskedName}
                            onChange={(e) => setNewMaskedName(e.target.value)}
                            placeholder={
                              isAr
                                ? `مثال: ${formatWinnerName('أحمد محمد علي', activeNameFormat)}`
                                : `e.g. ${formatWinnerName('Ahmed Mohammed Ali', activeNameFormat)}`
                            }
                            data-testid="input-winner-masked-name"
                            className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                          />
                          {newMaskedName.trim() && (
                            <span className="text-[10px] text-primary font-bold block mt-1">
                              {isAr ? 'سيظهر للجمهور باسم: ' : 'Public display: '}
                              <bdi>{formatWinnerName(newMaskedName, activeNameFormat)}</bdi>
                            </span>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-content-secondary mb-1">
                            {isAr ? 'الاسم الأول (لبطاقة الصفحة الرئيسية)' : 'First Name (Home Card)'}
                          </label>
                          <input
                            type="text"
                            value={newFirstName}
                            onChange={(e) => setNewFirstName(e.target.value)}
                            placeholder={isAr ? 'مثال: أحمد' : 'e.g. Ahmed'}
                            className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                          />
                        </div>

                        {addMode === 'custom' && (
                          <div>
                            <label className="block text-xs font-semibold text-content-secondary mb-1">
                              {isAr
                                ? 'رقم التذكرة الفائزة (#KNZ-26-XXXX-YYYY)'
                                : 'Winning Ticket Serial (#KNZ-26-XXXX-YYYY)'}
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
                        )}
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
                        {isAr ? 'الدولة / رمز الدولة (Country Code)' : 'Country Code (ISO-2)'}
                      </label>
                      <select
                        value={newCountryCode}
                        onChange={(e) => setNewCountryCode(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                      >
                        {ARAB_COUNTRY_OPTIONS.map((c) => (
                          <option key={c.code} value={c.code}>
                            {countryCodeToFlagEmoji(c.code)} {isAr ? c.label_ar : c.label_en}
                          </option>
                        ))}
                      </select>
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
                      ? `تعديل بيانات وصورة الفائز (#${editingWinner.id})`
                      : `Edit Winner Details & Avatar (#${editingWinner.id})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingWinner(null)}
                    className="p-1 text-content-muted hover:text-content-primary cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Edit Winner Avatar Upload Bar */}
                <div className="p-3 rounded-xl bg-surface border border-border-subtle flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {resolveAvatarUrl(editAvatarUrl) ? (
                      <AppImage
                        src={resolveAvatarUrl(editAvatarUrl)}
                        alt={editMaskedName}
                        className="w-11 h-11 rounded-full object-cover border border-primary/40 bg-surface-elevated shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-surface-elevated border border-border-subtle flex items-center justify-center text-xs font-black text-primary shrink-0">
                        {(editMaskedName || 'K').trim().charAt(0)}
                      </div>
                    )}
                    <div>
                      <span className="text-xs font-bold text-content-primary block">
                        {isAr ? 'الصورة الشخصية للفائز' : 'Winner Profile Image (Avatar)'}
                      </span>
                      <span className="text-[11px] text-content-secondary block">
                        {isAr
                          ? 'جميع صيغ الصور مدعومة (SVG, PNG, JPG, WEBP, GIF, AVIF, BMP, ICO, TIFF, HEIC).'
                          : 'All image formats supported (SVG, PNG, JPG, WEBP, GIF, AVIF, BMP, ICO, TIFF, HEIC).'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold cursor-pointer">
                      {isUploadingEditAvatar ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{isAr ? 'تغيير الصورة' : 'Upload Image'}</span>
                      <input
                        type="file"
                        accept="image/*,.svg,.png,.jpg,.jpeg,.jfif,.webp,.gif,.avif,.bmp,.ico,.tif,.tiff,.heic,.heif"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) {
                            handleUploadAvatarHelper(f, setIsUploadingEditAvatar, setEditAvatarUrl);
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    {editAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setEditAvatarUrl('')}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 text-rose-500 text-xs font-bold cursor-pointer"
                      >
                        {isAr ? 'حذف' : 'Remove'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-content-secondary">
                        {isAr ? 'اسم الفائز المعروض' : 'Winner Display Name'}
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setEditMaskedName(formatWinnerName(editMaskedName, activeNameFormat))
                        }
                        className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                      >
                        {isAr ? 'تطبيق التنسيق' : 'Apply Format'}
                      </button>
                    </div>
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
                        {isAr ? 'الفائز والصورة' : 'Winner & Avatar'}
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
                    {winners.slice(0, 10).map((item, idx) => {
                      const rowAvatar = resolveAvatarUrl(
                        item.winner?.avatar_url || item.winner?.winner_avatar_url
                      );
                      return (
                        <tr key={item.id} data-testid={`admin-winner-row-${idx + 1}`}>
                          <td className="py-2.5 px-3 font-bold text-content-muted">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-bold text-content-primary">
                            <div className="inline-flex items-center gap-2.5">
                              {rowAvatar ? (
                                <AppImage
                                  src={rowAvatar}
                                  alt={item.winner?.masked_name || 'Winner'}
                                  className="w-8 h-8 rounded-full object-cover border border-border-subtle bg-surface shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-surface-elevated border border-border-subtle flex items-center justify-center text-[11px] font-black text-primary shrink-0">
                                  {(item.winner?.masked_name || 'K').trim().charAt(0)}
                                </div>
                              )}
                              <div>
                                <bdi>{item.winner?.masked_name}</bdi>
                                {item.winner?.country_code ? (
                                  <span className="ms-1.5 text-[10px] font-mono text-content-muted">
                                    {countryCodeToFlagEmoji(item.winner.country_code)} ({item.winner.country_code})
                                  </span>
                                ) : null}
                              </div>
                            </div>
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
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* =================================================================
              PART 1.5: NON-REAL WINNER PROFILES POOL & NAME FORMATTING STUDIO
             ================================================================= */}
          <div
            data-testid="non-real-winner-profiles-studio"
            className="p-6 rounded-2xl bg-surface border-2 border-primary/30 space-y-5 shadow-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-content-primary flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  <span>
                    {isAr
                      ? 'استوديو حسابات الفائزين غير الحقيقيين وطريقة تنسيق الأسماء (مع أمثلة حية)'
                      : 'Non-Real Winner Profiles Pool & Name Formatting Studio (with Live Examples)'}
                  </span>
                </h2>
                <p className="text-xs text-content-secondary mt-0.5">
                  {isAr
                    ? 'غذِّ التطبيق بأسماء ودول وصور الفائزين غير الحقيقيين ليتم الاختيار منهم تلقائياً أو يدوياً عند عدم اختيار مستخدمين حقيقيين، وحدد كيف يظهر الاسم للجمهور.'
                    : 'Feed the app non-real winner names, countries, and avatars for automatic or manual selection when real users are unselected, and choose how names are formatted.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={isUpdating}
                data-testid="save-pool-and-format-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                {isUpdating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>
                  {isAr
                    ? 'حفظ قائمة الفائزين غير الحقيقيين والتنسيق'
                    : 'Save Non-Real Pool & Formatting'}
                </span>
              </button>
            </div>

            {/* A. Name Formatting Selector with Live Visual Examples */}
            <div className="space-y-3" data-testid="hall-of-fame-name-format-section">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    {isAr
                      ? '1. اختر طريقة تنسيق وإظهار اسم الفائز (شاهد الأمثلة الحية لكل خيار):'
                      : '1. Select Winner Name Formatting Rule (See Live Examples for Each Option):'}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-content-secondary">
                    {isAr ? 'جرّب كتابة أي اسم للمعاينة:' : 'Test any name live:'}
                  </span>
                  <input
                    type="text"
                    value={liveSampleInput}
                    onChange={(e) => setLiveSampleInput(e.target.value)}
                    data-testid="live-format-sample-input"
                    className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-xs font-bold text-content-primary w-44"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {WINNER_NAME_FORMAT_OPTIONS.map((opt) => {
                  const isSelected = activeNameFormat === opt.value;
                  const liveOutput = formatWinnerName(
                    liveSampleInput || (isAr ? opt.example_input_ar : opt.example_input_en),
                    opt.value
                  );
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleChange('winner_name_format', opt.value)}
                      data-testid={`hof-format-option-${opt.value}`}
                      className={`p-3 rounded-xl border text-start transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        isSelected
                          ? 'border-primary bg-surface-elevated text-content-primary ring-2 ring-primary/25'
                          : 'border-border-subtle bg-surface-elevated/40 text-content-secondary hover:text-content-primary'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-extrabold text-content-primary block">
                          {isAr ? opt.title_ar : opt.title_en}
                        </span>
                        <span className="text-[10px] text-content-secondary block mt-0.5 leading-snug">
                          {isAr ? opt.desc_ar : opt.desc_en}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-border-subtle space-y-1">
                        <div className="text-[10px] text-content-secondary flex items-center justify-between gap-1">
                          <span>{isAr ? 'مثال عربي:' : 'AR:'}</span>
                          <bdi className="font-extrabold text-primary">{opt.example_output_ar}</bdi>
                        </div>
                        <div
                          className="text-[10px] text-content-secondary flex items-center justify-between gap-1"
                          dir="ltr"
                        >
                          <span>EN:</span>
                          <bdi className="font-bold text-content-primary">{opt.example_output_en}</bdi>
                        </div>
                        <div className="mt-1 px-2 py-1 rounded-lg bg-surface border border-border-subtle text-[11px] font-black text-primary text-center">
                          <bdi>{liveOutput}</bdi>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* B. Feed Non-Real Winner Profile Form */}
            <div className="p-4 rounded-xl bg-surface-elevated border border-border-subtle space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-content-primary">
                  {isAr
                    ? `2. إضافة حساب فائز غير حقيقي إلى القائمة (${virtualProfilesPool.length})`
                    : `2. Feed a Non-Real Winner Profile into the Pool (${virtualProfilesPool.length})`}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    handleChange('virtual_winner_profiles', DEFAULT_VIRTUAL_WINNER_PROFILES)
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-content-secondary hover:text-primary cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isAr ? 'استعادة القائمة الافتراضية' : 'Restore Default Pool'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                    {isAr
                      ? 'الاسم الكامل للمستخدم غير الحقيقي (مثال: أحمد محمد الشمري)'
                      : 'Non-Real User Full Name (e.g. Ahmed Mohammed Ali)'}
                  </label>
                  <input
                    type="text"
                    value={poolDraftName}
                    onChange={(e) => setPoolDraftName(e.target.value)}
                    placeholder={isAr ? 'أحمد محمد الشمري' : 'Ahmed Mohammed Ali'}
                    data-testid="input-pool-winner-name"
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                  />
                  {poolDraftName.trim() && (
                    <span className="text-[10px] font-bold text-primary block mt-1">
                      {isAr ? 'الشكل المنسق: ' : 'Formatted output: '}
                      <bdi>{formatWinnerName(poolDraftName, activeNameFormat)}</bdi>
                    </span>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                    {isAr ? 'الدولة / العلم' : 'Country / Flag'}
                  </label>
                  <select
                    value={poolDraftCountry}
                    onChange={(e) => setPoolDraftCountry(e.target.value)}
                    data-testid="select-pool-winner-country"
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-content-primary"
                  >
                    {ARAB_COUNTRY_OPTIONS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {countryCodeToFlagEmoji(c.code)} {isAr ? c.label_ar : c.label_en}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                    {isAr ? 'الصورة الشخصية (اختياري)' : 'Profile Image (Optional)'}
                  </label>
                  <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-border-subtle hover:border-primary text-xs font-bold text-content-primary cursor-pointer">
                    {isUploadingPoolAvatar ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-primary" />
                    )}
                    <span className="truncate">
                      {poolDraftAvatar
                        ? isAr
                          ? 'تم رفع الصورة ✓'
                          : 'Uploaded ✓'
                        : isAr
                          ? 'رفع صورة'
                          : 'Upload Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.svg,.png,.jpg,.jpeg,.jfif,.webp,.gif,.avif,.bmp,.ico,.tif,.tiff,.heic,.heif"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) {
                          handleUploadAvatarHelper(
                            f,
                            setIsUploadingPoolAvatar,
                            setPoolDraftAvatar
                          );
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleAddProfileToPool}
                    disabled={!poolDraftName.trim()}
                    data-testid="add-pool-profile-btn"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? 'إضافة للقائمة' : 'Add to Pool'}</span>
                  </button>
                </div>
              </div>

              {/* Pool Profiles Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
                {virtualProfilesPool.map((profile) => {
                  const avatarSrc = resolveAvatarUrl(profile.avatar_url);
                  const formatted = formatWinnerName(profile.name, activeNameFormat);
                  return (
                    <div
                      key={profile.id}
                      data-testid={`virtual-profile-card-${profile.id}`}
                      className="p-3 rounded-xl bg-surface border border-border-subtle flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <label
                          title={isAr ? 'اضغط لرفع أو تغيير صورة هذا الحساب' : 'Click to upload avatar'}
                          className="relative cursor-pointer shrink-0 group"
                        >
                          {avatarSrc ? (
                            <AppImage
                              src={avatarSrc}
                              alt={profile.name}
                              className="w-9 h-9 rounded-full object-cover border border-border-subtle bg-surface-elevated"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-surface-elevated border border-border-subtle flex items-center justify-center text-xs font-black text-primary">
                              {profile.name.trim().charAt(0) || 'K'}
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*,.svg,.png,.jpg,.jpeg,.jfif,.webp,.gif,.avif,.bmp,.ico,.tif,.tiff,.heic,.heif"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (f) handleUpdatePoolItemAvatar(profile.id, f);
                            }}
                            className="hidden"
                          />
                        </label>

                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-content-primary truncate flex items-center gap-1">
                            <span>{countryCodeToFlagEmoji(profile.governorate)}</span>
                            <bdi className="truncate">{formatted}</bdi>
                          </div>
                          <div className="text-[10px] text-content-secondary truncate">
                            {isAr ? 'الأصل: ' : 'Raw: '}
                            <bdi>{profile.name}</bdi> ({profile.governorate})
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveProfileFromPool(profile.id)}
                        data-testid={`remove-pool-profile-${profile.id}`}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 shrink-0 cursor-pointer"
                        title={isAr ? 'حذف من القائمة' : 'Remove from pool'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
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

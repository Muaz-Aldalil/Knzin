'use client';

import React, { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { DrawWinnerRecord } from '@/types/admin';
import { SetWinnerPayload } from '@/hooks/admin/useAdminDraws';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { useAdminFeedback } from './AdminFeedbackContext';
import { getUserErrorMessage } from '@/lib/user-error';
import { uploadAdminImage, validateLocalImageContentAsync } from '@/lib/api/media';
import { resolveAvatarUrl } from '@/lib/api/profile';
import { AppImage } from '@/components/ui/AppImage';
import { countryCodeToFlagEmoji } from '@/components/layout/ActivityTicker';
import { WinnerNameFormatSelector } from './WinnerNameFormatSelector';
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
  Edit3,
  Crosshair,
  Shuffle,
  Sparkles,
  Timer,
  Upload,
  Trash2,
  ShieldCheck,
  UserCheck,
  Eye,
} from 'lucide-react';

const TIMEOUT_PRESETS = [8, 12, 15, 20] as const;
const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function generateStandardTicketSerial(): string {
  const pickBlock = () => {
    let out = '';
    for (let i = 0; i < 4; i++) {
      out += CROCKFORD_ALPHABET[Math.floor(Math.random() * CROCKFORD_ALPHABET.length)];
    }
    return out;
  };
  return `#KNZ-26-${pickBlock()}-${pickBlock()}`;
}

interface WinnerMetadataFormProps {
  winner: DrawWinnerRecord | null | undefined;
  isCompleted: boolean;
  onSetWinner: (payload: SetWinnerPayload) => Promise<any>;
}

export function WinnerMetadataForm({ winner, isCompleted: _isCompleted, onSetWinner }: WinnerMetadataFormProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();
  const { data: cmsData } = useSiteWideCms();
  void _isCompleted;

  const drawContentCms = cmsData?.sections?.draw_content;
  const virtualPool: VirtualWinnerProfile[] =
    Array.isArray(drawContentCms?.virtual_winner_profiles) &&
    drawContentCms.virtual_winner_profiles.length > 0
      ? drawContentCms.virtual_winner_profiles
      : DEFAULT_VIRTUAL_WINNER_PROFILES;

  const cmsDefaultFormat: WinnerNameFormatMode = isValidWinnerNameFormat(
    drawContentCms?.winner_name_format
  )
    ? drawContentCms.winner_name_format
    : 'first_and_starred_rest';

  const [isEditing, setIsEditing] = useState(!winner);
  const [selectionMode, setSelectionMode] = useState<'targeted' | 'random_real'>(
    winner?.selection_mode === 'random_real' ? 'random_real' : 'targeted'
  );
  const [targetTicketSerial, setTargetTicketSerial] = useState(winner?.winning_ticket_serial || '');
  const [pickFromAdminReserve, setPickFromAdminReserve] = useState(false);
  const [rawSourceName, setRawSourceName] = useState(winner?.winner_masked_name || '');
  const [maskedName, setMaskedName] = useState(winner?.winner_masked_name || '');
  const [nameFormatMode, setNameFormatMode] = useState<WinnerNameFormatMode>(cmsDefaultFormat);
  const [governorate, setGovernorate] = useState(winner?.winner_governorate || '');
  const [winnerAvatarUrl, setWinnerAvatarUrl] = useState(
    winner?.winner_avatar_url || winner?.avatar_url || ''
  );
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [prizeDelivered, setPrizeDelivered] = useState<boolean>(winner?.prize_delivered || false);
  const [streamRecordingUrl, setStreamRecordingUrl] = useState(winner?.stream_recording_url || '');
  const [beltSpinSeconds, setBeltSpinSeconds] = useState<number>(
    winner?.belt_spin_seconds ?? 12
  );
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isValidWinnerNameFormat(drawContentCms?.winner_name_format)) {
      setNameFormatMode(drawContentCms.winner_name_format);
    }
  }, [drawContentCms?.winner_name_format]);

  const applyProfileFromPool = (profile: VirtualWinnerProfile) => {
    setRawSourceName(profile.name);
    setMaskedName(formatWinnerName(profile.name, nameFormatMode));
    setGovernorate(profile.governorate || 'SA');
    if (profile.avatar_url) {
      setWinnerAvatarUrl(profile.avatar_url);
    }
  };

  const handlePickReadyTicket = () => {
    const formattedSerial = generateStandardTicketSerial();
    setSelectionMode('targeted');
    setTargetTicketSerial(formattedSerial);
    setPickFromAdminReserve(false);

    if (virtualPool.length > 0 && !maskedName.trim()) {
      const randomProfile = virtualPool[Math.floor(Math.random() * virtualPool.length)];
      applyProfileFromPool(randomProfile);
    }
  };

  const handlePickRandomVirtualProfile = () => {
    if (virtualPool.length === 0) return;
    const randomProfile = virtualPool[Math.floor(Math.random() * virtualPool.length)];
    applyProfileFromPool(randomProfile);
  };

  const handleSelectFormatMode = (mode: WinnerNameFormatMode) => {
    setNameFormatMode(mode);
    const source = rawSourceName.trim() || maskedName.trim();
    if (source && !source.includes('*')) {
      setMaskedName(formatWinnerName(source, mode));
    } else if (rawSourceName.trim()) {
      setMaskedName(formatWinnerName(rawSourceName.trim(), mode));
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setStatusMsg(null);
    const validation = await validateLocalImageContentAsync(file, isAr);
    if (!validation.valid) {
      const msg =
        validation.error ||
        (isAr ? 'ملف الصورة غير صالح أو محظور أمنياً.' : 'Invalid or blocked image file.');
      setStatusMsg({ type: 'error', text: msg });
      showError(msg);
      return;
    }

    try {
      setIsUploadingAvatar(true);
      const res = await uploadAdminImage(file, 'avatars');
      const uploadedUrl = res.relative_url || res.url;
      setWinnerAvatarUrl(uploadedUrl);
      const okMsg = isAr
        ? 'تم فحص ورفع الصورة الشخصية للفائز بنجاح.'
        : 'Winner profile image scanned and uploaded securely.';
      setStatusMsg({ type: 'success', text: okMsg });
      showSuccess(okMsg);
    } catch (err: any) {
      const errText = getUserErrorMessage(
        err,
        locale,
        'تعذّر رفع صورة الفائز. تأكد من أن الملف صورة صالحة وآمنة.',
        'Failed to upload winner avatar. Ensure the file is a valid, safe image.',
        'upload'
      );
      setStatusMsg({ type: 'error', text: errText });
      showError(err);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const clampedSpinSec = Math.max(3, Math.min(120, Number(beltSpinSeconds) || 12));
    const effectiveName = maskedName.trim()
      ? formatWinnerName(maskedName.trim(), nameFormatMode)
      : undefined;

    try {
      setIsLoading(true);
      await onSetWinner({
        selection_mode: selectionMode,
        target_ticket_serial: selectionMode === 'targeted' && targetTicketSerial.trim() ? targetTicketSerial.trim() : undefined,
        pick_from_admin_reserve: selectionMode === 'targeted' ? pickFromAdminReserve : false,
        winner_masked_name: effectiveName,
        winner_governorate: governorate.trim() || undefined,
        winner_avatar_url: winnerAvatarUrl.trim() || null,
        winner_name_format: nameFormatMode,
        prize_delivered: prizeDelivered,
        stream_recording_url: streamRecordingUrl.trim() || undefined,
        belt_spin_seconds: clampedSpinSec,
      });
      const msg = _isCompleted
        ? isAr
          ? 'تم اعتماد وتحديث بيانات الفائز بالسحب بنجاح.'
          : 'Draw winner assigned and metadata updated successfully.'
        : isAr
          ? 'تم حفظ وتثبيت التذكرة الفائزة للسحب بنجاح (ستبقى مخفية عن المستخدمين وشريط الأخبار حتى ينتهي السحب).'
          : 'Winning ticket preselected and locked for this draw (hidden from users and the News Belt until the draw finishes).';
      setStatusMsg({
        type: 'success',
        text: msg,
      });
      showSuccess(msg);
      setIsEditing(false);
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: getUserErrorMessage(err, locale, 'تعذّر تحديث بيانات الفائز حالياً. يرجى المحاولة مرة أخرى.', 'Failed to update winner metadata. Please try again.', 'save'),
      });
      showError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const resolvedSavedAvatar = resolveAvatarUrl(winner?.winner_avatar_url || winner?.avatar_url);
  const resolvedDraftAvatar = resolveAvatarUrl(winnerAvatarUrl);
  const liveFormattedPreview = formatWinnerName(
    maskedName.trim() || (isAr ? 'أحمد محمد علي' : 'Ahmed Mohammed Ali'),
    nameFormatMode
  );

  return (
    <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-4" data-testid="winner-metadata-panel">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>{isAr ? 'تحديد التذكرة الفائزة بالسحب وبيانات الفائز' : 'Draw Winner Ticket & Display Metadata'}</span>
          </h3>
          <p className="text-xs text-content-secondary mt-0.5">
            {isAr
              ? 'يمكنك اختيار أو توليد أي تذكرة بصيغة التذاكر القياسية (#KNZ-26-XXXX-YYYY)، رفع صورة شخصية آمنة للفائز، وتنسيق الاسم مع أمثلة حية.'
              : 'Pick or generate any standard ticket (#KNZ-26-XXXX-YYYY), upload a secure winner avatar, and format the winner name with live examples.'}
          </p>
        </div>

        {winner && !isEditing && (
          <button
            type="button"
            onClick={() => {
              setSelectionMode(winner.selection_mode === 'random_real' ? 'random_real' : 'targeted');
              setTargetTicketSerial(winner.winning_ticket_serial || '');
              setPickFromAdminReserve(false);
              setRawSourceName(winner.winner_masked_name || '');
              setMaskedName(winner.winner_masked_name || '');
              setGovernorate(winner.winner_governorate || '');
              setWinnerAvatarUrl(winner.winner_avatar_url || winner.avatar_url || '');
              setPrizeDelivered(winner.prize_delivered || false);
              setStreamRecordingUrl(winner.stream_recording_url || '');
              setBeltSpinSeconds(winner.belt_spin_seconds ?? 12);
              setIsEditing(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-semibold text-content-primary transition-colors self-start sm:self-auto cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-primary" />
            <span>{isAr ? 'تغيير التذكرة الفائزة / تعديل البيانات' : 'Change Winning Ticket / Edit'}</span>
          </button>
        )}
      </div>

      {statusMsg && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold border border-border-subtle bg-surface-elevated flex items-center gap-2 ${
            statusMsg.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          <span>{statusMsg.text}</span>
        </div>
      )}

      {winner && (
        <div className="p-4 rounded-xl bg-surface-elevated/60 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3 text-xs items-center">
          <div>
            <span className="text-content-secondary block">{isAr ? 'رقم التذكرة الرابحة:' : 'Winning Ticket Serial:'}</span>
            <span className="font-mono font-bold text-primary text-sm" dir="ltr">{winner.winning_ticket_serial}</span>
          </div>
          <div>
            <span className="text-content-secondary block">{isAr ? 'طريقة الاختيار:' : 'Selection Mode:'}</span>
            <span className={`font-bold ${winner.selection_mode === 'random_real' ? 'text-emerald-400' : 'text-primary'}`}>
              {winner.selection_mode === 'random_real'
                ? isAr
                  ? 'عشوائي تلقائي'
                  : 'Auto Random'
                : isAr
                  ? 'تذكرة محددة'
                  : 'Selected Ticket'}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            {resolvedSavedAvatar ? (
              <AppImage
                src={resolvedSavedAvatar}
                alt={winner.winner_masked_name || 'Winner'}
                className="w-9 h-9 rounded-full object-cover border border-border-subtle bg-surface shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-surface border border-border-subtle flex items-center justify-center font-black text-primary text-xs shrink-0">
                {(winner.winner_masked_name || 'K').trim().charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <span className="text-content-secondary block">{isAr ? 'اسم الفائز (للجمهور):' : 'Winner Name:'}</span>
              <bdi className="font-bold text-content-primary truncate block">{winner.winner_masked_name || '—'}</bdi>
            </div>
          </div>
          <div>
            <span className="text-content-secondary block">{isAr ? 'المحافظة / الدولة:' : 'Governorate / Region:'}</span>
            <span className="font-semibold text-content-primary">
              {countryCodeToFlagEmoji(winner.winner_governorate)} {winner.winner_governorate || '—'}
            </span>
          </div>
          <div>
            <span className="text-content-secondary block">{isAr ? 'مدة دوران الشريط:' : 'Belt Spin Timeout:'}</span>
            <span className="font-mono font-bold text-amber-500 dark:text-amber-400">
              <bdi dir="ltr">{winner.belt_spin_seconds ?? 12}s</bdi>
            </span>
          </div>
          <div>
            <span className="text-content-secondary block">{isAr ? 'حالة استلام الجائزة:' : 'Prize Delivery:'}</span>
            <span className={`font-bold ${winner.prize_delivered ? 'text-emerald-400' : 'text-amber-400'}`}>
              {winner.prize_delivered ? (isAr ? 'تم التسليم' : 'Delivered') : (isAr ? 'قيد الانتظار' : 'Pending')}
            </span>
          </div>
        </div>
      )}

      {isEditing && (
        <form onSubmit={handleUpdate} className="pt-3 border-t border-border-subtle space-y-4">
          {/* Selection Mode Switcher */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-content-primary block">
              {isAr ? 'طريقة اختيار التذكرة الفائزة:' : 'Winner Ticket Selection Method:'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectionMode('targeted')}
                data-testid="mode-targeted-btn"
                className={`p-3 rounded-xl border text-start transition-all cursor-pointer flex items-start gap-2.5 ${
                  selectionMode === 'targeted'
                    ? 'border-primary bg-surface-elevated text-content-primary shadow-2xs'
                    : 'border-border-subtle bg-surface-elevated/40 text-content-secondary hover:text-content-primary'
                }`}
              >
                <Crosshair className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold block">
                    {isAr ? 'اختيار أو إدخال تذكرة محددة (أو مستخدم افتراضي)' : 'Select Specific Ticket (or Non-Real Profile)'}
                  </span>
                  <span className="text-[11px] text-content-secondary block mt-0.5">
                    {isAr
                      ? 'أدخل رقم التذكرة أو اختر تذكرة جاهزة بضغطة واحدة (#KNZ-26-XXXX-YYYY) مع إمكانية اختيار حساب من قائمة الفائزين غير الحقيقيين.'
                      : 'Enter any ticket serial or 1-click pick a standard ticket (#KNZ-26-XXXX-YYYY) and assign a non-real winner profile.'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectionMode('random_real');
                  setPickFromAdminReserve(false);
                }}
                data-testid="mode-random-btn"
                className={`p-3 rounded-xl border text-start transition-all cursor-pointer flex items-start gap-2.5 ${
                  selectionMode === 'random_real'
                    ? 'border-primary bg-surface-elevated text-content-primary shadow-2xs'
                    : 'border-border-subtle bg-surface-elevated/40 text-content-secondary hover:text-content-primary'
                }`}
              >
                <Shuffle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold block">
                    {isAr ? 'سحب عشوائي تلقائي من المشتركين الحقيقيين' : 'Auto Random Real Learner Ticket'}
                  </span>
                  <span className="text-[11px] text-content-secondary block mt-0.5">
                    {isAr
                      ? 'اختيار عشوائي آلي من تذاكر المشتركين المسجلة في قاعدة البيانات مع إمكانية رفع صورة للفائز.'
                      : 'Automatically picks a random active learner ticket from the database with optional avatar upload.'}
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Targeted Ticket Serial Input + 1-Click Standard Ticket Button */}
          {selectionMode === 'targeted' && (
            <div className="p-4 rounded-xl bg-surface-elevated/50 border border-border-subtle space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-bold text-content-primary">
                  {isAr
                    ? 'رقم التذكرة الفائزة (#KNZ-26-XXXX-YYYY):'
                    : 'Winning Ticket Serial (#KNZ-26-XXXX-YYYY):'}
                </label>
                <button
                  type="button"
                  onClick={handlePickReadyTicket}
                  data-testid="pick-admin-reserve-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? 'اختيار تذكرة جاهزة بضغطة واحدة (#KNZ-26)'
                      : '1-Click Pick Standard Ticket (#KNZ-26)'}
                  </span>
                </button>
              </div>
              <input
                type="text"
                value={targetTicketSerial}
                onChange={(e) => {
                  setTargetTicketSerial(e.target.value);
                  setPickFromAdminReserve(false);
                }}
                placeholder="#KNZ-26-8F4A-92C1"
                dir="ltr"
                data-testid="input-target-ticket-serial"
                className="w-full px-3.5 py-2 rounded-lg bg-surface-card border border-border-subtle text-xs font-mono font-bold text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>
          )}

          {/* Secure Winner Profile Image (Avatar) Upload + Quick Pick from Non-Real Profiles Pool */}
          <div className="p-4 rounded-xl bg-surface-elevated/50 border border-border-subtle space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {resolvedDraftAvatar ? (
                  <AppImage
                    src={resolvedDraftAvatar}
                    alt="Winner Avatar Preview"
                    data-testid="winner-avatar-preview"
                    className="w-12 h-12 rounded-full object-cover border-2 border-primary/40 bg-surface-card shrink-0"
                  />
                ) : (
                  <div
                    data-testid="winner-avatar-placeholder"
                    className="w-12 h-12 rounded-full bg-surface-card border border-border-subtle flex items-center justify-center text-sm font-black text-primary shrink-0"
                  >
                    {(maskedName || 'K').trim().charAt(0)}
                  </div>
                )}

                <div>
                  <span className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      {isAr
                        ? 'الصورة الشخصية للفائز (تظهر في قائمة آخر 10 فائزين)'
                        : 'Winner Profile Image / Avatar (Shown in Last 10 Winners)'}
                    </span>
                  </span>
                  <span className="text-[11px] text-content-secondary block mt-0.5">
                    {isAr
                      ? 'يدعم جميع صيغ الصور (SVG, PNG, JPG, JPEG, WEBP, GIF, AVIF, BMP, ICO, TIFF, HEIC) مع فحص أمني ضد البرمجيات الخبيثة.'
                      : 'Supports all image extensions (SVG, PNG, JPG, JPEG, WEBP, GIF, AVIF, BMP, ICO, TIFF, HEIC) with anti-malware scanning.'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label
                  data-testid="upload-winner-avatar-label"
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold transition-colors cursor-pointer ${
                    isUploadingAvatar ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {isUploadingAvatar ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isUploadingAvatar
                      ? isAr
                        ? 'جاري الفحص والرفع...'
                        : 'Scanning & Uploading...'
                      : isAr
                        ? 'رفع صورة الفائز'
                        : 'Upload Winner Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.svg,.png,.jpg,.jpeg,.jfif,.webp,.gif,.avif,.bmp,.ico,.tif,.tiff,.heic,.heif"
                    onChange={handleAvatarUpload}
                    disabled={isUploadingAvatar}
                    data-testid="upload-winner-avatar-input"
                    className="hidden"
                  />
                </label>

                {winnerAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => setWinnerAvatarUrl('')}
                    data-testid="clear-winner-avatar-btn"
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-border-subtle bg-surface-card text-rose-500 hover:bg-rose-500/10 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حذف' : 'Remove'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick-Pick from Admin Non-Real Winner Profiles Pool */}
            {virtualPool.length > 0 && (
              <div className="pt-2.5 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-content-primary">
                  <UserCheck className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    {isAr
                      ? 'اختيار سريع من قائمة الفائزين غير الحقيقيين (المُغذّاة من الإدارة):'
                      : 'Quick-Pick from Admin Non-Real Winner Profiles Pool:'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={isAr ? 'اختر حساباً غير حقيقي' : 'Select a non-real profile'}
                    data-testid="select-virtual-winner-profile"
                    defaultValue=""
                    onChange={(e) => {
                      const chosen = virtualPool.find((p) => p.id === e.target.value);
                      if (chosen) {
                        applyProfileFromPool(chosen);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-surface-card border border-border-subtle text-xs font-semibold text-content-primary focus:border-primary focus:outline-hidden"
                  >
                    <option value="">
                      {isAr ? '— اختر اسماً ودولة جاهزة من القائمة —' : '— Pick a pre-fed Name & Country —'}
                    </option>
                    {virtualPool.map((p) => (
                      <option key={p.id} value={p.id}>
                        {countryCodeToFlagEmoji(p.governorate)} {p.name} ({formatWinnerName(p.name, nameFormatMode)})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handlePickRandomVirtualProfile}
                    data-testid="random-virtual-winner-btn"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-xs font-bold text-primary transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>{isAr ? 'توليد اسم ودولة تلقائياً' : 'Auto-Pick Name & Country'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Winner Name Formatting Selector with Live Visual Examples */}
          <WinnerNameFormatSelector
            value={nameFormatMode}
            onChange={handleSelectFormatMode}
            isAr={isAr}
            livePreviewText={liveFormattedPreview}
          />

          {/* Belt Spin Timeout (sec) Control */}
          <div className="p-4 rounded-xl bg-surface-elevated/50 border border-border-subtle space-y-2.5">
            <label className="text-xs font-bold text-content-primary flex items-center gap-1.5">
              <Timer className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
              <span>{isAr ? 'مدة دوران الشريط (ثانية):' : 'Belt Spin Timeout (sec):'}</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {TIMEOUT_PRESETS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setBeltSpinSeconds(sec)}
                  data-testid={`belt-timeout-preset-${sec}`}
                  className={`min-h-11 px-3.5 py-1.5 rounded-lg text-xs font-mono font-extrabold tabular-nums transition-colors cursor-pointer ${
                    beltSpinSeconds === sec
                      ? 'bg-primary text-white border border-primary'
                      : 'bg-surface-card text-content-secondary border border-border-subtle hover:text-content-primary'
                  }`}
                >
                  <bdi dir="ltr">{sec}s</bdi>
                </button>
              ))}

              <div className="inline-flex items-center gap-1.5 bg-surface-card border border-border-subtle rounded-lg px-2.5 min-h-11">
                <input
                  type="number"
                  min={3}
                  max={120}
                  value={beltSpinSeconds}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isNaN(val)) {
                      setBeltSpinSeconds(Math.max(3, Math.min(120, val)));
                    }
                  }}
                  aria-label={isAr ? 'مدة الدوران المخصصة بالثواني' : 'Custom spin duration in seconds'}
                  data-testid="belt-timeout-custom-input"
                  className="w-16 bg-transparent text-content-primary font-mono font-bold text-xs tabular-nums focus:outline-hidden text-center"
                />
                <span className="text-[11px] font-mono text-content-secondary">sec</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-xs font-bold text-content-primary">
                  {isAr ? 'اسم الفائز (اكتب الاسم الكامل أو المنسق — تلقائي إذا تُرك فارغاً):' : 'Winner Name (Full or Formatted — Auto-filled if blank):'}
                </label>
                {maskedName.trim() && (
                  <button
                    type="button"
                    onClick={() => setMaskedName(formatWinnerName(rawSourceName.trim() || maskedName.trim(), nameFormatMode))}
                    className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    {isAr ? 'تطبيق التنسيق المختار' : 'Apply Selected Format'}
                  </button>
                )}
              </div>
              <input
                type="text"
                value={maskedName}
                onChange={(e) => {
                  const val = e.target.value;
                  setMaskedName(val);
                  if (!val.includes('*')) {
                    setRawSourceName(val);
                  }
                }}
                placeholder={isAr ? 'مثال: أحمد محمد علي -> أحمد م*** ع***' : 'e.g. Ahmed Mohammed Ali -> Ahmed M*** A***'}
                data-testid="input-winner-masked-name"
                className="w-full px-3 py-2 rounded-lg bg-surface-elevated border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-content-primary block mb-1">
                {isAr ? 'المحافظة / الدولة (تلقائي إذا تُرك فارغاً):' : 'Country / Governorate (Auto-filled if blank):'}
              </label>
              <input
                type="text"
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                placeholder={isAr ? 'مثال: SA أو بغداد أو الرياض' : 'e.g. SA, Baghdad, Riyadh'}
                data-testid="input-winner-governorate"
                className="w-full px-3 py-2 rounded-lg bg-surface-elevated border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-content-primary block mb-1">
                {isAr ? 'رابط تسجيل البث المباشر (اختياري):' : 'Stream Recording URL (Optional):'}
              </label>
              <input
                type="url"
                value={streamRecordingUrl}
                onChange={(e) => setStreamRecordingUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg bg-surface-elevated border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="prizeDeliveredCheck"
                checked={prizeDelivered}
                onChange={(e) => setPrizeDelivered(e.target.checked)}
                className="w-4 h-4 rounded-sm accent-primary border-border-subtle text-primary focus:ring-primary cursor-pointer"
              />
              <label htmlFor="prizeDeliveredCheck" className="text-xs font-semibold text-content-primary cursor-pointer">
                {isAr ? 'تم تسليم الجائزة رسمياً للفائز' : 'Prize officially delivered to winner'}
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            {winner && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 rounded-xl border border-border-subtle text-xs text-content-secondary hover:text-content-primary cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading}
              data-testid="save-winner-btn"
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isAr ? 'حفظ واعتماد الفائز' : 'Save & Confirm Winner'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { DrawWinnerRecord } from '@/types/admin';
import { SetWinnerPayload } from '@/hooks/admin/useAdminDraws';
import { useAdminFeedback } from './AdminFeedbackContext';
import { getUserErrorMessage } from '@/lib/user-error';
import { Trophy, Loader2, Edit3, Crosshair, Shuffle, Sparkles, Timer } from 'lucide-react';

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
  void _isCompleted;

  const [isEditing, setIsEditing] = useState(!winner);
  const [selectionMode, setSelectionMode] = useState<'targeted' | 'random_real'>(
    winner?.selection_mode === 'random_real' ? 'random_real' : 'targeted'
  );
  const [targetTicketSerial, setTargetTicketSerial] = useState(winner?.winning_ticket_serial || '');
  const [pickFromAdminReserve, setPickFromAdminReserve] = useState(false);
  const [maskedName, setMaskedName] = useState(winner?.winner_masked_name || '');
  const [governorate, setGovernorate] = useState(winner?.winner_governorate || '');
  const [prizeDelivered, setPrizeDelivered] = useState<boolean>(winner?.prize_delivered || false);
  const [streamRecordingUrl, setStreamRecordingUrl] = useState(winner?.stream_recording_url || '');
  const [beltSpinSeconds, setBeltSpinSeconds] = useState<number>(
    winner?.belt_spin_seconds ?? 12
  );
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handlePickReadyTicket = () => {
    const formattedSerial = generateStandardTicketSerial();
    setSelectionMode('targeted');
    setTargetTicketSerial(formattedSerial);
    setPickFromAdminReserve(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const clampedSpinSec = Math.max(3, Math.min(120, Number(beltSpinSeconds) || 12));
    try {
      setIsLoading(true);
      await onSetWinner({
        selection_mode: selectionMode,
        target_ticket_serial: selectionMode === 'targeted' && targetTicketSerial.trim() ? targetTicketSerial.trim() : undefined,
        pick_from_admin_reserve: selectionMode === 'targeted' ? pickFromAdminReserve : false,
        winner_masked_name: maskedName.trim() || undefined,
        winner_governorate: governorate.trim() || undefined,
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
              ? 'يمكنك اختيار أو توليد أي تذكرة بصيغة التذاكر القياسية (#KNZ-26-XXXX-YYYY) أو السحب العشوائي التلقائي من تذاكر المشتركين.'
              : 'Pick or generate any standard ticket (#KNZ-26-XXXX-YYYY) or trigger Auto Random selection from learner tickets.'}
          </p>
        </div>

        {winner && !isEditing && (
          <button
            type="button"
            onClick={() => {
              setSelectionMode(winner.selection_mode === 'random_real' ? 'random_real' : 'targeted');
              setTargetTicketSerial(winner.winning_ticket_serial || '');
              setPickFromAdminReserve(false);
              setMaskedName(winner.winner_masked_name || '');
              setGovernorate(winner.winner_governorate || '');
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
        <div className="p-4 rounded-xl bg-surface-elevated/60 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3 text-xs">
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
          <div>
            <span className="text-content-secondary block">{isAr ? 'اسم الفائز (للجمهور):' : 'Winner Name:'}</span>
            <span className="font-bold text-content-primary">{winner.winner_masked_name || '—'}</span>
          </div>
          <div>
            <span className="text-content-secondary block">{isAr ? 'المحافظة / الدولة:' : 'Governorate / Region:'}</span>
            <span className="font-semibold text-content-primary">{winner.winner_governorate || '—'}</span>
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
                    {isAr ? 'اختيار أو إدخال تذكرة محددة' : 'Select or Enter Specific Ticket'}
                  </span>
                  <span className="text-[11px] text-content-secondary block mt-0.5">
                    {isAr
                      ? 'أدخل رقم التذكرة أو اختر تذكرة جاهزة بضغطة واحدة بصيغة التذاكر القياسية (#KNZ-26-XXXX-YYYY).'
                      : 'Enter any ticket serial or 1-click pick a standard ticket (#KNZ-26-XXXX-YYYY).'}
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
                    {isAr ? 'سحب عشوائي تلقائي من المشتركين' : 'Auto Random Learner Ticket'}
                  </span>
                  <span className="text-[11px] text-content-secondary block mt-0.5">
                    {isAr
                      ? 'اختيار عشوائي آلي من تذاكر المشتركين المسجلة في قاعدة البيانات.'
                      : 'Automatically picks a random active learner ticket from the database.'}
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
              <label className="text-xs font-bold text-content-primary block mb-1">
                {isAr ? 'اسم الفائز للعرض (تلقائي إذا تُرك فارغاً):' : 'Winner Display Name (Auto-filled if blank):'}
              </label>
              <input
                type="text"
                value={maskedName}
                onChange={(e) => setMaskedName(e.target.value)}
                placeholder={isAr ? 'مثال: أحمد م*** (يُملأ تلقائياً إذا تُرك فارغاً)' : 'e.g. أحمد م*** (Auto-filled if left blank)'}
                className="w-full px-3 py-2 rounded-lg bg-surface-elevated border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-content-primary block mb-1">
                {isAr ? 'المحافظة / المدينة (تلقائي إذا تُرك فارغاً):' : 'Governorate / City (Auto-filled if blank):'}
              </label>
              <input
                type="text"
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                placeholder={isAr ? 'مثال: بغداد' : 'e.g. Baghdad'}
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

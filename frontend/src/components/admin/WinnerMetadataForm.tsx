'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { DrawWinnerRecord } from '@/types/admin';
import { SetWinnerPayload } from '@/hooks/admin/useAdminDraws';
import { Trophy, Loader2, Edit3, Crosshair, Shuffle, Sparkles, Timer } from 'lucide-react';

const TIMEOUT_PRESETS = [8, 12, 15, 20] as const;

interface WinnerMetadataFormProps {
  winner: DrawWinnerRecord | null | undefined;
  isCompleted: boolean;
  onSetWinner: (payload: SetWinnerPayload) => Promise<any>;
}

export function WinnerMetadataForm({ winner, isCompleted: _isCompleted, onSetWinner }: WinnerMetadataFormProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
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

  const handlePickRandomAdminReserve = () => {
    const randomNum = Math.floor(Math.random() * 5000) + 1;
    const formattedSerial = `#KNZ-ADM-${String(randomNum).padStart(4, '0')}`;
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
      setStatusMsg({
        type: 'success',
        text: isAr
          ? 'تم اعتماد وتحديث بيانات الفائز بالسحب بنجاح.'
          : 'Draw winner assigned and metadata updated successfully.',
      });
      setIsEditing(false);
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.message || (isAr ? 'فشل تحديث بيانات الفائز.' : 'Failed to update winner metadata.'),
      });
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
            <span>{isAr ? 'تحديد الفائز بالسحب وبيانات العرض' : 'Draw Winner Selection & Display Metadata'}</span>
          </h3>
          <p className="text-xs text-content-secondary mt-0.5">
            {isAr
              ? 'يمكنك التحديد الإداري المباشر (من المخزون الإداري #KNZ-ADM أو أي تذكرة مع إمكانية تكرار فوزها بلا حدود) أو الاختيار العشوائي التلقائي من تذاكر المشترين.'
              : 'Select a specific ticket (Admin Reserve #KNZ-ADM or any ticket with unlimited reuse across draws) or trigger Auto Random selection from paid learner tickets.'}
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-semibold text-content-primary transition-colors self-start sm:self-auto"
          >
            <Edit3 className="w-3.5 h-3.5 text-primary" />
            <span>{isAr ? 'تغيير الفائز / تعديل البيانات' : 'Change Winner / Edit Metadata'}</span>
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
            <span className="font-mono font-bold text-primary text-sm">{winner.winning_ticket_serial}</span>
          </div>
          <div>
            <span className="text-content-secondary block">{isAr ? 'طريقة الاختيار:' : 'Selection Mode:'}</span>
            <span className={`font-bold ${winner.selection_mode === 'random_real' ? 'text-emerald-400' : 'text-primary'}`}>
              {winner.selection_mode === 'random_real'
                ? isAr
                  ? 'عشوائي حقيقي (Auto Random)'
                  : 'Auto Random'
                : isAr
                ? 'محدد إدارياً (Targeted)'
                : 'Targeted'}
            </span>
          </div>
          <div>
            <span className="text-content-secondary block">{isAr ? 'اسم الفائز (المحجوب):' : 'Masked Name:'}</span>
            <span className="font-bold text-content-primary">{winner.winner_masked_name || '—'}</span>
          </div>
          <div>
            <span className="text-content-secondary block">{isAr ? 'الرمز / الإقليم:' : 'Region Code:'}</span>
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
              {isAr ? 'وضع اختيار التذكرة الفائزة:' : 'Winner Selection Mode:'}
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
                    {isAr ? 'تحديد الفائز إدارياً (Targeted)' : 'Targeted Winner Selection'}
                  </span>
                  <span className="text-[11px] text-content-secondary block mt-0.5">
                    {isAr
                      ? 'أدخل رقم أي تذكرة أو اختر بضغطة واحدة من المخزون الإداري (#KNZ-ADM-0001..5000).'
                      : 'Enter any ticket serial or 1-click pick from the 5,000 Admin Reserve pool.'}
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
                    ? 'border-emerald-500 bg-surface-elevated text-content-primary shadow-2xs'
                    : 'border-border-subtle bg-surface-elevated/40 text-content-secondary hover:text-content-primary'
                }`}
              >
                <Shuffle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold block">
                    {isAr ? 'سحب عشوائي تلقائي (Auto Random)' : 'Auto Random Real Learner'}
                  </span>
                  <span className="text-[11px] text-content-secondary block mt-0.5">
                    {isAr
                      ? 'اختيار عشوائي آلي من تذاكر المشترين الحقيقيين (مع استثناء المخزون الإداري).'
                      : 'Automatically picks a random paid learner ticket (excluding Admin Reserve).'}
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Targeted Ticket Serial Input + 1-Click Admin Reserve Button */}
          {selectionMode === 'targeted' && (
            <div className="p-4 rounded-xl bg-surface-elevated/50 border border-border-subtle space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-bold text-content-primary">
                  {isAr
                    ? 'رقم التذكرة المستهدفة (تقبل إعادة الفوز في عدة سحوبات):'
                    : 'Target Ticket Serial (Unlimited reuse across draws):'}
                </label>
                <button
                  type="button"
                  onClick={handlePickRandomAdminReserve}
                  data-testid="pick-admin-reserve-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-card hover:bg-surface-elevated border border-primary/40 text-xs font-bold text-primary transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? 'اختيار تذكرة إدارية بضغطة واحدة (#KNZ-ADM)'
                      : '1-Click Pick Admin Reserve (#KNZ-ADM)'}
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
                placeholder="#KNZ-ADM-0042"
                data-testid="input-target-ticket-serial"
                className="w-full px-3.5 py-2 rounded-lg bg-surface-card border border-border-subtle text-xs font-mono font-bold text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>
          )}

          {/* Belt Spin Timeout (sec) Control (Relocated from Public /draws to /admin/draws/[id]) */}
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
                {isAr ? 'الاسم المحجوب للجمهور:' : 'Masked Name for Public Display:'}
              </label>
              <input
                type="text"
                value={maskedName}
                onChange={(e) => setMaskedName(e.target.value)}
                placeholder="e.g. م*** ع***"
                className="w-full px-3 py-2 rounded-lg bg-surface-elevated border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-content-primary block mb-1">
                {isAr ? 'الرمز الإقليمي (اختياري):' : 'Region Code (Optional):'}
              </label>
              <input
                type="text"
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                placeholder="e.g. MENA"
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
                className="w-4 h-4 rounded-sm border-border-subtle text-primary focus:ring-primary"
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
                className="px-3 py-1.5 rounded-xl border border-border-subtle text-xs text-content-secondary hover:text-content-primary"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading}
              data-testid="save-winner-btn"
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary text-slate-950 font-bold text-xs shadow-xs disabled:opacity-50 cursor-pointer"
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


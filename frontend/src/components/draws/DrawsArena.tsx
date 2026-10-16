'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useActiveDraws, useConcludedDraws } from '@/hooks/useDraws';
import { useLearnerTickets } from '@/hooks/useLearnerTickets';
import { usePublicLandingCms } from '@/hooks/admin/useAdminCms';
import { DrawCard } from './DrawCard';
import { ConcludedDrawsList } from './ConcludedDrawsList';
import { CountdownClock } from './CountdownClock';
import { countryCodeToFlagEmoji } from '@/components/layout/ActivityTicker';
import {
  Clock,
  Trophy,
  AlertCircle,
  Radio,
  ExternalLink,
  Ticket,
  Play,
  ShieldCheck,
  CheckCircle2,
  Cpu,
} from 'lucide-react';

interface RibbonSlot {
  serial: string;
  isLearnerTicket: boolean;
  isTargetWinner: boolean;
}

function buildRibbonSlots(
  prefix: string,
  count: number,
  learnerSerials: string[],
  targetSerial?: string | null
): RibbonSlot[] {
  const slots: RibbonSlot[] = [];
  for (let i = 0; i < count; i++) {
    const num = String(1040 + i * 37).padStart(4, '0');
    slots.push({
      serial: `#KNZ-${prefix}-${num}`,
      isLearnerTicket: false,
      isTargetWinner: false,
    });
  }

  // Inject authenticated learner's real tickets into visible positions
  if (learnerSerials.length > 0) {
    const injectIndices = [2, 6, 9];
    learnerSerials.slice(0, 3).forEach((serial, idx) => {
      const pos = injectIndices[idx % injectIndices.length];
      if (pos < slots.length) {
        slots[pos] = {
          serial: serial.startsWith('#') ? serial : `#${serial}`,
          isLearnerTicket: true,
          isTargetWinner: false,
        };
      }
    });
  }

  // Ensure pointer target serial is present at the center lock slot (index 5)
  const lockIndex = Math.min(5, slots.length - 1);
  if (targetSerial) {
    slots[lockIndex] = {
      serial: targetSerial.startsWith('#') ? targetSerial : `#${targetSerial}`,
      isLearnerTicket: learnerSerials.includes(targetSerial),
      isTargetWinner: true,
    };
  } else {
    slots[lockIndex].isTargetWinner = true;
  }

  return slots;
}

export function DrawsArena() {
  const t = useTranslations('draws');
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { data: cmsData } = usePublicLandingCms();
  const drawContent = cmsData?.sections?.draw_content;
  const [openTermsDrawId, setOpenTermsDrawId] = useState<string | null>(null);

  const {
    draws: activeDraws,
    serverTimeUtc,
    isLoading: isLoadingActive,
  } = useActiveDraws();

  const {
    draws: concludedDraws,
    isLoading: isLoadingConcluded,
  } = useConcludedDraws();

  const { tickets: learnerTickets, totalTickets } = useLearnerTickets();
  const learnerSerials = useMemo(
    () => learnerTickets.map((tk) => tk.serial_number),
    [learnerTickets]
  );

  // Pointer animation state across the 12 slots for the 3 tracks
  const [pointerStep, setPointerStep] = useState<number>(5);
  const [isSweeping, setIsSweeping] = useState<boolean>(false);

  useEffect(() => {
    if (!isSweeping) return;
    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      if (step >= 18) {
        setPointerStep(5); // Lock onto target winner slot 5
        setIsSweeping(false);
        clearInterval(interval);
      } else {
        setPointerStep(step % 12);
      }
    }, 140);
    return () => clearInterval(interval);
  }, [isSweeping]);

  // Deep-link section target resolution
  useEffect(() => {
    const syncWithHash = () => {
      if (typeof window === 'undefined') return;
      const hash = window.location.hash;
      if (hash === '#hall-of-fame' || hash === '#concluded') {
        requestAnimationFrame(() => {
          const el = document.getElementById('hall-of-fame');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        });
      } else if (hash === '#active' || hash === '#draws-arena') {
        requestAnimationFrame(() => {
          const el = document.getElementById('draws-arena');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        });
      }
    };
    syncWithHash();
    window.addEventListener('hashchange', syncWithHash);
    return () => window.removeEventListener('hashchange', syncWithHash);
  }, []);

  const dailyDraw = activeDraws.find((d) => d.tier === 'daily') ?? activeDraws[2] ?? null;
  const weeklyDraw = activeDraws.find((d) => d.tier === 'weekly') ?? activeDraws[1] ?? null;
  const monthlyDraw = activeDraws.find((d) => d.tier === 'monthly') ?? activeDraws[0] ?? null;

  const dailySlots = useMemo(
    () =>
      buildRibbonSlots(
        'D26',
        12,
        learnerSerials,
        dailyDraw?.track_config?.pointer_target_serial
      ),
    [learnerSerials, dailyDraw?.track_config?.pointer_target_serial]
  );

  const weeklySlots = useMemo(
    () =>
      buildRibbonSlots(
        'W09',
        12,
        learnerSerials,
        weeklyDraw?.track_config?.pointer_target_serial
      ),
    [learnerSerials, weeklyDraw?.track_config?.pointer_target_serial]
  );

  const monthlySlots = useMemo(
    () =>
      buildRibbonSlots(
        'M03',
        12,
        learnerSerials,
        monthlyDraw?.track_config?.pointer_target_serial
      ),
    [learnerSerials, monthlyDraw?.track_config?.pointer_target_serial]
  );

  const last10Winners = useMemo(
    () => (concludedDraws || []).filter((d) => d.winner).slice(0, 10),
    [concludedDraws]
  );

  return (
    <div id="draws-arena" className="w-full space-y-10 py-6 scroll-mt-20">
      {/* Header Section */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
          {t('arenaTitle')}
        </span>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-foreground">
          {t('arenaTitle')}
        </h1>

        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          {t('arenaSubtitle')}
        </p>
      </div>

      {/* =====================================================================
          3-TRACK PROGRAMMATIC DRAW VISUALIZER (Daily Blue Straight, Weekly Green U, Monthly Gold U)
         ===================================================================== */}
      <section
        data-ui="draw-tracks-visualizer"
        aria-label={isAr ? 'أشرطة السحوبات البرمجية الثلاثة المباشرة' : '3-Track Live Programmatic Draw Ribbons'}
        className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-7 space-y-7 shadow-xs"
      >
        {/* Visualizer Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          <div className="space-y-1">
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-brand-gold">
              {isAr ? 'محرك الفرز البرمجي المباشر • SHA-256' : 'Live Programmatic Selection Engine • SHA-256'}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-content-primary">
              {isAr
                ? 'أشرطة السحوبات النقدية الثلاثة المباشرة'
                : 'The 3 Live Programmatic Cash Draw Tracks'}
            </h2>
            <p className="text-xs sm:text-sm text-content-secondary">
              {isAr
                ? 'كل تذكرة سحب تحصل عليها مع الدورات ($2 للجزء = تذكرة • $10 للباقة = 12 تذكرة) تدخل تلقائياً في الأشرطة الثلاثة أدناه.'
                : 'Every draw ticket earned with courses ($2 part = 1 ticket • $10 bundle = 12 tickets) automatically enters all 3 tracks below.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {totalTickets > 0 && (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-secondary border border-border-subtle text-xs font-bold text-content-primary">
                <Ticket className="w-4 h-4 text-accent shrink-0" />
                <span>
                  {isAr ? `تذاكرك النشطة بالشريط: ${totalTickets}` : `Your Active Tickets in Pool: ${totalTickets}`}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsSweeping(true)}
              disabled={isSweeping}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {isSweeping
                  ? isAr
                    ? 'جاري تحريك المؤشر البرمجي...'
                    : 'Sweeping Pointer...'
                  : isAr
                    ? 'معاينة حركة المؤشر البرمجي ▼'
                    : 'Simulate Pointer Sweep ▼'}
              </span>
            </button>
          </div>
        </div>

        {/* TRACK 1: Daily Draw ($6,000 — Blue Straight Track, 500+ Tickets) */}
        <div className="rounded-xl bg-surface-secondary/70 border border-blue-500/30 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400 shrink-0" />
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-extrabold text-blue-400">
                  {isAr ? 'المسار الأول • شريط مستقيم (أزرق)' : 'Track 1 • Straight Ribbon (Blue)'}
                </span>
                <span className="text-content-muted text-xs">•</span>
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-content-secondary tabular-nums">
                  {isAr ? '500+ تذكرة في الشريط' : '500+ Tickets in Pool'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-content-primary flex items-center gap-2 flex-wrap">
                <span>{isAr ? 'السحب اليومي النقدي المباشر' : 'Daily Cash Draw'}</span>
                <bdi dir="ltr" className="tabular-nums text-blue-400 text-lg sm:text-xl font-black">
                  $6,000 USD
                </bdi>
              </h3>
            </div>

            {dailyDraw && (
              <div className="flex items-center gap-3 self-start sm:self-center">
                <CountdownClock
                  targetDate={dailyDraw.ends_at}
                  serverTimeUtc={serverTimeUtc}
                  size="sm"
                  showDays={false}
                />
              </div>
            )}
          </div>

          {/* Straight Horizontal Ribbon with Moving Pointer ▼ */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-content-muted px-1">
              <span>{isAr ? 'بداية الشريط المستقيم' : 'Straight Track Start'}</span>
              <span className="font-bold text-blue-400">
                ▼ {isAr ? 'مؤشر الاختيار البرمجي' : 'Programmatic Pointer'} ▼
              </span>
              <span>{isAr ? 'نهاية الشريط (500+)' : 'Track End (500+)'}</span>
            </div>

            <div
              dir="ltr"
              className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 p-2.5 rounded-xl bg-surface border border-blue-500/40"
            >
              {dailySlots.map((slot, idx) => {
                const isPointerHere = pointerStep === idx;
                return (
                  <div
                    key={slot.serial + idx}
                    className={`relative flex flex-col items-center justify-center py-2.5 px-1.5 rounded-lg border text-center transition-colors ${
                      isPointerHere
                        ? 'bg-surface-secondary border-blue-400 ring-2 ring-blue-400/60 scale-[1.03] z-10'
                        : slot.isLearnerTicket
                          ? 'bg-surface-secondary border-accent'
                          : 'bg-surface-secondary/50 border-border-subtle'
                    }`}
                  >
                    {isPointerHere && (
                      <span
                        aria-label="Pointer"
                        className="text-blue-400 font-black text-xs leading-none select-none"
                      >
                        ▼
                      </span>
                    )}
                    <Ticket
                      className={`w-3.5 h-3.5 mb-1 ${
                        isPointerHere
                          ? 'text-blue-400'
                          : slot.isLearnerTicket
                            ? 'text-accent'
                            : 'text-content-muted'
                      }`}
                    />
                    <span className="tabular-nums text-[10px] font-bold text-content-primary truncate max-w-full">
                      {slot.serial}
                    </span>
                    {slot.isLearnerTicket && (
                      <span className="mt-0.5 text-[9px] font-extrabold text-accent">
                        {isAr ? 'تذكرتك' : 'Yours'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* TRACK 2: Weekly Draw ($30,000 — Green U-Shaped Track, 4,000+ Tickets) */}
        <div className="rounded-xl bg-surface-secondary/70 border border-emerald-500/30 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-extrabold text-emerald-400">
                  {isAr ? 'المسار الثاني • شريط منحني U (أخضر)' : 'Track 2 • U-Shaped Ribbon (Green)'}
                </span>
                <span className="text-content-muted text-xs">•</span>
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-content-secondary tabular-nums">
                  {isAr ? '4,000+ تذكرة في الشريط' : '4,000+ Tickets in Pool'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-content-primary flex items-center gap-2 flex-wrap">
                <span>{isAr ? 'السحب الأسبوعي الكبير' : 'Weekly Major Draw'}</span>
                <bdi dir="ltr" className="tabular-nums text-emerald-400 text-lg sm:text-xl font-black">
                  $30,000 USD
                </bdi>
              </h3>
            </div>

            {weeklyDraw && (
              <div className="flex items-center gap-3 self-start sm:self-center">
                <CountdownClock
                  targetDate={weeklyDraw.ends_at}
                  serverTimeUtc={serverTimeUtc}
                  size="sm"
                  showDays={true}
                />
              </div>
            )}
          </div>

          {/* U-Shaped Ribbon (Top Arm -> U Turn -> Bottom Arm) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-content-muted px-1">
              <span>{isAr ? 'مسار الدخول العلوي →' : 'Upper Entry Arm →'}</span>
              <span className="font-bold text-emerald-400">
                ▼ {isAr ? 'مؤشر الشريط الأخضر المنحني (U-Track)' : 'Green U-Track Pointer'} ▼
              </span>
              <span>{isAr ? '← مسار العودة السفلي (4,000+)' : '← Lower Return Arm (4,000+)'}</span>
            </div>

            <div
              dir="ltr"
              className="p-3 rounded-2xl bg-surface border-2 border-emerald-500/40 rounded-e-3xl space-y-2"
            >
              {/* Top Arm of U */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {weeklySlots.slice(0, 6).map((slot, idx) => {
                  const isPointerHere = pointerStep === idx;
                  return (
                    <div
                      key={slot.serial + idx}
                      className={`flex flex-col items-center justify-center py-2 px-1.5 rounded-lg border text-center transition-colors ${
                        isPointerHere
                          ? 'bg-surface-secondary border-emerald-400 ring-2 ring-emerald-400/60 scale-[1.03]'
                          : slot.isLearnerTicket
                            ? 'bg-surface-secondary border-accent'
                            : 'bg-surface-secondary/50 border-border-subtle'
                      }`}
                    >
                      {isPointerHere && (
                        <span className="text-emerald-400 font-black text-xs leading-none">▼</span>
                      )}
                      <span className="tabular-nums text-[10px] font-bold text-content-primary truncate max-w-full">
                        {slot.serial}
                      </span>
                      {slot.isLearnerTicket && (
                        <span className="text-[9px] font-extrabold text-accent">
                          {isAr ? 'تذكرتك' : 'Yours'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* U-Turn Curve Indicator */}
              <div className="flex items-center justify-between px-3 py-1 rounded-xl bg-surface-secondary/60 border border-dashed border-emerald-500/30 text-[11px] tabular-nums text-emerald-400">
                <span>═══► {isAr ? 'التفاف الشريط الأخضر (4,000+ تذكرة مؤهلة)' : 'Green U-Turn Loop (4,000+ Eligible Tickets)'} ═══╗</span>
                <span>◄═══╝</span>
              </div>

              {/* Bottom Arm of U */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {weeklySlots.slice(6, 12).map((slot, idx) => {
                  const actualIdx = idx + 6;
                  const isPointerHere = pointerStep === actualIdx;
                  return (
                    <div
                      key={slot.serial + actualIdx}
                      className={`flex flex-col items-center justify-center py-2 px-1.5 rounded-lg border text-center transition-colors ${
                        isPointerHere
                          ? 'bg-surface-secondary border-emerald-400 ring-2 ring-emerald-400/60 scale-[1.03]'
                          : slot.isLearnerTicket
                            ? 'bg-surface-secondary border-accent'
                            : 'bg-surface-secondary/50 border-border-subtle'
                      }`}
                    >
                      {isPointerHere && (
                        <span className="text-emerald-400 font-black text-xs leading-none">▲</span>
                      )}
                      <span className="tabular-nums text-[10px] font-bold text-content-primary truncate max-w-full">
                        {slot.serial}
                      </span>
                      {slot.isLearnerTicket && (
                        <span className="text-[9px] font-extrabold text-accent">
                          {isAr ? 'تذكرتك' : 'Yours'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* TRACK 3: Monthly Grand Draw ($100,000 — Gold U-Shaped Track, 120,000 Tickets) */}
        <div className="rounded-xl bg-surface-secondary/70 border border-amber-500/40 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-gold shrink-0" />
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-extrabold text-brand-gold">
                  {isAr ? 'المسار الثالث • شريط الجائزة الكبرى المنحني U (ذهبي)' : 'Track 3 • Grand Prize U-Shaped Ribbon (Gold)'}
                </span>
                <span className="text-content-muted text-xs">•</span>
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-content-secondary tabular-nums">
                  {isAr ? '120,000 تذكرة في الشريط' : '120,000 Tickets in Pool'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-content-primary flex items-center gap-2 flex-wrap">
                <span>{isAr ? 'الجائزة الكبرى الشهرية' : 'Monthly Grand Prize Draw'}</span>
                <bdi dir="ltr" className="tabular-nums text-brand-gold text-lg sm:text-xl font-black">
                  $100,000 USD
                </bdi>
              </h3>
            </div>

            {monthlyDraw && (
              <div className="flex items-center gap-3 self-start sm:self-center">
                <CountdownClock
                  targetDate={monthlyDraw.ends_at}
                  serverTimeUtc={serverTimeUtc}
                  size="sm"
                  showDays={true}
                />
              </div>
            )}
          </div>

          {/* Gold U-Shaped Ribbon */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-content-muted px-1">
              <span>{isAr ? 'مسار الدخول الذهبي →' : 'Gold Upper Arm →'}</span>
              <span className="font-bold text-brand-gold">
                ▼ {isAr ? 'مؤشر الجائزة الكبرى ($100,000)' : 'Grand Prize Pointer ($100,000)'} ▼
              </span>
              <span>{isAr ? '← مسار العودة الذهبي (120,000 تذكرة)' : '← Gold Return Arm (120,000 Tickets)'}</span>
            </div>

            <div
              dir="ltr"
              className="p-3 rounded-2xl bg-surface border-2 border-amber-500/50 rounded-e-3xl space-y-2"
            >
              {/* Top Arm of Gold U */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {monthlySlots.slice(0, 6).map((slot, idx) => {
                  const isPointerHere = pointerStep === idx;
                  return (
                    <div
                      key={slot.serial + idx}
                      className={`flex flex-col items-center justify-center py-2 px-1.5 rounded-lg border text-center transition-colors ${
                        isPointerHere
                          ? 'bg-surface-secondary border-brand-gold ring-2 ring-brand-gold/60 scale-[1.03]'
                          : slot.isLearnerTicket
                            ? 'bg-surface-secondary border-accent'
                            : 'bg-surface-secondary/50 border-border-subtle'
                      }`}
                    >
                      {isPointerHere && (
                        <span className="text-brand-gold font-black text-xs leading-none">▼</span>
                      )}
                      <span className="tabular-nums text-[10px] font-bold text-content-primary truncate max-w-full">
                        {slot.serial}
                      </span>
                      {slot.isLearnerTicket && (
                        <span className="text-[9px] font-extrabold text-accent">
                          {isAr ? 'تذكرتك' : 'Yours'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Gold U-Turn Curve Indicator */}
              <div className="flex items-center justify-between px-3 py-1 rounded-xl bg-surface-secondary/60 border border-dashed border-amber-500/40 text-[11px] tabular-nums text-brand-gold">
                <span>═══► {isAr ? 'التفاف شريط المئة ألف دولار (120,000 تذكرة)' : '$100,000 Grand U-Turn Loop (120,000 Tickets)'} ═══╗</span>
                <span>◄═══╝</span>
              </div>

              {/* Bottom Arm of Gold U */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {monthlySlots.slice(6, 12).map((slot, idx) => {
                  const actualIdx = idx + 6;
                  const isPointerHere = pointerStep === actualIdx;
                  return (
                    <div
                      key={slot.serial + actualIdx}
                      className={`flex flex-col items-center justify-center py-2 px-1.5 rounded-lg border text-center transition-colors ${
                        isPointerHere
                          ? 'bg-surface-secondary border-brand-gold ring-2 ring-brand-gold/60 scale-[1.03]'
                          : slot.isLearnerTicket
                            ? 'bg-surface-secondary border-accent'
                            : 'bg-surface-secondary/50 border-border-subtle'
                      }`}
                    >
                      {isPointerHere && (
                        <span className="text-brand-gold font-black text-xs leading-none">▲</span>
                      )}
                      <span className="tabular-nums text-[10px] font-bold text-content-primary truncate max-w-full">
                        {slot.serial}
                      </span>
                      {slot.isLearnerTicket && (
                        <span className="text-[9px] font-extrabold text-accent">
                          {isAr ? 'تذكرتك' : 'Yours'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Programmatic Selection Transparency Box (آلية الاختيار البرمجي) */}
        <div className="p-4 sm:p-5 rounded-xl bg-surface-secondary border border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-1 text-start">
              <h4 className="text-sm font-black text-content-primary">
                {isAr
                  ? 'آلية الاختيار البرمجي والمؤشر الرقمي (SHA-256)'
                  : 'Programmatic Selection & Digital Pointer Mechanism (SHA-256)'}
              </h4>
              <p className="text-xs text-content-secondary leading-relaxed max-w-3xl">
                {isAr
                  ? 'عند وصول العداد التنازلي إلى الصفر، يقوم محرك السحب البرمجي بتثبيت التجزئة الرقمية (Seed Hash) وتحريك المؤشر (▼) عبر شريط التذاكر ليستقر بدقة على رقم التذكرة الفائزة (#KNZ-...)، مع توثيق النتيجة فوراً في قائمة آخر 10 فائزين أدناه.'
                  : 'When the countdown reaches zero, the programmatic draw engine locks the cryptographic seed hash and glides the pointer (▼) across the ticket track to lock onto the winning ticket serial (#KNZ-...), immediately publishing it in the Last 10 Winners list below.'}
              </p>
            </div>
          </div>

          <Link
            href="/#catalog"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-gold-hover text-brand-navy-dark text-xs font-bold transition-colors shrink-0"
          >
            <Ticket className="w-4 h-4" />
            <span>{isAr ? 'احصل على 12 تذكرة مع الباقة ($10)' : 'Get 12 Tickets with Bundle ($10)'}</span>
          </Link>
        </div>
      </section>

      {/* =====================================================================
          ACTIVE DRAW DETAILS & COUNTDOWN CARDS
         ===================================================================== */}
      <section className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            <h2 className="text-xl sm:text-2xl font-black text-content-primary">
              {t('tabActive')}
            </h2>
          </div>
          {drawContent?.live_stream_url && (
            <a
              href={drawContent.live_stream_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-primary text-xs font-bold transition-colors border border-border-subtle"
            >
              <Radio className="w-3.5 h-3.5 text-rose-500" />
              <span>{isAr ? 'مشاهدة البث المباشر للسحب' : 'Watch Live Draw Stream'}</span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          )}
        </div>

        {isLoadingActive ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-96 rounded-2xl bg-muted/30 border border-border"
              />
            ))}
          </div>
        ) : activeDraws.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl bg-muted/20 border border-border">
            <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-muted-foreground">{t('emptyActive')}</p>
          </div>
        ) : (
          <div className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-2 md:pb-0 items-start">
            {activeDraws.map((draw) => (
              <div
                key={draw.id}
                className="w-[88vw] max-w-sm md:w-auto md:max-w-none shrink-0 snap-center"
              >
                <DrawCard
                  draw={draw}
                  serverTimeUtc={serverTimeUtc}
                  isTermsOpen={openTermsDrawId === draw.id}
                  onToggleTerms={() =>
                    setOpenTermsDrawId(openTermsDrawId === draw.id ? null : draw.id)
                  }
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          LAST 10 WINNERS SECTION (آخر 10 فائزين في السحوبات — Directly Below Tracks)
         ===================================================================== */}
      <section
        id="hall-of-fame"
        data-ui="hall-of-fame-table"
        aria-label={isAr ? 'آخر 10 فائزين في السحوبات' : 'Last 10 Draw Winners'}
        className="scroll-mt-24 rounded-2xl bg-surface border border-border-subtle p-5 sm:p-7 space-y-6 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
          <div className="space-y-1">
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-brand-gold">
              {isAr ? 'سجل الشرف الموثق • آخر 10 فائزين' : 'Verified Hall of Fame • Last 10 Winners'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-content-primary flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-brand-gold shrink-0" />
              <span>
                {isAr
                  ? 'آخر 10 فائزين في السحوبات النقدية'
                  : 'Last 10 Cash Draw Winners'}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-content-secondary">
              {isAr
                ? 'قائمة أحدث 10 فائزين معتمدين مع أرقام التذاكر الفائزة (#KNZ) وقيمة الجائزة النقدية بالدولار.'
                : 'The latest 10 certified winners with their winning #KNZ ticket serials and USD cash prize values.'}
            </p>
          </div>

          <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-emerald-400">
            {isAr ? 'تم التوثيق والتسليم الرسمي 100%' : '100% Officially Verified & Delivered'}
          </span>
        </div>

        {/* Compact Responsive Table of Last 10 Winners */}
        {!isLoadingConcluded && last10Winners.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-border-subtle">
            <table className="w-full text-start text-xs sm:text-sm">
              <thead className="bg-surface-secondary text-content-secondary">
                <tr>
                  <th className="py-3 px-3.5 text-start font-bold">#</th>
                  <th className="py-3 px-3.5 text-start font-bold">
                    {isAr ? 'الفائز' : 'Winner'}
                  </th>
                  <th className="py-3 px-3.5 text-start font-bold">
                    {isAr ? 'رقم التذكرة الفائزة' : 'Winning Ticket'}
                  </th>
                  <th className="py-3 px-3.5 text-start font-bold">
                    {isAr ? 'فئة السحب' : 'Draw Tier'}
                  </th>
                  <th className="py-3 px-3.5 text-start font-bold">
                    {isAr ? 'قيمة الجائزة' : 'Prize Value'}
                  </th>
                  <th className="py-3 px-3.5 text-start font-bold">
                    {isAr ? 'التاريخ والحالة' : 'Date & Status'}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-surface">
                {last10Winners.map((item, idx) => {
                  const flag = countryCodeToFlagEmoji(item.winner?.country_code);
                  return (
                    <tr key={item.id} className="even:bg-surface-secondary/30 hover:bg-surface-secondary/60 transition-colors">
                      <td className="py-3 px-3.5 font-bold text-content-muted tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3.5 font-bold text-content-primary">
                        <div className="inline-flex items-center gap-2">
                          <span aria-hidden="true" className="text-base leading-none select-none">
                            {flag}
                          </span>
                          <span className="truncate max-w-[160px]">{item.winner?.masked_name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3.5 font-bold text-primary tabular-nums">
                        <bdi dir="ltr">{item.winner?.winning_ticket_serial}</bdi>
                      </td>
                      <td className="py-3 px-3.5 text-content-secondary font-semibold">
                        {item.tier === 'monthly'
                          ? t('tierMonthly')
                          : item.tier === 'weekly'
                            ? t('tierWeekly')
                            : t('tierDaily')}
                      </td>
                      <td className="py-3 px-3.5 font-black text-brand-gold tabular-nums">
                        <bdi dir="ltr">${(item.prize?.valuation_usd || 0).toLocaleString()}</bdi>
                      </td>
                      <td className="py-3 px-3.5 text-content-secondary">
                        <div className="flex items-center gap-2 flex-wrap">
                          <bdi dir="ltr" className="tabular-nums text-[11px] text-content-muted">
                            {new Date(item.concluded_at).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </bdi>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{item.winner?.prize_delivered ? t('prizeDelivered') : t('prizeProcessing')}</span>
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Detailed Winner Cards Grid */}
        {isLoadingConcluded ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-80 rounded-2xl bg-muted/30 border border-border"
              />
            ))}
          </div>
        ) : (
          <ConcludedDrawsList draws={last10Winners} />
        )}
      </section>
    </div>
  );
}

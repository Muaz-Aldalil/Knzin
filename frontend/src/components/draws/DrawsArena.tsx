'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useActiveDraws, useConcludedDraws } from '@/hooks/useDraws';
import { usePublicLandingCms } from '@/hooks/admin/useAdminCms';
import { ConcludedDrawItem, DrawTier } from '@/types/draws';
import { DrawCard } from './DrawCard';
import { AdminMovingBeltStudio } from './AdminMovingBeltStudio';
import { countryCodeToFlagEmoji } from '@/components/layout/ActivityTicker';
import {
  Clock,
  Trophy,
  AlertCircle,
  Radio,
  ExternalLink,
  CheckCircle2,
  Ticket,
  Sparkles,
} from 'lucide-react';

const TIER_ORDER: DrawTier[] = ['monthly', 'weekly', 'daily', 'hourly'];

export function DrawsArena() {
  const t = useTranslations('draws');
  const locale = useLocale();
  const isAr = locale === 'ar';
  const [openTermsDrawId, setOpenTermsDrawId] = useState<string | null>(null);
  const [highlightedDrawId, setHighlightedDrawId] = useState<string | null>(null);
  const [highlightedTier, setHighlightedTier] = useState<string | null>(null);
  const { data: cmsData } = usePublicLandingCms();
  const drawContent = cmsData?.sections?.draw_content;
  const raffleCms = cmsData?.sections?.raffle_arena;

  const {
    draws: activeDraws,
    serverTimeUtc,
    isLoading: isLoadingActive,
  } = useActiveDraws();

  const {
    draws: concludedDraws,
    isLoading: isLoadingConcluded,
    prependConcludedWinner,
    refreshConcluded,
  } = useConcludedDraws();

  const handleWinnerPublished = useCallback(
    (newWinnerDraw: ConcludedDrawItem) => {
      prependConcludedWinner(newWinnerDraw);
      refreshConcluded();
    },
    [prependConcludedWinner, refreshConcluded]
  );

  // Deep-link section & notification query param target resolution (?draw=...&tier=... or #hash)
  useEffect(() => {
    const syncWithLocation = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const drawParam = params.get('draw');
      const tierParam = params.get('tier');
      if (drawParam) setHighlightedDrawId(drawParam);
      if (tierParam) setHighlightedTier(tierParam);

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
    syncWithLocation();
    window.addEventListener('hashchange', syncWithLocation);
    window.addEventListener('popstate', syncWithLocation);
    return () => {
      window.removeEventListener('hashchange', syncWithLocation);
      window.removeEventListener('popstate', syncWithLocation);
    };
  }, []);

  const last10Winners = useMemo(
    () => (concludedDraws || []).filter((d) => d.winner).slice(0, 10),
    [concludedDraws]
  );

  const orderedActiveDraws = useMemo(() => {
    const list = activeDraws || [];
    const rank: Record<DrawTier, number> = {
      monthly: 1,
      weekly: 2,
      daily: 3,
      hourly: 4,
    };
    return [...list].sort((a, b) => (rank[a.tier] ?? 99) - (rank[b.tier] ?? 99));
  }, [activeDraws]);

  const targetedActiveDraw = useMemo(() => {
    if (!orderedActiveDraws.length) return null;
    if (highlightedDrawId) {
      const byId = orderedActiveDraws.find((d) => d.id === highlightedDrawId);
      if (byId) return byId;
    }
    if (highlightedTier) {
      const byTier = orderedActiveDraws.find((d) => d.tier === highlightedTier);
      if (byTier) return byTier;
    }
    return null;
  }, [orderedActiveDraws, highlightedDrawId, highlightedTier]);

  // Auto-scroll to highlighted draw card when arriving from a Draw Notification
  useEffect(() => {
    if (!targetedActiveDraw || typeof window === 'undefined') return;
    const timer = setTimeout(() => {
      const el = document.getElementById(`draw-card-${targetedActiveDraw.id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [targetedActiveDraw]);

  return (
    <div id="draws-arena" className="w-full space-y-10 py-6 scroll-mt-20">
      {/* Header Section */}
      {raffleCms?.is_visible !== false && (
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
            {(isAr ? raffleCms?.hero_badge_ar : raffleCms?.hero_badge_en) || t('arenaTitle')}
          </span>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-foreground">
            {(isAr ? raffleCms?.hero_title_ar : raffleCms?.hero_title_en) || t('arenaTitle')}
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {(isAr ? raffleCms?.hero_description_ar : raffleCms?.hero_description_en) ||
              t('arenaSubtitle')}
          </p>
        </div>
      )}

      {/* Deep-Link Notification Arrival Context Banner */}
      {targetedActiveDraw && (
        <div
          data-testid="draw-notification-target-banner"
          className="p-4 sm:p-5 rounded-2xl bg-primary/10 border border-primary/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in duration-200"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold text-primary uppercase tracking-wider">
                {isAr ? 'السحب المحدد من الإشعار' : 'Selected Draw from Notification'}
              </span>
              <h3 className="text-sm sm:text-base font-black text-content-primary">
                <bdi>{targetedActiveDraw.title}</bdi>
              </h3>
              <p className="text-xs text-content-secondary mt-0.5">
                {isAr
                  ? 'جميع تذاكرك النشطة (#KNZ) تدخل تلقائياً في هذا السحب فور انتهاء العد التنازلي.'
                  : 'All your active (#KNZ) tickets automatically participate in this draw when the countdown concludes.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <Link
              href="/tickets"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>{isAr ? 'تذاكري المؤهلة' : 'My Eligible Tickets'}</span>
            </Link>
            {(targetedActiveDraw.broadcast_url || drawContent?.live_stream_url) && (
              <a
                href={targetedActiveDraw.broadcast_url || drawContent?.live_stream_url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface hover:bg-surface-elevated border border-border-subtle text-content-primary text-xs font-bold transition-colors"
              >
                <Radio className="w-3.5 h-3.5 text-rose-500" />
                <span>{isAr ? 'البث المباشر' : 'Live Stream'}</span>
              </a>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          ADMIN-ONLY LIVE BROADCAST MOVING-BELT STUDIO (`FR-001` – `FR-007`)
          Strictly invisible (`returns null`) to all regular users & guests.
         ===================================================================== */}
      <AdminMovingBeltStudio
        activeDraws={orderedActiveDraws}
        onWinnerPublished={handleWinnerPublished}
      />

      {/* =====================================================================
          ACTIVE CASH DRAW PRIZE CARDS ($100,000 | $30,000 | $6,000 | $100)
         ===================================================================== */}
      <section data-testid="active-cash-draws-section" className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              <h2 className="text-xl sm:text-2xl font-black text-content-primary">
                {(isAr ? raffleCms?.active_draws_title_ar : raffleCms?.active_draws_title_en) ||
                  t('tabActive')}
              </h2>
            </div>
            {(isAr ? raffleCms?.active_draws_subtitle_ar : raffleCms?.active_draws_subtitle_en) && (
              <p className="text-xs sm:text-sm text-content-secondary ps-7">
                {isAr ? raffleCms?.active_draws_subtitle_ar : raffleCms?.active_draws_subtitle_en}
              </p>
            )}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-96 rounded-2xl bg-muted/30 border border-border"
              />
            ))}
          </div>
        ) : orderedActiveDraws.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl bg-muted/20 border border-border space-y-1.5">
            <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm font-bold text-content-primary">
              {(isAr ? raffleCms?.empty_draws_title_ar : raffleCms?.empty_draws_title_en) ||
                t('emptyActive')}
            </p>
            {(isAr ? raffleCms?.empty_draws_desc_ar : raffleCms?.empty_draws_desc_en) && (
              <p className="text-xs text-content-secondary max-w-md mx-auto">
                {isAr ? raffleCms?.empty_draws_desc_ar : raffleCms?.empty_draws_desc_en}
              </p>
            )}
          </div>
        ) : (
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 items-start">
            {orderedActiveDraws.map((draw) => {
              const isHighlighted = targetedActiveDraw?.id === draw.id;
              return (
                <div
                  key={draw.id}
                  id={`draw-card-${draw.id}`}
                  className={`w-[88vw] max-w-sm sm:w-auto sm:max-w-none shrink-0 snap-center flex rounded-2xl transition-all ${
                    isHighlighted ? 'ring-2 ring-primary shadow-xl shadow-primary/15' : ''
                  }`}
                >
                  <DrawCard
                    draw={draw}
                    serverTimeUtc={serverTimeUtc}
                    className="w-full"
                    isTermsOpen={openTermsDrawId === draw.id}
                    onToggleTerms={() =>
                      setOpenTermsDrawId(openTermsDrawId === draw.id ? null : draw.id)
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* =====================================================================
          LAST 10 CASH DRAW WINNERS SECTION (آخر 10 فائزين في السحوبات النقدية)
         ===================================================================== */}
      {drawContent?.is_visible !== false && (
      <section
        id="hall-of-fame"
        data-ui="hall-of-fame-table"
        aria-label={isAr ? 'آخر 10 فائزين في السحوبات' : 'Last 10 Draw Winners'}
        className="scroll-mt-24 rounded-2xl bg-surface border border-border-subtle p-5 sm:p-7 space-y-6 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
          <div className="space-y-1">
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-brand-gold">
              {(isAr ? drawContent?.hall_of_fame_badge_ar : drawContent?.hall_of_fame_badge_en) ||
                (isAr ? 'سجل الشرف الموثق • آخر 10 فائزين' : 'Verified Hall of Fame • Last 10 Winners')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-content-primary flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-brand-gold shrink-0" />
              <span>
                {(isAr ? drawContent?.hall_of_fame_title_ar : drawContent?.hall_of_fame_title_en) ||
                  (isAr
                    ? 'آخر 10 فائزين في السحوبات النقدية'
                    : 'Last 10 Cash Draw Winners')}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-content-secondary">
              {(isAr ? drawContent?.hall_of_fame_subtitle_ar : drawContent?.hall_of_fame_subtitle_en) ||
                (isAr
                  ? 'قائمة أحدث 10 فائزين معتمدين مع أرقام التذاكر الفائزة (#KNZ) وقيمة الجائزة النقدية بالدولار.'
                  : 'The latest 10 certified winners with their winning #KNZ ticket serials and USD cash prize values.')}
            </p>
          </div>
          <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-emerald-400">
            {(isAr ? drawContent?.verified_badge_ar : drawContent?.verified_badge_en) ||
              (isAr ? 'تم التوثيق والتسليم الرسمي 100%' : '100% Officially Verified & Delivered')}
          </span>
        </div>

        {/* Compact Responsive Table of Last 10 Winners */}
        {isLoadingConcluded ? (
          <div className="h-64 rounded-xl bg-muted/20 border border-border-subtle animate-pulse" />
        ) : last10Winners.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-xl bg-surface-secondary/40 border border-border-subtle">
            <p className="text-sm font-medium text-content-secondary">
              {(isAr ? drawContent?.empty_winners_ar : drawContent?.empty_winners_en) ||
                t('emptyConcluded')}
            </p>
          </div>
        ) : (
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
                  const isRowHighlighted = highlightedDrawId === item.id;
                  return (
                    <tr
                      key={item.id}
                      data-testid={`hall-of-fame-winner-row-${idx + 1}`}
                      className={`even:bg-surface-secondary/30 hover:bg-surface-secondary/60 transition-colors ${
                        isRowHighlighted ? 'bg-amber-500/10 ring-1 ring-amber-500/40' : ''
                      }`}
                    >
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
                            : item.tier === 'hourly'
                              ? t('tierHourly')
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
                            <span>
                              {item.winner?.prize_delivered
                                ? t('prizeDelivered')
                                : t('prizeProcessing')}
                            </span>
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
      </section>
      )}
    </div>
  );
}

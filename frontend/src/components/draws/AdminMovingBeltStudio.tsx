'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { useAdminSession } from '@/hooks/admin/useAdminSession';
import { apiClient } from '@/lib/api-client';
import { AppImage } from '@/components/ui/AppImage';
import {
  DrawItem,
  DrawTier,
  AdminBeltPoolData,
  AdminBeltWinnerPayload,
  ConcludedDrawItem,
} from '@/types/draws';
import {
  Ticket,
  Play,
  CheckCircle2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export const TOTAL_BELT_SLOTS = 84;
export const LANDING_INDEX = 64;
export const CARD_WIDTH_PX = 136;
export const CARD_GAP_PX = 10;
export const SLOT_STRIDE_PX = CARD_WIDTH_PX + CARD_GAP_PX; // 146px

export type BeltPhase = 'idle' | 'typing' | 'rolling' | 'revealed';

interface AdminMovingBeltStudioProps {
  activeDraws: DrawItem[];
  onWinnerPublished?: (concludedDraw: ConcludedDrawItem) => void;
}

/**
 * 3-stage conveyor belt easing curve matching `moving belt.mp4`:
 * 1) 0.00 -> 0.14: Slow heavy conveyor start (quadratic acceleration)
 * 2) 0.14 -> 0.38: High-speed cruise
 * 3) 0.38 -> 1.00: Long, smooth, suspenseful cubic-quartic friction deceleration
 */
export function beltConveyorEase(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;

  const t1 = 0.14;
  const t2 = 0.38;
  // Velocity continuity constants:
  // Area1 = 0.5 * vPeak * t1
  // Area2 = vPeak * (t2 - t1)
  // Area3 = (vPeak / 4) * (1 - t2)  (for quartic deceleration 1 - (1 - u)^4 whose initial slope is 4)
  // Total = vPeak * (0.07 + 0.24 + 0.155) = 0.465 * vPeak = 1 => vPeak = 1 / 0.465
  const vPeak = 1 / 0.465;
  const x1 = 0.5 * vPeak * t1; // ~0.1505
  const x2 = x1 + vPeak * (t2 - t1); // ~0.6667

  if (t < t1) {
    const u = t / t1;
    return x1 * u * u;
  }

  if (t < t2) {
    return x1 + vPeak * (t - t1);
  }

  const u = (t - t2) / (1 - t2);
  const decel = 1 - Math.pow(1 - u, 4);
  return x2 + (1 - x2) * decel;
}

const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function buildStandardBeltSerial(seed: number, yearShort: string = '26'): string {
  let state = (seed * 2654435761) >>> 0;
  let blockA = '';
  let blockB = '';
  for (let i = 0; i < 4; i++) {
    state = (state * 1664525 + 1013904223) >>> 0;
    blockA += CROCKFORD_ALPHABET[state % 32];
  }
  for (let i = 0; i < 4; i++) {
    state = (state * 22695477 + 1) >>> 0;
    blockB += CROCKFORD_ALPHABET[state % 32];
  }
  return `#KNZ-${yearShort}-${blockA}-${blockB}`;
}

export function sanitizeBeltTicketSerial(raw: string, fallbackIndex: number = 1): string {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) {
    return buildStandardBeltSerial(fallbackIndex);
  }
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (withHash.startsWith('#KNZ-ADM-') || withHash.startsWith('#KNZ-2026-')) {
    let hashSeed = fallbackIndex;
    for (let i = 0; i < withHash.length; i++) {
      hashSeed = (hashSeed * 31 + withHash.charCodeAt(i)) >>> 0;
    }
    return buildStandardBeltSerial(hashSeed || fallbackIndex);
  }
  return withHash;
}

/**
 * Guarantees 84 strictly unique #KNZ-... ticket serials with the winning serial placed
 * exclusively at LANDING_INDEX = 64 (never at start 0..15, center 3..8, or end 75..83).
 */
export function ensureUniqueBeltSerials(
  rawTickets: string[],
  winningSerial: string,
  totalSlots: number = TOTAL_BELT_SLOTS,
  landingIndex: number = LANDING_INDEX
): string[] {
  const cleanWinner = sanitizeBeltTicketSerial(winningSerial, 7749);
  const used = new Set<string>([cleanWinner]);
  const nonWinners: string[] = [];

  for (let idx = 0; idx < rawTickets.length; idx++) {
    const normalized = sanitizeBeltTicketSerial(rawTickets[idx], idx + 100);
    if (normalized.length > 1 && !used.has(normalized)) {
      used.add(normalized);
      nonWinners.push(normalized);
    }
  }

  let fallbackSeed = 1041;
  while (nonWinners.length < totalSlots - 1) {
    const candidate = buildStandardBeltSerial(fallbackSeed);
    fallbackSeed += 17;
    if (!used.has(candidate)) {
      used.add(candidate);
      nonWinners.push(candidate);
    }
  }

  const result: string[] = [];
  let cursor = 0;
  for (let i = 0; i < totalSlots; i++) {
    if (i === landingIndex) {
      result.push(cleanWinner);
    } else {
      result.push(nonWinners[cursor++]);
    }
  }

  return result;
}

export function AdminMovingBeltStudio({
  activeDraws,
  onWinnerPublished,
}: AdminMovingBeltStudioProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const {
    isAuthenticated,
    isUnauthenticated,
    isForbidden,
    isLoading: isAdminSessionLoading,
    can,
  } = useAdminSession();

  const isAdmin =
    isAuthenticated &&
    !isUnauthenticated &&
    !isForbidden &&
    can('manage_platform_settings');

  const [selectedTier, setSelectedTier] = useState<'hourly' | 'daily' | 'weekly' | 'monthly'>('daily');
  const [timeoutSeconds, setTimeoutSeconds] = useState<number>(12);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [phase, setPhase] = useState<BeltPhase>('idle');
  const [typingCharsCount, setTypingCharsCount] = useState<number>(0);
  const [beltTickets, setBeltTickets] = useState<string[]>(() =>
    ensureUniqueBeltSerials([], '#KNZ-26-7K4M-9P2X', TOTAL_BELT_SLOTS, LANDING_INDEX)
  );
  const [winnerPayload, setWinnerPayload] = useState<AdminBeltWinnerPayload | null>(null);
  const [activeCenterSlotIndex, setActiveCenterSlotIndex] = useState<number>(4);
  const [showWinnerOverlay, setShowWinnerOverlay] = useState<boolean>(false);
  const [concludedDrawIds, setConcludedDrawIds] = useState<Record<string, boolean>>({});

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const typingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastTickTimeRef = useRef<number>(0);
  const phaseRef = useRef<BeltPhase>('idle');
  phaseRef.current = phase;
  const isStartingRef = useRef<boolean>(false);
  const activeSpinIdRef = useRef<string | null>(null);
  const activeDrawsRef = useRef<DrawItem[]>(activeDraws);
  activeDrawsRef.current = activeDraws;

  // Strict per-tier matching: never fall back to another tier's draw when a tier has concluded/disappeared
  const hourlyDraw = useMemo(
    () => activeDraws.find((d) => d.tier === 'hourly') ?? null,
    [activeDraws]
  );
  const dailyDraw = useMemo(
    () => activeDraws.find((d) => d.tier === 'daily') ?? null,
    [activeDraws]
  );
  const weeklyDraw = useMemo(
    () => activeDraws.find((d) => d.tier === 'weekly') ?? null,
    [activeDraws]
  );
  const monthlyDraw = useMemo(
    () => activeDraws.find((d) => d.tier === 'monthly') ?? null,
    [activeDraws]
  );

  const selectedDraw =
    selectedTier === 'monthly'
      ? monthlyDraw
      : selectedTier === 'weekly'
        ? weeklyDraw
        : selectedTier === 'hourly'
          ? hourlyDraw
          : dailyDraw;

  const selectedDrawId = selectedDraw?.id ?? null;
  const isSelectedDrawConcluded = Boolean(
    selectedDraw &&
      (selectedDraw.status === 'completed' ||
        Boolean(selectedDraw.concluded_at) ||
        Boolean(concludedDrawIds[selectedDraw.id]))
  );

  const selectedDrawRef = useRef<DrawItem | null>(selectedDraw);
  selectedDrawRef.current = selectedDraw;
  const selectedTierRef = useRef<'hourly' | 'daily' | 'weekly' | 'monthly'>(selectedTier);
  selectedTierRef.current = selectedTier;

  const tierValuationUsd =
    selectedDraw?.prize?.valuation_usd ??
    (selectedTier === 'monthly'
      ? 100000
      : selectedTier === 'weekly'
        ? 30000
        : selectedTier === 'hourly'
          ? 100
          : 6000);

  const tierAccentColor =
    selectedTier === 'monthly'
      ? 'text-amber-500 dark:text-amber-400'
      : selectedTier === 'weekly'
        ? 'text-emerald-600 dark:text-emerald-400'
        : selectedTier === 'hourly'
          ? 'text-violet-600 dark:text-violet-400'
          : 'text-blue-600 dark:text-blue-400';

  const getAudioContext = useCallback((): AudioContext | null => {
    if (isMuted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, [isMuted]);

  const playTypewriterClick = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1350, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + 0.018);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.018);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.02);
    } catch {
      // Ignore audio errors when browser blocks autoplay
    }
  }, [getAudioContext]);

  const playBeltTick = useCallback(
    (progressRatio: number) => {
      const ctx = getAudioContext();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const baseFreq = 920 - progressRatio * 340;
        osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.028);
        gain.gain.setValueAtTime(0.065, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.032);
      } catch {
        // Ignore audio errors
      }
    },
    [getAudioContext]
  );

  const playWinnerFanfare = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startAt = ctx.currentTime + idx * 0.085;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startAt);
        gain.gain.setValueAtTime(0.08, startAt);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 0.46);
      });
    } catch {
      // Ignore audio errors
    }
  }, [getAudioContext]);

  const stopAnimations = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (typingIntervalRef.current !== null) {
      clearInterval(typingIntervalRef.current);
      typingIntervalRef.current = null;
    }
  }, []);

  const resetBeltToIdle = useCallback(() => {
    stopAnimations();
    setPhase('idle');
    setTypingCharsCount(0);
    setShowWinnerOverlay(false);
    setActiveCenterSlotIndex(4);
    if (stripRef.current) {
      stripRef.current.style.transform = 'translate3d(0px, 0, 0)';
    }
  }, [stopAnimations]);

  const tierValuationUsdRef = useRef<number>(tierValuationUsd);
  tierValuationUsdRef.current = tierValuationUsd;

  // Pre-fetch the draw's belt pool when Admin switches tiers or mounts
  const fetchBeltPoolForSelectedDraw = useCallback(async (): Promise<{
    tickets: string[];
    winner: AdminBeltWinnerPayload;
  } | null> => {
    const currentDraw = selectedDrawRef.current;
    const currentValuationUsd = tierValuationUsdRef.current;

    if (!isAdmin) {
      try {
        const publicRes = await apiClient<{
          live_spin?: {
            status?: string;
            spin_id?: string | null;
            tier?: 'hourly' | 'daily' | 'weekly' | 'monthly';
            winning_ticket_serial?: string;
            winner_masked_name?: string;
            winner_governorate?: string;
            prize_title_ar?: string;
            prize_title_en?: string;
            prize_valuation_usd?: number;
            valuation_usd?: number;
            belt_tickets?: string[];
            tickets?: string[];
            belt_spin_seconds?: number;
            winner?: AdminBeltWinnerPayload;
          } | null;
        }>('/draws/live-belt');
        const spin = publicRes?.live_spin;
        if (!spin || spin.status !== 'spinning' || !spin.spin_id) {
          return null;
        }
        const rawWinningSerial =
          spin.winner?.winning_ticket_serial || spin.winning_ticket_serial || '';
        if (!rawWinningSerial.trim()) {
          return null;
        }
        const rawTickets = spin.belt_tickets || spin.tickets || [];
        const normalizedWinnerSerial = sanitizeBeltTicketSerial(rawWinningSerial, 7749);
        const uniqueTickets = ensureUniqueBeltSerials(
          rawTickets,
          normalizedWinnerSerial,
          TOTAL_BELT_SLOTS,
          LANDING_INDEX
        );
        const spinSeconds = Math.max(
          3,
          Math.min(120, Number(spin.belt_spin_seconds ?? spin.winner?.belt_spin_seconds ?? 12) || 12)
        );
        const resolvedPublicWinner: AdminBeltWinnerPayload = {
          winning_ticket_serial: normalizedWinnerSerial,
          selection_mode: spin.winner?.selection_mode || 'targeted',
          masked_name:
            spin.winner?.masked_name ||
            spin.winner_masked_name ||
            (isAr ? 'أحمد م***' : 'Ahmed M***'),
          governorate:
            spin.winner?.governorate ||
            spin.winner_governorate ||
            (isAr ? 'بغداد' : 'Baghdad'),
          country_code: spin.winner?.country_code || 'SD',
          belt_spin_seconds: spinSeconds,
          prize_valuation_usd:
            spin.winner?.prize_valuation_usd ||
            spin.prize_valuation_usd ||
            spin.valuation_usd ||
            currentValuationUsd,
          prize_title_ar:
            spin.winner?.prize_title_ar || spin.prize_title_ar || 'جائزة نقدية كبرى',
          prize_title_en:
            spin.winner?.prize_title_en || spin.prize_title_en || 'Grand Cash Prize',
        };
        setBeltTickets(uniqueTickets);
        setWinnerPayload(resolvedPublicWinner);
        setTimeoutSeconds(spinSeconds);
        return { tickets: uniqueTickets, winner: resolvedPublicWinner };
      } catch {
        return null;
      }
    }

    if (!currentDraw?.id) {
      return null;
    }

    try {
      const pool = await apiClient<AdminBeltPoolData>(
        `/admin/draws/${currentDraw.id}/belt-pool`
      );
      if (!pool.winner?.winning_ticket_serial) {
        return null;
      }
      const normalizedWinnerSerial = sanitizeBeltTicketSerial(
        pool.winner.winning_ticket_serial,
        7749
      );
      const uniqueTickets = ensureUniqueBeltSerials(
        pool.belt_tickets || [],
        normalizedWinnerSerial,
        TOTAL_BELT_SLOTS,
        LANDING_INDEX
      );
      const resolvedWinner: AdminBeltWinnerPayload = {
        ...pool.winner,
        winning_ticket_serial: normalizedWinnerSerial,
      };
      const configuredSpinSeconds = Math.max(
        3,
        Math.min(120, Number(resolvedWinner.belt_spin_seconds ?? 12) || 12)
      );
      setBeltTickets(uniqueTickets);
      setWinnerPayload(resolvedWinner);
      setTimeoutSeconds(configuredSpinSeconds);
      return { tickets: uniqueTickets, winner: resolvedWinner };
    } catch {
      return null;
    }
  }, [isAdmin, isAr]);

  const fetchBeltPoolRef = useRef(fetchBeltPoolForSelectedDraw);
  fetchBeltPoolRef.current = fetchBeltPoolForSelectedDraw;
  const lastAdminTargetKeyRef = useRef<string | null>(null);

  // Only reset & pre-fetch when the Admin explicitly changes tier or switches to a different draw ID.
  // Never reset to idle when React Query refetches updated status for the exact same draw ID after winning.
  useEffect(() => {
    if (!isAdmin) {
      lastAdminTargetKeyRef.current = null;
      return;
    }
    const targetKey = `${selectedTier}:${selectedDrawId ?? 'none'}`;
    if (lastAdminTargetKeyRef.current === targetKey) {
      return;
    }
    lastAdminTargetKeyRef.current = targetKey;
    resetBeltToIdle();
    if (selectedDrawId) {
      void fetchBeltPoolRef.current();
    }
  }, [isAdmin, selectedTier, selectedDrawId, resetBeltToIdle]);

  // Clean up timers & audio strictly on component unmount (never mid-spin during activeDraws refetch)
  useEffect(() => {
    return () => {
      stopAnimations();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopAnimations]);

  const publishLiveWinnerToHallOfFame = useCallback(
    async (
      winner: AdminBeltWinnerPayload,
      drawSnapshot: DrawItem | null,
      tierSnapshot: 'hourly' | 'daily' | 'weekly' | 'monthly',
      spinId: string | null
    ) => {
      const effectiveUsd = winner.prize_valuation_usd || tierValuationUsdRef.current;
      const defaultTitleAr =
        tierSnapshot === 'monthly'
          ? 'السحب الشهري الكبير ($100,000 كاش)'
          : tierSnapshot === 'weekly'
            ? 'السحب الأسبوعي ($30,000 كاش)'
            : tierSnapshot === 'hourly'
              ? 'السحب الساعي ($100 كاش)'
              : 'السحب اليومي ($6,000 كاش)';
      const defaultTitleEn =
        tierSnapshot === 'monthly'
          ? 'Monthly Grand Draw ($100,000 Cash)'
          : tierSnapshot === 'weekly'
            ? 'Weekly Draw ($30,000 Cash)'
            : tierSnapshot === 'hourly'
              ? 'Hourly Draw ($100 Cash)'
              : 'Daily Draw ($6,000 Cash)';

      const optimisticConcluded: ConcludedDrawItem = {
        id: drawSnapshot
          ? `live-${drawSnapshot.id}-${winner.winning_ticket_serial}`
          : `live-${tierSnapshot}-${winner.winning_ticket_serial}`,
        tier: tierSnapshot as DrawTier,
        title: drawSnapshot?.title || (isAr ? defaultTitleAr : defaultTitleEn),
        concluded_at: new Date().toISOString(),
        broadcast_replay_url: drawSnapshot?.broadcast_url ?? null,
        prize: {
          title: isAr ? winner.prize_title_ar : winner.prize_title_en,
          valuation_usd: effectiveUsd,
          display_iqd_label: `$${effectiveUsd.toLocaleString()} USD`,
          image_url: drawSnapshot?.prize?.image_url || '/images/prizes/cash-daily.webp',
        },
        winner: {
          winning_ticket_serial: winner.winning_ticket_serial,
          masked_name: winner.masked_name,
          country_code: winner.country_code || 'SD',
          governorate: winner.governorate || 'SD',
          prize_delivered: false,
          selection_mode: winner.selection_mode,
        },
      };

      if (drawSnapshot?.id) {
        setConcludedDrawIds((prev) =>
          prev[drawSnapshot.id] ? prev : { ...prev, [drawSnapshot.id]: true }
        );
      }

      // Immediately update UI table #1
      onWinnerPublished?.(optimisticConcluded);

      if (!isAdmin || !drawSnapshot?.id) {
        return;
      }

      const requestPayload = JSON.stringify({
        spin_id: spinId ?? undefined,
        winning_ticket_serial: winner.winning_ticket_serial,
        winner_masked_name: winner.masked_name,
        winner_governorate: winner.governorate,
        country_code: winner.country_code || 'SD',
        selection_mode: winner.selection_mode,
        tier: tierSnapshot,
        prize_valuation_usd: effectiveUsd,
        prize_title_ar: winner.prize_title_ar,
        prize_title_en: winner.prize_title_en,
      });

      try {
        const res = await apiClient<{ concluded_draw: ConcludedDrawItem }>(
          `/admin/draws/${drawSnapshot.id}/execute-live`,
          {
            method: 'POST',
            body: requestPayload,
          }
        );
        if (res?.concluded_draw) {
          onWinnerPublished?.(res.concluded_draw);
        }
      } catch {
        // Optimistic update already applied at #1
      }
    },
    [isAdmin, isAr, onWinnerPublished]
  );

  /**
   * Step 2: Run the Left-to-Right (→) Moving Belt Conveyor Animation
   * In `flex-row-reverse` inside a right-aligned strip (`justify-start` from right edge),
   * card `i` starts at `right = i * SLOT_STRIDE_PX` (i.e. extending to the LEFT as `i` increases).
   * Translating the strip by `+Xpx` moves all cards Left-to-Right (→) across the viewport
   * until `LANDING_INDEX = 64` stops dead-center under the pointer needle (`▼` / `▲`).
   */
  const startStep2MovingBeltRoll = useCallback(
    (
      winner: AdminBeltWinnerPayload,
      drawSnapshot: DrawItem | null,
      tierSnapshot: 'hourly' | 'daily' | 'weekly' | 'monthly',
      spinId: string | null
    ) => {
      setPhase('rolling');
      const viewportWidth = viewportRef.current?.clientWidth || 960;
      const spinDurationSec = Math.max(
        3,
        Math.min(120, Number(winner.belt_spin_seconds ?? timeoutSeconds) || 12)
      );
      const durationMs = spinDurationSec * 1000;

      // With flex-row-reverse anchored at the right edge of the viewport:
      // Card i center relative to viewport right edge = -(i * SLOT_STRIDE_PX + CARD_WIDTH_PX / 2).
      // Viewport center relative to viewport right edge = -(viewportWidth / 2).
      // Positive translate3d(+targetTranslatePx, 0, 0) shifts Card[LANDING_INDEX] from off-screen left into viewport center:
      const targetTranslatePx =
        LANDING_INDEX * SLOT_STRIDE_PX + CARD_WIDTH_PX / 2 - viewportWidth / 2;

      const startTime = performance.now();
      let lastCrossedSlot = 4;
      lastTickTimeRef.current = 0;

      const stepFrame = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        const eased = beltConveyorEase(t);
        const currentTranslatePx = eased * targetTranslatePx;

        if (stripRef.current) {
          stripRef.current.style.transform = `translate3d(${currentTranslatePx.toFixed(2)}px, 0, 0)`;
        }

        // Determine which card index is currently under the center needle (pure math, zero React state re-render during roll)
        const rawCenterIdx = Math.round(
          (currentTranslatePx + viewportWidth / 2 - CARD_WIDTH_PX / 2) / SLOT_STRIDE_PX
        );
        const clampedCenterIdx = Math.max(0, Math.min(TOTAL_BELT_SLOTS - 1, rawCenterIdx));

        if (clampedCenterIdx !== lastCrossedSlot) {
          lastCrossedSlot = clampedCenterIdx;
          if (now - lastTickTimeRef.current >= 65) {
            lastTickTimeRef.current = now;
            playBeltTick(t);
          }
        }

        if (t < 1) {
          rafRef.current = requestAnimationFrame(stepFrame);
        } else {
          // Step 3: Lock on LANDING_INDEX = 64, play fanfare, open 3D Flipping Winner Card Popup, and publish to #1
          setActiveCenterSlotIndex(LANDING_INDEX);
          setPhase('revealed');
          setShowWinnerOverlay(true);
          playWinnerFanfare();
          void publishLiveWinnerToHallOfFame(winner, drawSnapshot, tierSnapshot, spinId);
        }
      };

      rafRef.current = requestAnimationFrame(stepFrame);
    },
    [playBeltTick, playWinnerFanfare, publishLiveWinnerToHallOfFame, timeoutSeconds]
  );

  const triggerThreeStepSpinWithPool = useCallback(
    (
      tickets: string[],
      winner: AdminBeltWinnerPayload,
      drawSnapshot: DrawItem | null = null,
      tierSnapshot: 'hourly' | 'daily' | 'weekly' | 'monthly' = selectedTierRef.current,
      spinId: string | null = null
    ) => {
      stopAnimations();
      setShowWinnerOverlay(false);
      if (stripRef.current) {
        stripRef.current.style.transform = 'translate3d(0px, 0, 0)';
      }

      const maxSerialLen = Math.max(...tickets.map((s) => s.length), 14);

      // Step 1: Typewriter Reveal (# -> #K -> #KNZ-...)
      setPhase('typing');
      setTypingCharsCount(1);

      let currentLen = 1;
      typingIntervalRef.current = setInterval(() => {
        currentLen += 1;
        setTypingCharsCount(currentLen);
        playTypewriterClick();

        if (currentLen >= maxSerialLen) {
          if (typingIntervalRef.current) {
            clearInterval(typingIntervalRef.current);
            typingIntervalRef.current = null;
          }
          // Immediately transition from Step 1 (Typewriter) into Step 2 (Moving Belt Roll)
          startStep2MovingBeltRoll(winner, drawSnapshot, tierSnapshot, spinId);
        }
      }, 95);
    },
    [playTypewriterClick, startStep2MovingBeltRoll, stopAnimations]
  );

  const triggerSpinRef = useRef(triggerThreeStepSpinWithPool);
  triggerSpinRef.current = triggerThreeStepSpinWithPool;

  /**
   * Trigger the 3-Step Spin Sequence (Admin manual start only):
   * Step 1 (Typewriter serial reveal across all cards) -> Step 2 (Left-to-Right Moving Belt Roll) -> Step 3 (3D Flipping Winner Card Overlay)
   */
  const handleStartLiveDraw = useCallback(async () => {
    const currentDraw = selectedDrawRef.current;
    const currentTier = selectedTierRef.current;

    if (
      !isAdmin ||
      isStartingRef.current ||
      phaseRef.current === 'typing' ||
      phaseRef.current === 'rolling' ||
      !currentDraw?.id ||
      currentDraw.status === 'completed' ||
      Boolean(currentDraw.concluded_at) ||
      Boolean(concludedDrawIds[currentDraw.id])
    ) {
      return;
    }

    isStartingRef.current = true;
    try {
      const pool = await fetchBeltPoolRef.current();
      if (!pool) {
        return;
      }

      const { tickets, winner } = pool;
      const spinId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `spin-${currentDraw.id}-${Date.now()}`;
      activeSpinIdRef.current = spinId;

      void apiClient('/admin/draws/live-belt/broadcast', {
        method: 'POST',
        body: JSON.stringify({
          spin_id: spinId,
          draw_id: currentDraw.id,
          tier: currentTier,
          winning_ticket_serial: winner.winning_ticket_serial,
          winner_masked_name: winner.masked_name,
          winner_governorate: winner.governorate,
          prize_valuation_usd: winner.prize_valuation_usd || tierValuationUsdRef.current,
          prize_title_ar: winner.prize_title_ar,
          prize_title_en: winner.prize_title_en,
          belt_spin_seconds: winner.belt_spin_seconds || timeoutSeconds,
          belt_tickets: tickets,
        }),
      }).catch(() => {});

      triggerSpinRef.current(tickets, winner, currentDraw, currentTier, spinId);
    } finally {
      isStartingRef.current = false;
    }
  }, [concludedDrawIds, isAdmin, timeoutSeconds]);

  // Public Live Belt Sync for non-admin viewers on /draws & /raffle
  const lastSeenSpinIdRef = useRef<string | null>(null);
  const pollPublicLiveBeltOnce = useCallback(async () => {
    try {
      const res = await apiClient<{
        live_spin: {
          status?: string;
          spin_id?: string | null;
          draw_id?: string | null;
          tier?: 'hourly' | 'daily' | 'weekly' | 'monthly';
          winning_ticket_serial?: string;
          winner_masked_name?: string;
          winner_governorate?: string;
          prize_title_ar?: string;
          prize_title_en?: string;
          prize_valuation_usd?: number;
          valuation_usd?: number;
          belt_spin_seconds?: number;
          belt_tickets?: string[];
          tickets?: string[];
          winner?: AdminBeltWinnerPayload;
        } | null;
      }>('/draws/live-belt');

      const spin = res?.live_spin;
      // Only animate while a broadcast is actively 'spinning' with a new unseen spin_id
      if (!spin?.spin_id || spin.status !== 'spinning') return;
      if (lastSeenSpinIdRef.current === spin.spin_id) return;

      const rawWinningSerial =
        spin.winner?.winning_ticket_serial || spin.winning_ticket_serial || '';
      if (!rawWinningSerial.trim()) return;

      lastSeenSpinIdRef.current = spin.spin_id;

      const resolvedTier = spin.tier || selectedTierRef.current;
      if (spin.tier) {
        setSelectedTier(spin.tier);
      }

      const normalizedWinnerSerial = sanitizeBeltTicketSerial(rawWinningSerial, 7749);
      const uniqueTickets = ensureUniqueBeltSerials(
        spin.belt_tickets || spin.tickets || [],
        normalizedWinnerSerial,
        TOTAL_BELT_SLOTS,
        LANDING_INDEX
      );
      const spinSeconds = Math.max(
        3,
        Math.min(120, Number(spin.belt_spin_seconds ?? spin.winner?.belt_spin_seconds ?? 12) || 12)
      );
      const resolvedPublicWinner: AdminBeltWinnerPayload = {
        winning_ticket_serial: normalizedWinnerSerial,
        selection_mode: spin.winner?.selection_mode || 'targeted',
        masked_name:
          spin.winner?.masked_name ||
          spin.winner_masked_name ||
          (isAr ? 'أحمد م***' : 'Ahmed M***'),
        governorate:
          spin.winner?.governorate ||
          spin.winner_governorate ||
          (isAr ? 'الخرطوم' : 'Khartoum'),
        country_code: spin.winner?.country_code || 'SD',
        belt_spin_seconds: spinSeconds,
        prize_valuation_usd:
          spin.winner?.prize_valuation_usd ||
          spin.prize_valuation_usd ||
          spin.valuation_usd ||
          tierValuationUsdRef.current,
        prize_title_ar:
          spin.winner?.prize_title_ar || spin.prize_title_ar || 'جائزة نقدية كبرى',
        prize_title_en:
          spin.winner?.prize_title_en || spin.prize_title_en || 'Grand Cash Prize',
      };

      setBeltTickets(uniqueTickets);
      setWinnerPayload(resolvedPublicWinner);
      setTimeoutSeconds(spinSeconds);
      triggerSpinRef.current(uniqueTickets, resolvedPublicWinner, null, resolvedTier, spin.spin_id);
    } catch {
      // Ignore transient polling errors
    }
  }, [isAr]);

  const pollPublicLiveBeltRef = useRef(pollPublicLiveBeltOnce);
  pollPublicLiveBeltRef.current = pollPublicLiveBeltOnce;

  useEffect(() => {
    if (isAdmin || isAdminSessionLoading) return;

    let isCancelled = false;
    const runPoll = async () => {
      if (isCancelled) return;
      await pollPublicLiveBeltRef.current();
    };

    void runPoll();
    const intervalId = setInterval(() => {
      void runPoll();
    }, 3000);
    return () => {
      isCancelled = true;
      clearInterval(intervalId);
    };
  }, [isAdmin, isAdminSessionLoading]);

  // One-shot focus & sync when arriving from an Imminent / Live Draw Notification (?autospin=1 or #admin-moving-belt-studio or knzin:focus-moving-belt).
  // Strictly consumed once per notification key and never re-triggered by phase transitions or activeDraws refetches.
  const consumedAutoSpinKeysRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (typeof window === 'undefined' || isAdminSessionLoading) return;

    const activateBeltFromNotification = (customDetail?: {
      drawId?: string | null;
      tier?: string | null;
      autospin?: boolean;
    }) => {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      const tierParam = (customDetail?.tier || params.get('tier') || '') as DrawTier;
      const drawParam = customDetail?.drawId || params.get('draw') || '';
      const hasUrlAutoSpin =
        params.get('autospin') === '1' ||
        hash === '#admin-moving-belt-studio' ||
        hash === '#moving-belt';
      const shouldAutoSpin = customDetail?.autospin === true || hasUrlAutoSpin;

      if (
        tierParam &&
        (['hourly', 'daily', 'weekly', 'monthly'] as DrawTier[]).includes(tierParam)
      ) {
        setSelectedTier(tierParam);
      } else if (drawParam && activeDrawsRef.current.length > 0) {
        const matched = activeDrawsRef.current.find((d) => d.id === drawParam);
        if (matched) {
          setSelectedTier(matched.tier);
        }
      }

      if (!shouldAutoSpin) return;

      // Clean one-shot autospin query param & belt hash so re-renders or refreshes never replay a draw
      if (hasUrlAutoSpin) {
        params.delete('autospin');
        const nextSearch = params.toString();
        const nextHash =
          hash === '#admin-moving-belt-studio' || hash === '#moving-belt' ? '' : hash;
        const cleanedUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${nextHash}`;
        try {
          window.history.replaceState(null, '', cleanedUrl);
        } catch {
          // Ignore restricted history API environments
        }
      }

      requestAnimationFrame(() => {
        const beltEl =
          viewportRef.current ||
          document.getElementById('admin-moving-belt-studio') ||
          (document.querySelector('[data-testid="moving-belt-viewport"]') as HTMLElement | null);
        if (beltEl) {
          beltEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });

      const spinKey = `${drawParam || 'any'}:${tierParam || selectedTierRef.current}`;
      if (consumedAutoSpinKeysRef.current.has(spinKey)) {
        return;
      }
      consumedAutoSpinKeysRef.current.add(spinKey);

      // Admins always trigger live draws intentionally via the Start button (never auto-executed in a loop).
      // Non-admin public viewers perform a single immediate sync with /draws/live-belt if a live spin is active.
      if (!isAdmin && phaseRef.current !== 'typing' && phaseRef.current !== 'rolling') {
        void pollPublicLiveBeltRef.current();
      }
    };

    activateBeltFromNotification();

    const handleCustomFocus = (ev: Event) => {
      const customEv = ev as CustomEvent<{
        drawId?: string | null;
        tier?: string | null;
        autospin?: boolean;
      }>;
      activateBeltFromNotification(customEv.detail || { autospin: true });
    };

    window.addEventListener('knzin:focus-moving-belt', handleCustomFocus);
    return () => {
      window.removeEventListener('knzin:focus-moving-belt', handleCustomFocus);
    };
  }, [isAdmin, isAdminSessionLoading]);

  const resolvedWinner: AdminBeltWinnerPayload = winnerPayload ?? {
    winning_ticket_serial: beltTickets[LANDING_INDEX] || '#KNZ-26-7K4M-9P2X',
    selection_mode: 'targeted',
    masked_name: isAr ? 'أحمد م***' : 'Ahmed M***',
    governorate: isAr ? 'بغداد' : 'Baghdad',
    country_code: 'IQ',
    belt_spin_seconds: timeoutSeconds,
    prize_valuation_usd: tierValuationUsd,
    prize_title_ar: selectedDraw?.prize?.title || 'جائزة نقدية كبرى',
    prize_title_en: selectedDraw?.prize?.title || 'Grand Cash Prize',
  };

  return (
    <section
      id="admin-moving-belt-studio"
      data-testid="admin-moving-belt-studio"
      aria-label={
        isAr
          ? 'شريط السحب النقدي المباشر'
          : 'Live Cash Draw Moving Belt'
      }
      className="relative w-full space-y-4"
    >
      {/* Keyframes for 3D Winner Card Flip (`rotateY`) & Dual Left/Right Party Popper Cannon Sprinkles */}
      <style>{`
        @keyframes knzinWinnerFlip3D {
          0% {
            opacity: 0;
            transform: perspective(1200px) scale(0.38) rotateY(-540deg) translateY(36px);
          }
          65% {
            opacity: 1;
            transform: perspective(1200px) scale(1.05) rotateY(15deg) translateY(-6px);
          }
          100% {
            opacity: 1;
            transform: perspective(1200px) scale(1) rotateY(0deg) translateY(0px);
          }
        }
        @keyframes knzinConfettiCannonBurst {
          0% {
            opacity: 0;
            transform: translate3d(0px, 0px, 0) scale(0.45) rotate(0deg);
          }
          12% {
            opacity: 1;
          }
          45% {
            opacity: 1;
            transform: translate3d(var(--burst-mid-x, 180px), var(--burst-peak-y, -240px), 0) scale(1) rotate(240deg);
          }
          100% {
            opacity: 0;
            transform: translate3d(var(--burst-end-x, 300px), var(--burst-end-y, 160px), 0) scale(0.85) rotate(620deg);
          }
        }
      `}</style>

      {/* Page-Level Studio Header & Controls (Rendered ONLY for Admin) */}
      {isAdmin && (
        <div className="space-y-3.5">
          {/* Row 1: Title + Active Prize Valuation on Start | Audio Toggle + Start Live Draw CTA on End */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-start">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-content-primary dark:text-white flex items-baseline gap-2.5 flex-wrap">
                <span>
                  {isAr
                    ? 'السحب النقدي البرمجي المباشر'
                    : 'Live Programmatic Cash Draw'}
                </span>
                <bdi
                  dir="ltr"
                  className={`font-mono tabular-nums text-xl sm:text-2xl font-black ${tierAccentColor}`}
                >
                  ${tierValuationUsd.toLocaleString()} USD
                </bdi>
              </h2>
            </div>

            {/* Action Controls: Audio Mute Toggle + Start Live Draw Button side-by-side */}
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                data-testid="belt-audio-mute-toggle"
                aria-label={isMuted ? (isAr ? 'تشغيل الصوت' : 'Unmute Audio') : (isAr ? 'كتم الصوت' : 'Mute Audio')}
                className="min-h-11 px-3.5 py-2 rounded-xl bg-surface-secondary dark:bg-[#151a2d] hover:bg-surface-elevated dark:hover:bg-[#1e253d] text-content-primary dark:text-slate-200 border border-border-subtle dark:border-white/10 inline-flex items-center justify-center gap-2 text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                )}
                <span>{isMuted ? (isAr ? 'صامت' : 'Muted') : (isAr ? 'صوت التكتكة مفعل' : 'Tick Audio On')}</span>
              </button>

              <button
                type="button"
                onClick={handleStartLiveDraw}
                disabled={
                  phase === 'typing' ||
                  phase === 'rolling' ||
                  !selectedDraw ||
                  isSelectedDrawConcluded
                }
                data-testid="belt-start-live-draw-btn"
                className="flex-1 sm:flex-initial min-h-11 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
              >
                {isSelectedDrawConcluded ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <Play className="w-4 h-4 fill-current shrink-0" />
                )}
                <span>
                  {phase === 'typing'
                    ? isAr
                      ? 'جاري كتابة أرقام التذاكر (#KNZ)...'
                      : 'Typing DB Ticket Serials (#KNZ)...'
                    : phase === 'rolling'
                      ? isAr
                        ? 'جاري دوران شريط السحب المباشر...'
                        : 'Rolling Live Draw Belt...'
                      : isSelectedDrawConcluded
                        ? isAr
                          ? 'تم إنهاء السحب وإعلان الفائز'
                          : 'Draw Concluded — Winner Announced'
                        : !selectedDraw
                          ? isAr
                            ? 'لا يوجد سحب نشط لهذه الفئة'
                            : 'No Active Draw for Tier'
                          : isAr
                            ? 'بدء السحب المباشر ▼'
                            : 'Start Live Draw ▼'}
                </span>
              </button>
            </div>
          </div>

          {/* Row 2: Symmetrical 4-Tier Segmented Switcher (2x2 on mobile, 4 equal columns on sm+) */}
          <div
            role="tablist"
            aria-label={isAr ? 'اختيار فئة السحب' : 'Select Draw Tier'}
            className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-surface-secondary/90 dark:bg-[#111522] border border-border-subtle dark:border-white/10 w-full"
          >
            {(
              [
                {
                  tier: 'hourly' as const,
                  labelAr: 'الساعي $100',
                  labelEn: 'Hourly $100',
                  activeClass: 'bg-violet-600 text-white shadow-xs',
                },
                {
                  tier: 'daily' as const,
                  labelAr: 'اليومي $6,000',
                  labelEn: 'Daily $6,000',
                  activeClass: 'bg-blue-600 text-white shadow-xs',
                },
                {
                  tier: 'weekly' as const,
                  labelAr: 'الأسبوعي $30,000',
                  labelEn: 'Weekly $30,000',
                  activeClass: 'bg-emerald-600 text-white shadow-xs',
                },
                {
                  tier: 'monthly' as const,
                  labelAr: 'الشهري $100,000',
                  labelEn: 'Monthly $100,000',
                  activeClass: 'bg-amber-500 text-slate-950 shadow-xs',
                },
              ] as const
            ).map((tab) => {
              const isActive = selectedTier === tab.tier;
              return (
                <button
                  key={tab.tier}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  disabled={phase === 'typing' || phase === 'rolling'}
                  onClick={() => setSelectedTier(tab.tier)}
                  data-testid={`belt-tier-tab-${tab.tier}`}
                  className={`w-full min-h-11 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                    isActive
                      ? tab.activeClass
                      : 'text-content-secondary dark:text-slate-300 hover:text-content-primary dark:hover:text-white hover:bg-surface-elevated/70 dark:hover:bg-white/5'
                  }`}
                >
                  <bdi dir="ltr">{isAr ? tab.labelAr : tab.labelEn}</bdi>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =======================================================================
          1:1 MOVING BELT CONVEYOR VIEWPORT (`moving belt.mp4` Match)
          - Fixed Center Needle (▼ top / ▲ bottom + vertical laser line)
          - 84 Uniform Flat Cards (`w-[136px] h-[128px]`, `gap-2.5`)
          - Dual-Theme Light & Dark Mode support with zero bottom/radial glows
         ======================================================================= */}
      <div className="relative">
        {/* Outer Conveyor Housing (Dual-Theme Slate Track, CSS layout/paint containment for mobile 60fps) */}
        <div
          ref={viewportRef}
          dir="ltr"
          data-testid="moving-belt-viewport"
          className="relative h-[156px] w-full rounded-2xl bg-slate-100 dark:bg-[#0e101c] border-2 border-border-subtle dark:border-white/15 overflow-hidden flex items-center select-none [contain:layout_paint]"
        >
          {/* Fixed Center Pointer Needle (▼ Top + ▲ Bottom + Center Laser Line) */}
          <div
            aria-hidden="true"
            data-testid="moving-belt-center-needle"
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center justify-between py-0.5"
          >
            <span className="text-amber-500 dark:text-amber-400 text-lg font-black leading-none">
              ▼
            </span>
            <div className="w-[2px] flex-1 bg-amber-500 dark:bg-amber-400" />
            <span className="text-amber-500 dark:text-amber-400 text-lg font-black leading-none">
              ▲
            </span>
          </div>

          {/* Moving Card Strip:
              Anchored to right-0 with flex-row-reverse so index 0..9 sit inside the viewport initially
              and LANDING_INDEX = 64 sits deep off-screen to the LEFT (-9,344px).
              Translating positively (+Xpx) streams cards Left-to-Right (→) across the center needle! */}
          <div
            ref={stripRef}
            data-testid="moving-belt-card-strip"
            className="absolute right-0 top-1/2 -translate-y-1/2 flex flex-row-reverse items-center gap-[10px] will-change-transform [backface-visibility:hidden]"
            style={{ transform: 'translate3d(0px, 0, 0)' }}
          >
            {beltTickets.map((serial, idx) => {
              const isRevealedWinner = activeCenterSlotIndex === idx && phase === 'revealed';

              const displayedSerial =
                phase === 'idle'
                  ? '#KNZ-••••'
                  : phase === 'typing' && idx <= 12
                    ? serial.slice(0, typingCharsCount)
                    : serial;

              return (
                <div
                  key={`${idx}-${serial}`}
                  data-testid={`moving-belt-card-${idx}`}
                  data-serial={serial}
                  className={`relative w-[136px] h-[128px] shrink-0 rounded-xl bg-white dark:bg-[#151828] border border-slate-200/80 dark:border-white/10 flex flex-col items-center justify-between p-3 [contain:layout_paint] ${
                    isRevealedWinner
                      ? 'ring-2 ring-amber-400 z-20'
                      : ''
                  }`}
                >
                  {/* Top Subtle Corner Dot */}
                  <div className="w-full flex items-center justify-between opacity-50">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-white/40" />
                    <span className="text-[9px] font-mono text-slate-500 dark:text-white/50">KNZiN</span>
                  </div>

                  {/* Center: Unified Single-Color Gold Ticket Emblem / Icon */}
                  <div className="my-auto flex items-center justify-center">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 dark:border-amber-400/25 flex items-center justify-center">
                      <Ticket className="w-6 h-6 text-amber-500 dark:text-amber-400" />
                    </div>
                  </div>

                  {/* Bottom: #KNZ Ticket Serial ONLY */}
                  <div className="w-full text-center">
                    <bdi
                      dir="ltr"
                      className="block font-mono font-extrabold text-[12px] tracking-wider text-slate-900 dark:text-white tabular-nums truncate"
                    >
                      {displayedSerial}
                    </bdi>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* =======================================================================
          STEP 3: 3D FLIPPING CELEBRATORY WINNER CARD OVERLAY + CONFETTI SPRINKLES
          Dual-theme: crisp light surface (`bg-white text-slate-900`) in Light Mode
          and dark surface (`dark:bg-[#131726] dark:text-white`) in Dark Mode,
          with zero glowing shadows/gradients, showing ONLY:
          1. Trophy Cup Icon
          2. Winning Ticket Serial (#KNZ-...)
          3. Cash Prize Amount ($X,XXX USD)
          4. Close & View Table Button
         ======================================================================= */}
      {showWinnerOverlay && (
        <div
          data-testid="winner-3d-flip-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'بطاقة الفائز في السحب المباشر' : 'Live Draw Winner Card'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/80 backdrop-blur-md"
        >
          {/* Celebratory Dual-Side Confetti Sprinkles Shooting Inward from Left & Right */}
          <div
            dir="ltr"
            aria-hidden="true"
            data-testid="winner-confetti-sprinkles"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {Array.from({ length: 48 }).map((_, i) => {
              const colors = [
                'bg-amber-400',
                'bg-emerald-400',
                'bg-blue-400',
                'bg-rose-400',
                'bg-violet-400',
              ];
              const isFromLeft = i % 2 === 0;
              const idxInSide = Math.floor(i / 2);
              const dirSign = isFromLeft ? 1 : -1;

              const midX = dirSign * (110 + (idxInSide % 7) * 44);
              const peakY = -(170 + (idxInSide % 6) * 52);
              const endX = dirSign * (210 + (idxInSide % 8) * 58);
              const endY = 120 + (idxInSide % 5) * 38;
              const bottomPct = 14 + (idxInSide % 6) * 6;
              const delaySec = (idxInSide % 8) * 0.09;
              const durationSec = 1.9 + (idxInSide % 5) * 0.28;

              return (
                <span
                  key={i}
                  className={`absolute w-2.5 h-5 rounded-xs ${
                    isFromLeft ? 'start-6 sm:start-14' : 'end-6 sm:end-14'
                  } ${colors[i % colors.length]}`}
                  style={
                    {
                      bottom: `${bottomPct}%`,
                      '--burst-mid-x': `${midX}px`,
                      '--burst-peak-y': `${peakY}px`,
                      '--burst-end-x': `${endX}px`,
                      '--burst-end-y': `${endY}px`,
                      animation: `knzinConfettiCannonBurst ${durationSec}s cubic-bezier(0.18, 0.82, 0.32, 1) ${delaySec}s infinite`,
                    } as React.CSSProperties
                  }
                />
              );
            })}
          </div>

          {/* 3D Flipping Celebratory Winner Card (Dual-Theme Light & Dark Surface, Zero Glow) */}
          <div
            data-testid="winner-3d-flip-card"
            style={{
              animation: 'knzinWinnerFlip3D 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards',
            }}
            className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#131726] text-slate-900 dark:text-white border-2 border-amber-400 shadow-2xl p-6 sm:p-8 text-center space-y-5"
          >
            {/* Close Button (Top-End) */}
            <button
              type="button"
              onClick={() => setShowWinnerOverlay(false)}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="absolute top-4 end-4 min-h-11 min-w-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-white/5 dark:hover:bg-white/10 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* 1. Centered 1:1 Square Winner Ticket Emblem (Image 1: Royal Blue & 24K Gold Tickets) */}
            <div className="mx-auto w-32 h-32 sm:w-36 sm:h-36 rounded-2xl border-2 border-amber-400/80 overflow-hidden shadow-md bg-slate-50 dark:bg-[#0b0f1c]">
              <AppImage
                src="/images/draws/winner-ticket-v2-1.jpg"
                alt={isAr ? 'تذكرة الفائز المعتمدة في كنزن' : 'KNZiN Certified Winner Ticket'}
                data-testid="winner-popup-hero-image"
                className="w-full h-full object-cover select-none"
              />
            </div>

            {/* 2. Winning Ticket Serial (#KNZ-...) */}
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {isAr ? 'رقم التذكرة الفائزة' : 'Winning Ticket Serial'}
              </p>
              <div
                data-testid="winner-popup-ticket-serial"
                className="text-2xl sm:text-3xl font-black font-mono text-amber-600 dark:text-amber-300 tracking-wider tabular-nums"
              >
                <bdi dir="ltr">{resolvedWinner.winning_ticket_serial}</bdi>
              </div>
            </div>

            {/* 3. Cash Prize Valuation ($100 / $6,000 / $30,000 / $100,000 USD) */}
            <div className="py-3.5 px-4 rounded-2xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-1">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {isAr ? 'قيمة الجائزة النقدية' : 'Cash Prize Amount'}
              </p>
              <div
                data-testid="winner-popup-prize-usd"
                className="text-3xl sm:text-4xl font-black font-mono text-emerald-600 dark:text-emerald-400 tabular-nums"
              >
                <bdi dir="ltr">
                  ${(resolvedWinner.prize_valuation_usd || tierValuationUsd).toLocaleString()} USD
                </bdi>
              </div>
            </div>

            {/* 4. Action Button: Close & View Table ONLY */}
            <div className="flex items-center justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowWinnerOverlay(false)}
                data-testid="winner-popup-close-btn"
                className="min-h-11 px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 dark:border-transparent dark:bg-white/10 dark:hover:bg-white/15 dark:text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                {isAr ? 'إغلاق ومشاهدة الجدول' : 'Close & View Table'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { ActiveDrawsData, ConcludedDrawsData, ConcludedDrawItem } from '@/types/draws';
import { getMockServerTimeUtc } from '@/data/mock-draws';
import { recordAuthoritativeServerTime } from '@/hooks/useCountdown';

export function useActiveDraws(initialData?: ActiveDrawsData) {
  const lastRecordedUtcRef = useRef<string | null>(null);

  const query = useQuery<ActiveDrawsData>({
    queryKey: ['draws', 'active'],
    queryFn: async () => {
      try {
        const result = await apiClient<ActiveDrawsData>('/draws/active');
        if (result && Array.isArray(result.draws)) {
          recordAuthoritativeServerTime(result.server_time_utc);
          lastRecordedUtcRef.current = result.server_time_utc ?? null;
          return result;
        }
        const fallbackUtc = getMockServerTimeUtc();
        recordAuthoritativeServerTime(fallbackUtc);
        lastRecordedUtcRef.current = fallbackUtc;
        return { server_time_utc: fallbackUtc, draws: [] };
      } catch (err) {
        console.warn('Backend active draws endpoint unreachable, returning empty draws list', err);
        const fallbackUtc = getMockServerTimeUtc();
        recordAuthoritativeServerTime(fallbackUtc);
        lastRecordedUtcRef.current = fallbackUtc;
        return {
          server_time_utc: fallbackUtc,
          draws: [],
        };
      }
    },
    ...(initialData ? { initialData } : {}),
    staleTime: 30 * 1000,
    refetchInterval: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    const utc = query.data?.server_time_utc;
    if (utc && utc !== lastRecordedUtcRef.current) {
      lastRecordedUtcRef.current = utc;
      recordAuthoritativeServerTime(utc);
    }
  }, [query.data?.server_time_utc]);

  const serverTimeUtc = query.data?.server_time_utc ?? getMockServerTimeUtc();
  const draws = query.data?.draws ?? [];

  return {
    draws,
    serverTimeUtc,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useConcludedDraws(initialData?: ConcludedDrawsData) {
  const queryClient = useQueryClient();
  const query = useQuery<ConcludedDrawsData>({
    queryKey: ['draws', 'concluded'],
    queryFn: async () => {
      try {
        const result = await apiClient<ConcludedDrawsData>('/draws/concluded');
        if (result && Array.isArray(result.draws)) {
          return result;
        }
        return { draws: [] };
      } catch (err) {
        console.warn('Backend concluded draws endpoint unreachable, returning empty concluded list', err);
        return { draws: [] };
      }
    },
    ...(initialData ? { initialData } : {}),
    staleTime: 30 * 1000,
  });

  const draws = query.data?.draws ?? [];

  const prependConcludedWinner = useCallback(
    (newWinnerDraw: ConcludedDrawItem) => {
      queryClient.setQueryData<ConcludedDrawsData>(['draws', 'concluded'], (prev) => {
        const currentList = prev?.draws ?? [];
        const filtered = currentList.filter(
          (item) =>
            item.id !== newWinnerDraw.id &&
            item.winner?.winning_ticket_serial !== newWinnerDraw.winner?.winning_ticket_serial
        );
        return {
          draws: [newWinnerDraw, ...filtered].slice(0, 10),
        };
      });
    },
    [queryClient]
  );

  return {
    draws,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    refreshConcluded: query.refetch,
    prependConcludedWinner,
  };
}

export function useGrandPrizeDraw() {
  const { draws, serverTimeUtc, isLoading } = useActiveDraws();
  const grandDraw =
    draws.find((d) => d.tier === 'monthly' && Boolean(d.prize)) ??
    draws.find((d) => Boolean(d.prize)) ??
    null;

  return {
    grandDraw,
    serverTimeUtc,
    isLoading,
  };
}

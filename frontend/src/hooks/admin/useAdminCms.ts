'use client';

import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';
import { CmsSectionName, CmsSectionEnvelope, PublicLandingCmsData, SiteWideCmsData } from '@/types/cms';

interface CmsLiveDraftState {
  section: CmsSectionName | null;
  content: Record<string, any> | null;
}

let currentCmsLiveDraft: CmsLiveDraftState = { section: null, content: null };
const cmsDraftListeners = new Set<() => void>();

export function setCmsLiveDraft(section: CmsSectionName | null, content: Record<string, any> | null) {
  currentCmsLiveDraft = { section, content };
  cmsDraftListeners.forEach((listener) => listener());
}

export function useCmsLiveDraft(): CmsLiveDraftState {
  return useSyncExternalStore(
    (listener) => {
      cmsDraftListeners.add(listener);
      return () => cmsDraftListeners.delete(listener);
    },
    () => currentCmsLiveDraft,
    () => currentCmsLiveDraft
  );
}

export function useAdminCmsSection<T = any>(section: CmsSectionName, enabled: boolean = true) {
  const queryClient = useQueryClient();

  const query = useQuery<CmsSectionEnvelope<T>, ApiError>({
    queryKey: ['admin', 'cms', section],
    queryFn: () => apiClient<CmsSectionEnvelope<T>>(`/admin/cms/landing/${section}`),
    enabled,
    staleTime: 10 * 1000,
  });

  useEffect(() => {
    if (query.data?.content) {
      setCmsLiveDraft(section, query.data.content as Record<string, any>);
    }
  }, [section, query.data]);

  const mutation = useMutation<CmsSectionEnvelope<T>, ApiError, Partial<T>>({
    mutationFn: (payload) =>
      apiClient<CmsSectionEnvelope<T>>(`/admin/cms/landing/${section}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      if (data?.content) {
        setCmsLiveDraft(section, data.content as Record<string, any>);
      }
      queryClient.setQueryData(['admin', 'cms', section], data);
      queryClient.setQueryData<SiteWideCmsData | undefined>(
        ['public', 'site-wide', 'cms'],
        (prev) => {
          if (!prev || !data?.content) return prev;
          return {
            ...prev,
            sections: {
              ...prev.sections,
              [section]: data.content,
            },
          };
        }
      );
      queryClient.invalidateQueries({ queryKey: ['admin', 'cms'], refetchType: 'none' });
      queryClient.invalidateQueries({ queryKey: ['public', 'landing', 'cms'] });
      queryClient.invalidateQueries({ queryKey: ['public', 'site-wide', 'cms'] });
    },
  });

  return {
    sectionData: query.data ?? null,
    content: (query.data?.content ?? null) as T | null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    updateContent: mutation.mutateAsync,
    isUpdating: mutation.isPending,
    updateError: mutation.error,
    isSuccess: mutation.isSuccess,
    refetch: query.refetch,
  };
}

export function useSiteWideCms() {
  const query = useQuery<SiteWideCmsData, ApiError>({
    queryKey: ['public', 'site-wide', 'cms'],
    queryFn: () => apiClient<SiteWideCmsData>('/content/site-wide'),
    staleTime: 5 * 60 * 1000,
    refetchInterval: false,
    refetchOnWindowFocus: false,
  });

  const [displayedData, setDisplayedData] = useState<SiteWideCmsData | null>(() => query.data ?? null);
  const [hasUpdate, setHasUpdate] = useState(false);
  const lastComparedSectionsRef = useRef<SiteWideCmsData['sections'] | null>(query.data?.sections ?? null);
  const liveDraft = useCmsLiveDraft();

  useEffect(() => {
    if (!query.data) return;
    if (!displayedData) {
      setDisplayedData(query.data);
      lastComparedSectionsRef.current = query.data.sections;
      return;
    }
    if (lastComparedSectionsRef.current === query.data.sections) {
      return;
    }
    lastComparedSectionsRef.current = query.data.sections;
    const currentJson = JSON.stringify(displayedData.sections);
    const newJson = JSON.stringify(query.data.sections);
    if (currentJson !== newJson) {
      const prevToggles = JSON.stringify(displayedData.sections?.feature_toggles ?? null);
      const nextToggles = JSON.stringify(query.data.sections?.feature_toggles ?? null);
      if (prevToggles !== nextToggles) {
        setDisplayedData(query.data);
        setHasUpdate(false);
        return;
      }
      setHasUpdate(true);
    }
  }, [query.data, displayedData]);

  const applyUpdate = () => {
    if (query.data) {
      setDisplayedData(query.data);
      setHasUpdate(false);
    }
  };

  const dismissUpdate = () => {
    setHasUpdate(false);
  };

  const baseData = displayedData || query.data;
  const mergedData: SiteWideCmsData | undefined =
    baseData && liveDraft.section && liveDraft.content
      ? {
          ...baseData,
          sections: {
            ...baseData.sections,
            [liveDraft.section]: {
              ...(baseData.sections?.[liveDraft.section] || {}),
              ...liveDraft.content,
            },
          },
        }
      : baseData;

  return {
    ...query,
    data: mergedData,
    hasUpdate,
    applyUpdate,
    dismissUpdate,
  };
}

/**
 * Backward-compatible wrapper for existing components
 */
export function usePublicLandingCms() {
  const siteWide = useSiteWideCms();
  return {
    ...siteWide,
    data: siteWide.data as unknown as PublicLandingCmsData,
  };
}

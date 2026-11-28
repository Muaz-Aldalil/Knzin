'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { QueryClientContext, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { FeatureTogglesSectionContent, SiteWideCmsData } from '@/types/cms';

/**
 * Strict show-rule derivation (pure, testable without a renderer):
 * a surface renders only when its flag is exactly `true`. Unknown flags —
 * loading, fetch failure, null provider state — resolve to `false`
 * (hidden by default, per the product rule).
 */
export function deriveFeatureFlags(
  flags: FeatureTogglesSectionContent | null
): FeatureTogglesSectionContent {
  return {
    draws_section: flags?.draws_section === true,
    draws_showcase: flags?.draws_showcase === true,
    last_three_winners: flags?.last_three_winners === true,
    last_ten_winners: flags?.last_ten_winners === true,
    referral: flags?.referral === true,
    tickets: flags?.tickets === true,
    tickets_from_courses: flags?.tickets_from_courses === true,
    news_belt: flags?.news_belt === true,
  };
}

/**
 * Presentation-level learner feature visibility. Flags start from the server-fetched
 * site-wide CMS (`feature_toggles` section) and stay live-synced with React Query's
 * `['public', 'site-wide', 'cms']` cache so Admin toggles update the navbar immediately.
 * `null` means not-yet-known (loading or fetch failure) — strict show-rule
 * treats every flag as off, consistent with the hidden-by-default product rule.
 */
const FeatureFlagsContext = createContext<FeatureTogglesSectionContent | null>(null);

function FeatureFlagsLiveSync({
  initialFlags,
  children,
}: {
  initialFlags: FeatureTogglesSectionContent | null;
  children: ReactNode;
}) {
  const { data } = useQuery<SiteWideCmsData>({
    queryKey: ['public', 'site-wide', 'cms'],
    queryFn: () => apiClient<SiteWideCmsData>('/content/site-wide'),
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  });

  const resolvedFlags = data?.sections?.feature_toggles ?? initialFlags;
  return <FeatureFlagsContext.Provider value={resolvedFlags}>{children}</FeatureFlagsContext.Provider>;
}

export function FeatureFlagsProvider({
  flags,
  children,
}: {
  flags: FeatureTogglesSectionContent | null;
  children: ReactNode;
}) {
  const queryClient = useContext(QueryClientContext);
  if (queryClient) {
    return <FeatureFlagsLiveSync initialFlags={flags}>{children}</FeatureFlagsLiveSync>;
  }
  return <FeatureFlagsContext.Provider value={flags}>{children}</FeatureFlagsContext.Provider>;
}

/**
 * Strict show-rule hook: a surface renders only when its flag is exactly `true`.
 * Missing/unknown flags resolve to `false` (hidden by default), so consumers can
 * gate with plain truthiness without weakening the default.
 */
export function useFeatureFlags(): FeatureTogglesSectionContent {
  return deriveFeatureFlags(useContext(FeatureFlagsContext));
}

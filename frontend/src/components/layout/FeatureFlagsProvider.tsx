'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { FeatureTogglesSectionContent } from '@/types/cms';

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
 * Presentation-level learner feature visibility. Flags come from the site-wide
 * CMS (`feature_toggles` section) fetched server-side in the locale layout.
 * `null` means not-yet-known (loading or fetch failure) — strict show-rule
 * treats every flag as off, consistent with the hidden-by-default product rule.
 */
const FeatureFlagsContext = createContext<FeatureTogglesSectionContent | null>(null);

export function FeatureFlagsProvider({
  flags,
  children,
}: {
  flags: FeatureTogglesSectionContent | null;
  children: ReactNode;
}) {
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

import { cache } from 'react';
import { CourseData } from '@/components/catalog/CourseCard';
import { DetailedCourse } from '@/hooks/useCatalog';
import type { FeatureTogglesSectionContent, SiteWideCmsData } from '@/types/cms';
import type { ActiveDrawsData, ConcludedDrawsData } from '@/types/draws';

// Process-level in-flight request coalescing (singleflight) so concurrent SSR bursts
// share a single loopback fetch without introducing any stale-TTL drift.
const inFlightRequests = new Map<string, Promise<unknown>>();

function coalesceInFlight<T>(key: string, factory: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const pending = factory().finally(() => {
    if (inFlightRequests.get(key) === pending) {
      inFlightRequests.delete(key);
    }
  });

  inFlightRequests.set(key, pending);
  return pending;
}

const rawPublicApiUrl = process.env.NEXT_PUBLIC_API_URL || '';
const internalBackendOrigin = (process.env.BACKEND_API_URL || 'http://127.0.0.1:8000')
  .replace(/\/api\/v1\/?$/, '')
  .replace(/\/+$/, '');
const API_BASE_URL = rawPublicApiUrl.startsWith('http')
  ? rawPublicApiUrl
  : `${internalBackendOrigin}${rawPublicApiUrl.startsWith('/') ? rawPublicApiUrl : '/api/v1'}`;

const publicSiteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
const FALLBACK_SITE_API_BASE_URL =
  process.env.NODE_ENV === 'production' &&
  /^https?:\/\//i.test(publicSiteOrigin) &&
  publicSiteOrigin !== internalBackendOrigin
    ? `${publicSiteOrigin}${rawPublicApiUrl.startsWith('/') ? rawPublicApiUrl : '/api/v1'}`
    : null;

async function fetchBackendWithFallback(
  path: string,
  init: RequestInit,
  options: { retryOnNotFound?: boolean } = {}
): Promise<Response> {
  const canFallback =
    Boolean(FALLBACK_SITE_API_BASE_URL) && FALLBACK_SITE_API_BASE_URL !== API_BASE_URL;

  try {
    const primaryRes = await fetch(`${API_BASE_URL}${path}`, init);
    const shouldRetryStatus =
      primaryRes.status >= 500 || (options.retryOnNotFound === true && primaryRes.status === 404);

    if (shouldRetryStatus && canFallback && FALLBACK_SITE_API_BASE_URL) {
      try {
        const fallbackRes = await fetch(`${FALLBACK_SITE_API_BASE_URL}${path}`, {
          ...init,
          signal: AbortSignal.timeout(4000),
        });
        if (fallbackRes.ok) {
          return fallbackRes;
        }
      } catch {
        // Keep primary response if fallback origin also fails
      }
    }

    return primaryRes;
  } catch (primaryError) {
    if (canFallback && FALLBACK_SITE_API_BASE_URL) {
      return fetch(`${FALLBACK_SITE_API_BASE_URL}${path}`, {
        ...init,
        signal: AbortSignal.timeout(4000),
      });
    }
    throw primaryError;
  }
}

/**
 * Fetch catalog courses on the server with uncached (`no-store`) loopback reads against
 * Laravel's versioned catalog cache so `/ar` and `/en` stay 100% consistent immediately
 * after Admin course deletions, archives, or publishes.
 * Returns real courses if available, or an empty list if empty or unreachable.
 * Never falls back to mock or archived reference courses.
 */
export const getCatalogCoursesServer = cache(async (): Promise<CourseData[]> => {
  return coalesceInFlight('catalog:courses', async () => {
    try {
      const res = await fetchBackendWithFallback(
        '/catalog/courses',
        {
          cache: 'no-store',
          signal: AbortSignal.timeout(3000),
          headers: {
            'Accept': 'application/json',
          },
        },
        { retryOnNotFound: true }
      );

      if (!res.ok) {
        console.warn(`[server-catalog] Catalog API returned HTTP ${res.status}`);
        return [];
      }

      const json = await res.json();
      if (json.status === 'success' && Array.isArray(json.data)) {
        return json.data;
      }

      return [];
    } catch (error) {
      console.warn('[server-catalog] Catalog fetch error:', error);
      return [];
    }
  });
});

/**
 * Fetch detailed course by slug on the server with React per-request deduplication
 * and in-flight singleflight coalescing across generateMetadata + page render.
 * Returns null if the course does not exist or backend is unavailable.
 * Never falls back to mock or archived reference courses.
 */
export const getCourseDetailServer = cache(async (slug: string): Promise<DetailedCourse | null> => {
  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    decodedSlug = slug;
  }
  const normalizedSlug = decodedSlug.trim();
  const encodedSlug = encodeURIComponent(normalizedSlug);

  return coalesceInFlight(`catalog:course:${encodedSlug}`, async () => {
    try {
      const res = await fetchBackendWithFallback(`/catalog/courses/${encodedSlug}`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(3000),
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!res.ok) {
        return null;
      }

      const json = await res.json();
      if (json.status === 'success' && json.data) {
        return json.data;
      }

      return null;
    } catch (error) {
      console.warn(`[server-catalog] Course detail fetch error for "${slug}":`, error);
      return null;
    }
  });
});

/**
 * Fetch published site-wide CMS sections on the server for zero-waterfall SSR hydration.
 * Deduplicated via React cache() across layout.tsx and page.tsx within a single request.
 * Returns null if unreachable so failed server fetches are never hydrated as empty state.
 */
export const getSiteWideCmsServer = cache(async (): Promise<SiteWideCmsData | null> => {
  return coalesceInFlight('cms:site-wide', async () => {
    try {
      const res = await fetchBackendWithFallback('/content/site-wide', {
        next: { revalidate: 15, tags: ['cms'] },
        signal: AbortSignal.timeout(3000),
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!res.ok) {
        return null;
      }

      const json = await res.json();
      if (json?.status === 'success' && json?.data?.sections) {
        return json.data as SiteWideCmsData;
      }

      return null;
    } catch {
      return null;
    }
  });
});

/**
 * Fetch uncached (`no-store`) feature visibility toggles on the server for route
 * admission gates (`/raffle`, `/draws`, `/affiliate`, `/tickets`) so toggling a
 * feature in `/admin/features` takes effect immediately without 60s stale redirects.
 */
export async function getFeatureTogglesFreshServer(): Promise<FeatureTogglesSectionContent | null> {
  try {
    const res = await fetchBackendWithFallback('/content/site-wide', {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!res.ok) {
      return null;
    }

    const json = await res.json();
    if (json?.status === 'success' && json?.data?.sections?.feature_toggles) {
      return json.data.sections.feature_toggles as FeatureTogglesSectionContent;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Fetch active promotional draws on the server for zero-waterfall SSR hydration.
 */
export async function getActiveDrawsServer(): Promise<ActiveDrawsData | null> {
  try {
    const res = await fetchBackendWithFallback('/draws/active', {
      next: { revalidate: 15, tags: ['draws'] },
      signal: AbortSignal.timeout(3000),
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!res.ok) {
      return null;
    }

    const json = await res.json();
    if (json?.status === 'success' && json?.data && Array.isArray(json.data.draws)) {
      return json.data as ActiveDrawsData;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Fetch concluded draw winners on the server for zero-waterfall SSR hydration.
 */
export async function getConcludedDrawsServer(): Promise<ConcludedDrawsData | null> {
  try {
    const res = await fetchBackendWithFallback(
      '/draws/concluded',
      {
        next: { revalidate: 30, tags: ['draws'] },
        signal: AbortSignal.timeout(3000),
        headers: {
          'Accept': 'application/json',
        },
      },
      { retryOnNotFound: true }
    );

    if (!res.ok) {
      return null;
    }

    const json = await res.json();
    if (json?.status === 'success' && json?.data && Array.isArray(json.data.draws)) {
      return json.data as ConcludedDrawsData;
    }

    return null;
  } catch {
    return null;
  }
}

import { CourseData } from '@/components/catalog/CourseCard';
import { DetailedCourse } from '@/hooks/useCatalog';
import type { FeatureTogglesSectionContent, SiteWideCmsData } from '@/types/cms';
import type { ActiveDrawsData, ConcludedDrawsData } from '@/types/draws';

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
export async function getCatalogCoursesServer(): Promise<CourseData[]> {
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
}

/**
 * Fetch detailed course by slug on the server with Next.js Data Cache.
 * Returns null if the course does not exist or backend is unavailable.
 * Never falls back to mock or archived reference courses.
 */
export async function getCourseDetailServer(slug: string): Promise<DetailedCourse | null> {
  try {
    let decodedSlug = slug;
    try {
      decodedSlug = decodeURIComponent(slug);
    } catch {
      decodedSlug = slug;
    }
    const encodedSlug = encodeURIComponent(decodedSlug.trim());
    const res = await fetchBackendWithFallback(`/catalog/courses/${encodedSlug}`, {
      next: { revalidate: 60, tags: ['courses', `course-${decodedSlug}`] },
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
}

/**
 * Fetch published site-wide CMS sections on the server for zero-waterfall SSR hydration.
 * Returns null if unreachable so failed server fetches are never hydrated as empty state.
 */
export async function getSiteWideCmsServer(): Promise<SiteWideCmsData | null> {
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
}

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

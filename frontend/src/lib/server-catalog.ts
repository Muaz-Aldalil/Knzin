import { CourseData } from '@/components/catalog/CourseCard';
import { DetailedCourse } from '@/hooks/useCatalog';
import type { SiteWideCmsData } from '@/types/cms';
import type { ActiveDrawsData, ConcludedDrawsData } from '@/types/draws';

const rawPublicApiUrl = process.env.NEXT_PUBLIC_API_URL || '';
const internalBackendOrigin = (process.env.BACKEND_API_URL || 'http://127.0.0.1:8000')
  .replace(/\/api\/v1\/?$/, '')
  .replace(/\/+$/, '');
const API_BASE_URL = rawPublicApiUrl.startsWith('http')
  ? rawPublicApiUrl
  : `${internalBackendOrigin}${rawPublicApiUrl.startsWith('/') ? rawPublicApiUrl : '/api/v1'}`;

/**
 * Fetch catalog courses on the server with Next.js Data Cache (revalidate every 5 mins).
 * Returns real courses if available, or an empty list if empty or unreachable.
 * Never falls back to mock or archived reference courses.
 */
export async function getCatalogCoursesServer(): Promise<CourseData[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/catalog/courses`, {
      next: { revalidate: 60, tags: ['courses'] },
      signal: AbortSignal.timeout(3000),
      headers: {
        'Accept': 'application/json',
      },
    });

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
    const res = await fetch(`${API_BASE_URL}/catalog/courses/${slug}`, {
      next: { revalidate: 60, tags: ['courses', `course-${slug}`] },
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
    const res = await fetch(`${API_BASE_URL}/content/site-wide`, {
      next: { revalidate: 60, tags: ['cms'] },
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
 * Fetch active promotional draws on the server for zero-waterfall SSR hydration.
 */
export async function getActiveDrawsServer(): Promise<ActiveDrawsData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/draws/active`, {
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
    const res = await fetch(`${API_BASE_URL}/draws/concluded`, {
      next: { revalidate: 30, tags: ['draws'] },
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
      return json.data as ConcludedDrawsData;
    }

    return null;
  } catch {
    return null;
  }
}

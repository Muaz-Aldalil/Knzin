import { CourseData } from '@/components/catalog/CourseCard';
import { DetailedCourse } from '@/hooks/useCatalog';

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
      next: { revalidate: 300 },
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
      next: { revalidate: 300 },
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

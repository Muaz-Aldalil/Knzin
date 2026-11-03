import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export type CoursePartsProgressMap = Record<
  number,
  { percent_complete: number; is_completed: boolean; watch_seconds: number }
>;

export const courseProgressQueryKey = (courseSlug: string) =>
  ['course-progress', courseSlug] as const;

export interface ActiveLearningData {
  course_slug: string;
  course_title_ar: string;
  course_title_en: string;
  cover_image_url: string;
  part_number: number;
  part_title_ar: string;
  part_title_en: string;
  watch_seconds: number;
  percent_complete: number;
  is_completed: boolean;
  last_watched_at: string | null;
}

export type MediaModality = 'video' | 'audio';

function getMediaResumeKey(courseSlug: string, partNumber: number, modality: MediaModality): string {
  return `knzin_resume_${modality}_${courseSlug}_${partNumber}`;
}

/**
 * Save exact playback resume position in seconds locally (for video or audio).
 */
export function saveLocalMediaResume(
  courseSlug: string | undefined,
  partNumber: number | undefined,
  modality: MediaModality,
  currentTimeSeconds: number,
  durationSeconds?: number
): void {
  if (typeof window === 'undefined' || !courseSlug || !partNumber) return;
  try {
    const key = getMediaResumeKey(courseSlug, partNumber, modality);
    const rounded = Math.max(0, Math.floor(currentTimeSeconds));
    // If near the very end (>= 98% of known duration), clear or reset so replay starts cleanly,
    // otherwise persist exact stop position.
    if (durationSeconds && durationSeconds > 10 && currentTimeSeconds >= durationSeconds * 0.98) {
      localStorage.removeItem(key);
      return;
    }
    if (rounded > 0) {
      localStorage.setItem(key, String(rounded));
    }
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Read saved playback resume position in seconds for a specific course part and modality.
 */
export function getLocalMediaResume(
  courseSlug: string | undefined,
  partNumber: number | undefined,
  modality: MediaModality
): number {
  if (typeof window === 'undefined' || !courseSlug || !partNumber) return 0;
  try {
    const raw = localStorage.getItem(getMediaResumeKey(courseSlug, partNumber, modality));
    if (!raw) return 0;
    const parsed = parseInt(raw, 10);
    return !isNaN(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export async function saveLessonProgress(
  courseSlug: string,
  partNumber: number,
  watchSeconds: number,
  percentComplete: number
): Promise<void> {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('knzin_auth_token');
    if (!token || token === 'null' || token === 'undefined') {
      return;
    }
  }

  try {
    await apiClient('/progress', {
      method: 'POST',
      body: JSON.stringify({
        course_slug: courseSlug,
        part_number: partNumber,
        watch_seconds: Math.round(watchSeconds),
        percent_complete: Math.min(100, Math.max(0, Math.round(percentComplete))),
      }),
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('knzin:course-progress-updated', { detail: { courseSlug } })
      );
    }
  } catch (err) {
    // Graceful degradation when offline or unauthenticated
    console.warn('[Progress] Failed to persist progress to server:', err);
  }
}

export async function markLessonComplete(
  courseSlug: string,
  partNumber: number,
  watchSeconds = 0
): Promise<void> {
  return saveLessonProgress(courseSlug, partNumber, watchSeconds, 100);
}

export async function updateLessonPosition(
  courseSlug: string,
  partNumber: number,
  watchSeconds: number,
  percentComplete: number
): Promise<void> {
  return saveLessonProgress(courseSlug, partNumber, watchSeconds, percentComplete);
}

/**
 * Fetch authoritative active learning continuation state.
 * Returns null when unauthenticated or when no active progress exists (eliminating DEF-05D).
 */
export async function fetchActiveLearning(): Promise<ActiveLearningData | null> {
  if (typeof window !== 'undefined') {
    if (localStorage.getItem('knzin_guest_mode') === 'true') {
      return null;
    }

    const token = localStorage.getItem('knzin_auth_token');
    if (!token || token === 'null' || token === 'undefined') {
      return null;
    }

    try {
      const res = await apiClient<{ active_learning: ActiveLearningData | null }>(
        '/user/active-learning'
      );
      return res?.active_learning ?? null;
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Fetch authoritative course progress for all parts of a course.
 * Returns empty object when unauthenticated or when no progress exists.
 */
export async function fetchCourseProgress(
  courseSlug: string
): Promise<CoursePartsProgressMap> {
  if (typeof window !== 'undefined') {
    if (localStorage.getItem('knzin_guest_mode') === 'true') {
      return {};
    }

    const token = localStorage.getItem('knzin_auth_token');
    if (!token || token === 'null' || token === 'undefined') {
      return {};
    }

    try {
      const res = await apiClient<{
        parts_progress: CoursePartsProgressMap;
      }>(`/courses/${courseSlug}/progress`);

      return res?.parts_progress ?? {};
    } catch {
      return {};
    }
  }

  return {};
}

/**
 * Shared React Query hook for course progress deduplication across CourseDetail & LessonPlayer.
 */
export function useCourseProgress(courseSlug: string, enabled = true) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (typeof window === 'undefined' || !courseSlug) return;
    const handleProgressUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<{ courseSlug?: string }>;
      if (!customEvent.detail?.courseSlug || customEvent.detail.courseSlug === courseSlug) {
        queryClient.invalidateQueries({ queryKey: courseProgressQueryKey(courseSlug) });
      }
    };
    window.addEventListener('knzin:course-progress-updated', handleProgressUpdated);
    return () => {
      window.removeEventListener('knzin:course-progress-updated', handleProgressUpdated);
    };
  }, [courseSlug, queryClient]);

  return useQuery<CoursePartsProgressMap>({
    queryKey: courseProgressQueryKey(courseSlug),
    queryFn: () => fetchCourseProgress(courseSlug),
    enabled: Boolean(courseSlug) && enabled,
    staleTime: 30_000,
  });
}

'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { CourseData } from '@/components/catalog/CourseCard';
import { CoursePartData } from '@/components/catalog/CoursePartList';
import type { CourseSectionSettings } from '@/types/course-sections';

export interface DetailedCourse extends CourseData {
  parts: CoursePartData[];
  outcomes?: any[] | null;
  section_settings?: CourseSectionSettings | null;
  curriculum_summary_ar?: string | null;
  curriculum_summary_en?: string | null;
}

/**
 * Safely normalizes a course slug across encoded URL segments and decoded API payloads.
 */
export function normalizeCourseSlug(slug: string | null | undefined): string {
  if (!slug || typeof slug !== 'string') return '';
  const trimmed = slug.trim();
  if (!trimmed) return '';
  try {
    return decodeURIComponent(trimmed).trim();
  } catch {
    return trimmed;
  }
}

/**
 * Pure state resolver ensuring valid SSR/cached courses remain visible instead of
 * disappearing into an error box if a background client refresh fails transiently.
 */
export function resolveCatalogQueryState<T>({
  data,
  initialCourses,
  isLoading,
  isError,
}: {
  data?: T[];
  initialCourses?: T[];
  isLoading: boolean;
  isError: boolean;
}) {
  const courses = Array.isArray(data)
    ? data
    : Array.isArray(initialCourses)
      ? initialCourses
      : [];
  const hasCourses = courses.length > 0;

  return {
    courses,
    isLoading: isLoading && !hasCourses,
    isError: isError && !hasCourses,
    isRefreshError: isError && hasCourses,
  };
}

/**
 * Pure course-detail error classifier: keeps an already-loaded SSR course visible on
 * transient 5xx/network background refresh failures, while showing Not Found when no
 * course exists or the backend explicitly confirms ERR_COURSE_NOT_FOUND (404).
 */
export function isCourseDetailBlockingError({
  course,
  isError,
  error,
}: {
  course: DetailedCourse | null | undefined;
  isError: boolean;
  error: unknown;
}): boolean {
  if (!course) {
    return true;
  }
  if (!isError) {
    return false;
  }
  const errObj = error as { httpStatus?: number; code?: string } | null | undefined;
  return errObj?.httpStatus === 404 && errObj?.code === 'ERR_COURSE_NOT_FOUND';
}

/**
 * Fetch authoritative vocational course catalog.
 * Uses real API data or honest empty/loading/error states.
 * Never falls back to mock or reference archive records.
 */
export function useCatalog(initialCourses?: CourseData[]) {
  const hasSeedCourses = Array.isArray(initialCourses);
  const hasNonEmptySeed = hasSeedCourses && initialCourses.length > 0;
  const coursesQuery = useQuery<CourseData[]>({
    queryKey: ['courses'],
    queryFn: async () => {
      const result = await apiClient<CourseData[]>('/catalog/courses');
      if (Array.isArray(result)) {
        return result;
      }
      return [];
    },
    ...(hasSeedCourses
      ? {
          initialData: initialCourses,
          ...(hasNonEmptySeed ? {} : { initialDataUpdatedAt: 0 }),
        }
      : {}),
    placeholderData: (previousData) => previousData,
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  });

  const resolved = resolveCatalogQueryState({
    data: coursesQuery.data,
    initialCourses,
    isLoading: coursesQuery.isLoading,
    isError: coursesQuery.isError,
  });

  return {
    courses: resolved.courses,
    isLoading: resolved.isLoading,
    isError: resolved.isError,
    isRefreshError: resolved.isRefreshError,
    error: coursesQuery.error,
    refetch: coursesQuery.refetch,
  };
}

/**
 * Fetch authoritative course detail by unique slug.
 * Returns genuine 404 error if missing or inactive.
 * Never falls back to mock or reference archive records.
 */
export function useCourseDetail(slug: string, initialCourse?: DetailedCourse | null) {
  const normalizedSlug = normalizeCourseSlug(slug);

  return useQuery<DetailedCourse>({
    queryKey: ['course', normalizedSlug || slug],
    queryFn: async () => {
      const encodedSlug = encodeURIComponent(normalizedSlug || slug);
      const result = await apiClient<DetailedCourse>(`/catalog/courses/${encodedSlug}`);
      if (result && normalizeCourseSlug(result.slug) === normalizedSlug) {
        return result;
      }
      throw new Error('Course not found');
    },
    enabled: !!normalizedSlug,
    initialData: initialCourse || undefined,
    placeholderData: (previousData) => previousData,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

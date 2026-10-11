'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { CourseData } from '@/components/catalog/CourseCard';
import { CoursePartData } from '@/components/catalog/CoursePartList';

export interface DetailedCourse extends CourseData {
  parts: CoursePartData[];
  outcomes?: any[];
  curriculum_summary_ar?: string | null;
  curriculum_summary_en?: string | null;
}

/**
 * Fetch authoritative vocational course catalog.
 * Uses real API data or honest empty/loading/error states.
 * Never falls back to mock or reference archive records.
 */
export function useCatalog(initialCourses?: CourseData[]) {
  const coursesQuery = useQuery<CourseData[]>({
    queryKey: ['courses'],
    queryFn: async () => {
      const result = await apiClient<CourseData[]>('/catalog/courses');
      if (Array.isArray(result)) {
        return result;
      }
      return [];
    },
    initialData: initialCourses,
    staleTime: 5 * 60 * 1000,
  });

  return {
    courses: coursesQuery.data ?? initialCourses ?? [],
    isLoading: coursesQuery.isLoading && !initialCourses,
    isError: coursesQuery.isError,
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
  return useQuery<DetailedCourse>({
    queryKey: ['course', slug],
    queryFn: async () => {
      const result = await apiClient<DetailedCourse>(`/catalog/courses/${slug}`);
      if (result && result.slug === slug) {
        return result;
      }
      throw new Error('Course not found');
    },
    enabled: !!slug,
    initialData: initialCourse || undefined,
    staleTime: 5 * 60 * 1000,
  });
}

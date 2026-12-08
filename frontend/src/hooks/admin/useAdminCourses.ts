'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';
import { AdminCourse, AdminCourseFilterTab, AdminCoursePart, CourseCategoryEntry, OutcomeItem } from '@/types/admin';
import { CourseSectionSettings, PartLessonSections, VideoOrientation } from '@/types/course-sections';

export interface AdminCourseListResponse {
  items: AdminCourse[];
  pagination: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
  kpis: {
    total_courses: number;
    active_courses: number;
    total_parts: number;
  };
}

export interface CreateCoursePayload {
  title_ar: string;
  title_en: string;
  category_ar?: string | null;
  category_en?: string | null;
  categories?: CourseCategoryEntry[] | null;
  slug?: string;
  description_ar: string;
  description_en: string;
  cover_image_url?: string;
  bundle_price_cents: number;
  bundle_promotional_tickets?: number;
  sales_base_count?: number;
  display_price_label?: string;
  compare_at_price_cents?: number;
  is_active?: boolean;
  curriculum_summary_ar?: string;
  curriculum_summary_en?: string;
  outcomes?: OutcomeItem[];
  section_settings?: CourseSectionSettings | null;
}

export interface UpdateCoursePayload {
  title_ar?: string;
  title_en?: string;
  category_ar?: string | null;
  category_en?: string | null;
  categories?: CourseCategoryEntry[] | null;
  slug?: string;
  description_ar?: string;
  description_en?: string;
  cover_image_url?: string;
  bundle_price_cents?: number;
  bundle_promotional_tickets?: number;
  sales_base_count?: number;
  display_price_label?: string;
  compare_at_price_cents?: number;
  is_active?: boolean;
  curriculum_summary_ar?: string;
  curriculum_summary_en?: string;
  outcomes?: OutcomeItem[] | null;
  section_settings?: CourseSectionSettings | null;
}

export interface CreateCoursePartPayload {
  title_ar: string;
  title_en: string;
  description_ar?: string;
  description_en?: string;
  syllabus_ar?: string;
  syllabus_en?: string;
  part_number?: number;
  duration_minutes?: number;
  part_price_cents?: number;
  part_promotional_tickets?: number;
  resource_types?: string[];
  video_url?: string | null;
  video_storage_path?: string | null;
  video_orientation?: VideoOrientation;
  video_poster_url?: string | null;
  lesson_sections?: PartLessonSections | null;
  audio_url?: string | null;
  audio_storage_path?: string | null;
  audio_title_ar?: string | null;
  audio_title_en?: string | null;
  pdf_url?: string | null;
  pdf_storage_path?: string | null;
  pdf_title_ar?: string | null;
  pdf_title_en?: string | null;
  is_free?: boolean;
  is_active?: boolean;
}

export interface UpdateCoursePartPayload {
  title_ar?: string;
  title_en?: string;
  description_ar?: string;
  description_en?: string;
  syllabus_ar?: string;
  syllabus_en?: string;
  part_number?: number;
  duration_minutes?: number;
  part_price_cents?: number;
  part_promotional_tickets?: number;
  resource_types?: string[];
  video_url?: string | null;
  video_storage_path?: string | null;
  video_orientation?: VideoOrientation;
  video_poster_url?: string | null;
  lesson_sections?: PartLessonSections | null;
  audio_url?: string | null;
  audio_storage_path?: string | null;
  audio_title_ar?: string | null;
  audio_title_en?: string | null;
  pdf_url?: string | null;
  pdf_storage_path?: string | null;
  pdf_title_ar?: string | null;
  pdf_title_en?: string | null;
  is_free?: boolean;
  is_active?: boolean;
}

export function useAdminCourses(
  search?: string,
  isActive?: boolean | string,
  page: number = 1,
  enabled: boolean = true,
  category?: string
) {
  const queryClient = useQueryClient();

  const query = useQuery<AdminCourseListResponse, ApiError>({
    queryKey: ['admin', 'courses', search, isActive, page, category],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), per_page: '20' });
      if (search && search.trim() !== '') {
        params.append('search', search.trim());
      }
      if (isActive !== undefined && isActive !== 'all' && isActive !== '') {
        params.append('is_active', String(isActive));
      }
      if (category && category !== 'all' && category.trim() !== '') {
        params.append('category', category.trim());
      }
      return apiClient<AdminCourseListResponse>(`/admin/courses?${params.toString()}`);
    },
    enabled,
    staleTime: 15 * 1000,
  });

  const createMutation = useMutation<AdminCourse, ApiError, CreateCoursePayload>({
    mutationFn: (payload) =>
      apiClient<AdminCourse>('/admin/courses', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const reorderCourseMutation = useMutation<
    AdminCourse,
    ApiError,
    { courseId: string; direction?: 'up' | 'down' | 'top' | 'bottom'; sort_order?: number }
  >({
    mutationFn: ({ courseId, ...body }) =>
      apiClient<AdminCourse>(`/admin/courses/${courseId}/reorder`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
    },
  });

  return {
    courses: query.data?.items ?? [],
    pagination: query.data?.pagination,
    kpis: query.data?.kpis,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createCourse: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    reorderCourse: reorderCourseMutation.mutateAsync,
    isReorderingCourse: reorderCourseMutation.isPending,
  };
}

export function useAdminCourseDetail(id: string) {
  const queryClient = useQueryClient();

  const query = useQuery<AdminCourse, ApiError>({
    queryKey: ['admin', 'course', id],
    queryFn: () => apiClient<AdminCourse>(`/admin/courses/${id}`),
    enabled: !!id,
    staleTime: 10 * 1000,
  });

  const updateMutation = useMutation<AdminCourse, ApiError, UpdateCoursePayload>({
    mutationFn: (payload) =>
      apiClient<AdminCourse>(`/admin/courses/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'course', id], data);
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['course', id] });
      queryClient.invalidateQueries({ queryKey: ['course', data.slug] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const toggleStatusMutation = useMutation<AdminCourse, ApiError, void>({
    mutationFn: () =>
      apiClient<AdminCourse>(`/admin/courses/${id}/toggle-status`, {
        method: 'POST',
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'course', id], data);
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const deleteMutation = useMutation<{ action_taken: string; message: string }, ApiError, void>({
    mutationFn: () =>
      apiClient<{ action_taken: string; message: string }>(`/admin/courses/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const createPartMutation = useMutation<AdminCoursePart, ApiError, CreateCoursePartPayload>({
    mutationFn: (payload) =>
      apiClient<AdminCoursePart>(`/admin/courses/${id}/parts`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'course', id] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['course', id] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const updatePartMutation = useMutation<
    AdminCoursePart,
    ApiError,
    { partId: string; data: UpdateCoursePartPayload }
  >({
    mutationFn: ({ partId, data }) =>
      apiClient<AdminCoursePart>(`/admin/courses/${id}/parts/${partId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'course', id] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['course', id] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const deletePartMutation = useMutation<
    { action_taken: string; message: string },
    ApiError,
    string | { partId: string; force?: boolean }
  >({
    mutationFn: (args) => {
      const partId = typeof args === 'string' ? args : args.partId;
      const force = typeof args === 'string' ? false : !!args.force;
      return apiClient<{ action_taken: string; message: string }>(
        `/admin/courses/${id}/parts/${partId}${force ? '?force=1' : ''}`,
        {
          method: 'DELETE',
        }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'course', id] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['course', id] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const restorePartMutation = useMutation<AdminCoursePart, ApiError, string>({
    mutationFn: (partId) =>
      apiClient<AdminCoursePart>(`/admin/courses/${id}/parts/${partId}/restore`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'course', id] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['course', id] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const reorderPartsMutation = useMutation<AdminCoursePart[], ApiError, string[]>({
    mutationFn: (partIds) =>
      apiClient<AdminCoursePart[]>(`/admin/courses/${id}/parts/reorder`, {
        method: 'POST',
        body: JSON.stringify({ part_ids: partIds }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'course', id] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['course', id] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  return {
    course: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    updateCourse: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    toggleStatus: toggleStatusMutation.mutateAsync,
    isTogglingStatus: toggleStatusMutation.isPending,
    deleteCourse: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    createPart: createPartMutation.mutateAsync,
    isCreatingPart: createPartMutation.isPending,
    updatePart: updatePartMutation.mutateAsync,
    isUpdatingPart: updatePartMutation.isPending,
    deletePart: deletePartMutation.mutateAsync,
    isDeletingPart: deletePartMutation.isPending,
    restorePart: restorePartMutation.mutateAsync,
    isRestoringPart: restorePartMutation.isPending,
    reorderParts: reorderPartsMutation.mutateAsync,
    isReorderingParts: reorderPartsMutation.isPending,
  };
}

export interface UpsertCourseFilterPayload {
  name_ar: string;
  name_en: string;
  old_name_ar?: string;
  old_name_en?: string;
  course_ids?: string[];
}

export interface DeleteCourseFilterPayload {
  name_ar?: string;
  name_en?: string;
  key?: string;
}

export function useAdminCourseFilters(enabled: boolean = true) {
  const queryClient = useQueryClient();

  const query = useQuery<{ filters: AdminCourseFilterTab[] }, ApiError>({
    queryKey: ['admin', 'course-filters'],
    queryFn: () => apiClient<{ filters: AdminCourseFilterTab[] }>('/admin/courses/filters'),
    enabled,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'course-filters'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'course'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'cms'] });
    queryClient.invalidateQueries({ queryKey: ['public', 'landing-cms'] });
    queryClient.invalidateQueries({ queryKey: ['courses'] });
  };

  const upsertMutation = useMutation<{ filters: AdminCourseFilterTab[] }, ApiError, UpsertCourseFilterPayload>({
    mutationFn: (payload) =>
      apiClient<{ filters: AdminCourseFilterTab[] }>('/admin/courses/filters', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation<{ filters: AdminCourseFilterTab[] }, ApiError, DeleteCourseFilterPayload>({
    mutationFn: (payload) =>
      apiClient<{ filters: AdminCourseFilterTab[] }>('/admin/courses/filters', {
        method: 'DELETE',
        body: JSON.stringify(payload),
      }),
    onSuccess: invalidateAll,
  });

  return {
    filters: query.data?.filters ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
    upsertFilter: upsertMutation.mutateAsync,
    isSavingFilter: upsertMutation.isPending,
    deleteFilter: deleteMutation.mutateAsync,
    isDeletingFilter: deleteMutation.isPending,
  };
}

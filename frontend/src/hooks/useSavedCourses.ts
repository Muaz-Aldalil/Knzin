'use client';

import { useState, useEffect, useCallback } from 'react';

export const SAVED_COURSES_STORAGE_KEY = 'knzin_saved_courses_v1';
const SAVED_COURSES_EVENT = 'knzin_saved_courses_changed';

export interface SavedCourseItem {
  id: string;
  course_id?: string;
  slug: string;
  title_ar: string;
  title_en: string;
  part_number?: number | null;
  partNumber?: number | null;
  part_title_ar?: string | null;
  partTitle_ar?: string | null;
  part_title_en?: string | null;
  partTitle_en?: string | null;
  cover_image_url?: string | null;
  coverImageUrl?: string | null;
  bundle_price_cents?: number;
  priceUsd?: number;
  tickets?: number;
  itemType?: 'course' | 'part';
  saved_at: string;
}

export type SaveCourseInput = Omit<SavedCourseItem, 'id' | 'saved_at'>;

export function buildSavedItemKey(slug: string, partNumber?: number | null): string {
  const cleanSlug = (slug || '').trim();
  if (typeof partNumber === 'number' && partNumber > 0) {
    return `${cleanSlug}::part-${partNumber}`;
  }
  return cleanSlug;
}

export function readSavedCoursesFromStorage(): SavedCourseItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_COURSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedCourseItem =>
        Boolean(item && typeof item.slug === 'string' && item.slug.trim())
    );
  } catch {
    return [];
  }
}

export function writeSavedCoursesToStorage(items: SavedCourseItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_COURSES_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(SAVED_COURSES_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function useSavedCourses() {
  const [savedItems, setSavedItems] = useState<SavedCourseItem[]>([]);

  const syncFromStorage = useCallback(() => {
    setSavedItems(readSavedCoursesFromStorage());
  }, []);

  useEffect(() => {
    syncFromStorage();
    if (typeof window === 'undefined') return;

    const handleChange = () => syncFromStorage();
    window.addEventListener(SAVED_COURSES_EVENT, handleChange);
    window.addEventListener('storage', handleChange);
    return () => {
      window.removeEventListener(SAVED_COURSES_EVENT, handleChange);
      window.removeEventListener('storage', handleChange);
    };
  }, [syncFromStorage]);

  const isCourseSaved = useCallback(
    (slug: string, partNumber?: number | null): boolean => {
      const key = buildSavedItemKey(slug, partNumber);
      return savedItems.some((item) => item.id === key);
    },
    [savedItems]
  );

  const toggleSaveCourse = useCallback(
    (input: SaveCourseInput): boolean => {
      const resolvedPartNum = input.part_number ?? input.partNumber ?? null;
      const key = buildSavedItemKey(input.slug, resolvedPartNum);
      const current = readSavedCoursesFromStorage();
      const exists = current.some((item) => item.id === key);

      if (exists) {
        const next = current.filter((item) => item.id !== key);
        writeSavedCoursesToStorage(next);
        setSavedItems(next);
        return false;
      }

      const newItem: SavedCourseItem = {
        ...input,
        course_id: input.course_id || input.slug,
        part_number: resolvedPartNum,
        part_title_ar: input.part_title_ar ?? input.partTitle_ar ?? null,
        part_title_en: input.part_title_en ?? input.partTitle_en ?? null,
        cover_image_url: input.cover_image_url ?? input.coverImageUrl ?? null,
        bundle_price_cents:
          input.bundle_price_cents ??
          (typeof input.priceUsd === 'number' ? Math.round(input.priceUsd * 100) : undefined),
        id: key,
        saved_at: new Date().toISOString(),
      };
      const next = [newItem, ...current];
      writeSavedCoursesToStorage(next);
      setSavedItems(next);
      return true;
    },
    []
  );

  const removeSavedCourse = useCallback((id: string) => {
    const current = readSavedCoursesFromStorage();
    const next = current.filter((item) => item.id !== id);
    writeSavedCoursesToStorage(next);
    setSavedItems(next);
  }, []);

  return {
    savedItems,
    isCourseSaved,
    toggleSaveCourse,
    removeSavedCourse,
    isSaved: isCourseSaved,
    toggleSave: toggleSaveCourse,
  };
}

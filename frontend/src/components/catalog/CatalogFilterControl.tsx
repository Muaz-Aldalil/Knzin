/**
 * Purpose: Unified Cone/Funnel icon-triggered 1-click Select Dropdown merging Category filtration, 6 Sort modes, and Saved filter.
 * Reused In: frontend/src/components/catalog/CatalogClientView.tsx (unit-tested in UnifiedCatalogFiltrationInvariants.test.ts).
 * Key Props/Inputs: selectedCategory, onCategoryChange, categoryOptions, totalBaseCoursesCount, showCategoryFilter, allCategoriesLabel, sortBy, onSortChange, savedOnly, onSavedOnlyChange, savedCatalogCount, onResetAll.
 */
'use client';

import React, { memo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Bookmark, RotateCcw } from 'lucide-react';
import type { CourseData } from '@/components/catalog/CourseCard';
import type { CourseCategoryFilterItem } from '@/types/cms';
import {
  FunnelConeIcon,
  Select,
  SelectHeader,
  SelectItem,
  SelectListBox,
  SelectPopover,
  SelectSection,
  SelectSeparator,
  SelectTrigger,
} from '@/components/ui/select-dropdown';

export const DEFAULT_COURSE_PURCHASE_BASELINE = 2397;

export type CatalogSortOption =
  | 'featured'
  | 'most_purchased'
  | 'newest'
  | 'most_tickets'
  | 'price_asc'
  | 'price_desc';

export const CATALOG_SORT_OPTIONS: readonly CatalogSortOption[] = [
  'featured',
  'most_purchased',
  'newest',
  'most_tickets',
  'price_asc',
  'price_desc',
] as const;

const CATALOG_SORT_SET: ReadonlySet<string> = new Set<string>(CATALOG_SORT_OPTIONS);

/**
 * Closed allowlist guard preventing untrusted/unknown sort keys from entering catalog state.
 */
export function isCatalogSortOption(value: unknown): value is CatalogSortOption {
  return typeof value === 'string' && CATALOG_SORT_SET.has(value);
}

export const SORT_TRANSLATION_KEY_MAP: Record<
  CatalogSortOption,
  | 'sortFeatured'
  | 'sortMostPurchased'
  | 'sortNewest'
  | 'sortMostTickets'
  | 'sortPriceAsc'
  | 'sortPriceDesc'
> = {
  featured: 'sortFeatured',
  most_purchased: 'sortMostPurchased',
  newest: 'sortNewest',
  most_tickets: 'sortMostTickets',
  price_asc: 'sortPriceAsc',
  price_desc: 'sortPriceDesc',
};

export interface CatalogCategoryOption {
  key: string;
  label_ar: string;
  label_en: string;
  count: number;
}

function extractCourseCategories(
  course: CourseData
): Array<{ name_ar: string; name_en: string }> {
  if (Array.isArray(course.categories) && course.categories.length > 0) {
    return course.categories
      .map((c) => ({
        name_ar: (c?.name_ar || c?.name_en || '').trim(),
        name_en: (c?.name_en || c?.name_ar || '').trim(),
      }))
      .filter((c) => c.name_ar || c.name_en);
  }
  const catAr = (course.category_ar || course.category_en || '').trim();
  const catEn = (course.category_en || course.category_ar || '').trim();
  return catAr || catEn ? [{ name_ar: catAr || catEn, name_en: catEn || catAr }] : [];
}

/**
 * Pure dynamic category builder merging Admin CMS custom_categories + course-assigned multi-category arrays,
 * computing live counts across countableCourses (preserving 100% Admin Dashboard category compatibility).
 */
export function buildCatalogCategoryOptions(
  allCourses: readonly CourseData[],
  countableCourses: readonly CourseData[],
  customCategories?: readonly CourseCategoryFilterItem[] | null
): CatalogCategoryOption[] {
  const options: CatalogCategoryOption[] = [];

  const findExisting = (nameAr: string, nameEn: string) => {
    const normAr = nameAr.trim().toLowerCase();
    const normEn = nameEn.trim().toLowerCase();
    return options.find(
      (opt) =>
        (normEn && opt.label_en.trim().toLowerCase() === normEn) ||
        (normAr && opt.label_ar.trim().toLowerCase() === normAr) ||
        (normEn && opt.key === normEn) ||
        (normAr && opt.key === normAr)
    );
  };

  if (Array.isArray(customCategories)) {
    for (const customCat of customCategories) {
      const nameAr = (customCat?.name_ar || customCat?.name_en || '').trim();
      const nameEn = (customCat?.name_en || customCat?.name_ar || '').trim();
      if (!nameAr && !nameEn) continue;
      if (!findExisting(nameAr, nameEn)) {
        options.push({
          key: (nameEn || nameAr).toLowerCase(),
          label_ar: nameAr || nameEn,
          label_en: nameEn || nameAr,
          count: 0,
        });
      }
    }
  }

  for (const course of allCourses) {
    for (const cat of extractCourseCategories(course)) {
      if (!cat.name_ar && !cat.name_en) continue;
      if (!findExisting(cat.name_ar, cat.name_en)) {
        options.push({
          key: (cat.name_en || cat.name_ar).toLowerCase(),
          label_ar: cat.name_ar || cat.name_en,
          label_en: cat.name_en || cat.name_ar,
          count: 0,
        });
      }
    }
  }

  for (const course of countableCourses) {
    const countedKeys = new Set<string>();
    for (const cat of extractCourseCategories(course)) {
      if (!cat.name_ar && !cat.name_en) continue;
      const existing = findExisting(cat.name_ar, cat.name_en);
      if (existing && !countedKeys.has(existing.key)) {
        existing.count += 1;
        countedKeys.add(existing.key);
      }
    }
  }

  return options;
}

/**
 * Pure multi-category course filter matching courses linked to one or multiple Admin categories.
 */
export function filterCoursesByCategory<T extends CourseData>(
  courses: readonly T[],
  selectedCategoryKey: string,
  categoryOptions: readonly CatalogCategoryOption[]
): T[] {
  if (!selectedCategoryKey || selectedCategoryKey === 'all') {
    return [...courses];
  }

  const activeCategory = categoryOptions.find((opt) => opt.key === selectedCategoryKey);
  if (!activeCategory) {
    return [...courses];
  }

  const targetAr = activeCategory.label_ar.trim().toLowerCase();
  const targetEn = activeCategory.label_en.trim().toLowerCase();

  return courses.filter((course) =>
    extractCourseCategories(course).some((entry) => {
      const catAr = entry.name_ar.trim().toLowerCase();
      const catEn = entry.name_en.trim().toLowerCase();
      return (
        (catEn && (catEn === targetEn || catEn === activeCategory.key)) ||
        (catAr && (catAr === targetAr || catAr === activeCategory.key))
      );
    })
  );
}

/**
 * Pure deterministic comparator across all 6 approved catalog sort modes using O(N) pre-computed
 * Schwartzian decoration so ISO timestamps and numeric fields are normalized once per course:
 * - 'featured' (Default): Pins free courses (bundle_price_cents === 0) first, then Admin sort_order ASC, then purchase_count DESC.
 * - 'most_purchased', 'newest', 'most_tickets', 'price_asc', 'price_desc': Sorts purely by the chosen rule with deterministic tie-breakers.
 */
export function sortCatalogCourses<T extends CourseData>(
  courses: readonly T[],
  sortBy: CatalogSortOption
): T[] {
  const safeSort: CatalogSortOption = isCatalogSortOption(sortBy) ? sortBy : 'featured';

  const decorated = courses.map((course) => {
    const purchases =
      typeof course.purchase_count === 'number'
        ? course.purchase_count
        : DEFAULT_COURSE_PURCHASE_BASELINE;
    const sortOrder = typeof course.sort_order === 'number' ? course.sort_order : 9999;
    const price = typeof course.bundle_price_cents === 'number' ? course.bundle_price_cents : 0;
    const tickets =
      typeof course.bundle_promotional_tickets === 'number'
        ? course.bundle_promotional_tickets
        : 0;
    const parsedCreated = course.created_at ? Date.parse(course.created_at) : 0;
    const created = Number.isFinite(parsedCreated) ? parsedCreated : 0;
    const freeFlag = price === 0 ? 0 : 1;
    const slug = course.slug || '';

    return {
      course,
      purchases,
      sortOrder,
      price,
      tickets,
      created,
      freeFlag,
      slug,
    };
  });

  decorated.sort((a, b) => {
    switch (safeSort) {
      case 'most_purchased':
        return (
          b.purchases - a.purchases ||
          a.sortOrder - b.sortOrder ||
          a.slug.localeCompare(b.slug)
        );

      case 'newest':
        return (
          b.created - a.created ||
          a.sortOrder - b.sortOrder ||
          a.slug.localeCompare(b.slug)
        );

      case 'most_tickets':
        return (
          b.tickets - a.tickets ||
          b.purchases - a.purchases ||
          a.sortOrder - b.sortOrder ||
          a.slug.localeCompare(b.slug)
        );

      case 'price_asc':
        return (
          a.price - b.price ||
          b.tickets - a.tickets ||
          a.sortOrder - b.sortOrder ||
          a.slug.localeCompare(b.slug)
        );

      case 'price_desc':
        return (
          b.price - a.price ||
          b.tickets - a.tickets ||
          a.sortOrder - b.sortOrder ||
          a.slug.localeCompare(b.slug)
        );

      case 'featured':
      default:
        return (
          a.freeFlag - b.freeFlag ||
          a.sortOrder - b.sortOrder ||
          b.purchases - a.purchases ||
          a.created - b.created ||
          a.slug.localeCompare(b.slug)
        );
    }
  });

  return decorated.map((entry) => entry.course);
}

export interface CatalogFilterControlProps {
  selectedCategory: string;
  onCategoryChange: (nextCategory: string) => void;
  categoryOptions: readonly CatalogCategoryOption[];
  totalBaseCoursesCount: number;
  showCategoryFilter?: boolean;
  allCategoriesLabel?: string;
  sortBy: CatalogSortOption;
  onSortChange: (nextSort: CatalogSortOption) => void;
  savedOnly: boolean;
  onSavedOnlyChange: (nextSavedOnly: boolean) => void;
  savedCatalogCount: number;
  onResetAll: () => void;
}

function CatalogFilterControlComponent({
  selectedCategory,
  onCategoryChange,
  categoryOptions = [],
  totalBaseCoursesCount,
  showCategoryFilter = true,
  allCategoriesLabel,
  sortBy,
  onSortChange,
  savedOnly,
  onSavedOnlyChange,
  savedCatalogCount,
  onResetAll,
}: CatalogFilterControlProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const tCatalog = useTranslations('catalog');

  const safeCategoryOptions = Array.isArray(categoryOptions) ? categoryOptions : [];
  const safeSort: CatalogSortOption = isCatalogSortOption(sortBy) ? sortBy : 'featured';
  const hasCategoriesSection = showCategoryFilter && safeCategoryOptions.length > 0;
  const isCategoryFiltered = hasCategoriesSection && selectedCategory !== 'all';
  const activeFiltersCount =
    (isCategoryFiltered ? 1 : 0) +
    (safeSort !== 'featured' ? 1 : 0) +
    (savedOnly ? 1 : 0);
  const hasActiveFilters = activeFiltersCount > 0;

  return (
    <Select dir={isAr ? 'rtl' : 'ltr'}>
      <SelectTrigger
        data-testid="catalog-funnel-trigger"
        active={hasActiveFilters}
        aria-label={tCatalog('filterAndSort')}
        title={tCatalog('filterAndSort')}
      >
        <FunnelConeIcon
          className={hasActiveFilters ? 'size-4 text-white' : 'size-4 text-primary'}
        />
        {hasActiveFilters && (
          <bdi
            dir="ltr"
            data-testid="catalog-funnel-active-count"
            className="inline-flex items-center justify-center min-w-[18px] h-4.5 px-1 rounded-md bg-white/20 text-white text-[11px] font-extrabold font-mono tabular-nums"
          >
            {activeFiltersCount}
          </bdi>
        )}
      </SelectTrigger>

      <SelectPopover
        align="end"
        data-testid="catalog-funnel-dropdown-menu"
      >
        <SelectListBox dir={isAr ? 'rtl' : 'ltr'} role="menu" aria-label={tCatalog('filterAndSort')}>
          {hasCategoriesSection && (
            <>
              <SelectSection>
                <SelectHeader>{tCatalog('categoriesHeading')}</SelectHeader>
                <SelectItem
                  selected={selectedCategory === 'all'}
                  data-testid="catalog-filter-category-all"
                  onSelect={() => onCategoryChange('all')}
                  trailing={
                    <bdi
                      dir="ltr"
                      className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md text-[11px] font-extrabold font-mono tabular-nums ${
                        selectedCategory === 'all'
                          ? 'bg-white/20 text-white'
                          : 'bg-surface-secondary text-content-muted'
                      }`}
                    >
                      {totalBaseCoursesCount}
                    </bdi>
                  }
                >
                  <span>{allCategoriesLabel || tCatalog('allCategories')}</span>
                </SelectItem>

                {safeCategoryOptions.map((cat) => {
                  const isCatSelected = selectedCategory === cat.key;
                  return (
                    <SelectItem
                      key={cat.key}
                      selected={isCatSelected}
                      data-testid={`catalog-filter-category-${cat.key}`}
                      onSelect={() => onCategoryChange(cat.key)}
                      trailing={
                        <bdi
                          dir="ltr"
                          className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md text-[11px] font-extrabold font-mono tabular-nums ${
                            isCatSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-surface-secondary text-content-muted'
                          }`}
                        >
                          {cat.count}
                        </bdi>
                      }
                    >
                      <span>{isAr ? cat.label_ar : cat.label_en}</span>
                    </SelectItem>
                  );
                })}
              </SelectSection>

              <SelectSeparator />
            </>
          )}

          <SelectSection>
            <SelectHeader>{tCatalog('sortByHeading')}</SelectHeader>
            {CATALOG_SORT_OPTIONS.map((optionKey) => {
              const isSelected = safeSort === optionKey;
              return (
                <SelectItem
                  key={optionKey}
                  selected={isSelected}
                  data-testid={`catalog-sort-option-${optionKey}`}
                  onSelect={() => {
                    if (isCatalogSortOption(optionKey)) {
                      onSortChange(optionKey);
                    }
                  }}
                >
                  {tCatalog(SORT_TRANSLATION_KEY_MAP[optionKey])}
                </SelectItem>
              );
            })}
          </SelectSection>

          <SelectSeparator />

          <SelectSection>
            <SelectHeader>{tCatalog('quickFiltersHeading')}</SelectHeader>
            <SelectItem
              selected={savedOnly}
              data-testid="catalog-quick-filter-saved"
              onSelect={() => onSavedOnlyChange(!savedOnly)}
              trailing={
                <bdi
                  dir="ltr"
                  className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md text-[11px] font-extrabold font-mono tabular-nums ${
                    savedOnly
                      ? 'bg-white/20 text-white'
                      : 'bg-surface-secondary text-content-muted'
                  }`}
                >
                  {savedCatalogCount}
                </bdi>
              }
            >
              <Bookmark
                aria-hidden="true"
                className="size-4 shrink-0"
                fill={savedOnly ? 'currentColor' : 'none'}
              />
              <span>{tCatalog('savedCoursesFilter')}</span>
            </SelectItem>
          </SelectSection>

          {hasActiveFilters && (
            <>
              <SelectSeparator />
              <SelectItem
                data-testid="catalog-funnel-panel-reset"
                onSelect={() => onResetAll()}
              >
                <RotateCcw aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                <span className="text-primary font-bold">{tCatalog('resetAllFilters')}</span>
              </SelectItem>
            </>
          )}
        </SelectListBox>
      </SelectPopover>
    </Select>
  );
}

export const CatalogFilterControl = memo(CatalogFilterControlComponent);

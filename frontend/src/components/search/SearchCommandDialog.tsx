'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import {
  Search,
  X,
  Play,
  FileText,
  Clock,
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Layers,
  AlertCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { SearchResponse } from '@/lib/search/types';

const POPULAR_SUGGESTIONS = [
  { ar: 'علاج خدوش الصبغ بالنانو', en: 'Nano scratch removal' },
  { ar: 'تشخيص شورت الباور والـ VDD', en: 'Power IC short diagnosis' },
  { ar: 'فك وتركيب رقاقات BGA', en: 'BGA chip soldering & reballing' },
  { ar: 'إتقان فوتوشوب وإليستريتور', en: 'Photoshop & Illustrator mastery' },
  { ar: 'معالجة جلد السيارات الطبيعي', en: 'Natural leather restoration' },
];

interface SearchCommandDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant?: 'desktop' | 'mobile';
}

export function SearchCommandDialog({
  open,
  onOpenChange,
  variant = 'desktop',
}: SearchCommandDialogProps) {
  const locale = useLocale();
  const t = useTranslations('nav');
  const isRtl = locale === 'ar';
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [filterKind, setFilterKind] = useState<'all' | 'video' | 'lesson'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  // Focus input when opened via keyboard shortcut or mobile button (only for the visible viewport variant)
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        if (containerRef.current && containerRef.current.offsetParent !== null) {
          inputRef.current?.focus();
        }
      }, 20);
      return () => clearTimeout(timer);
    } else {
      setActiveIndex(-1);
    }
  }, [open]);

  // Close dropdown when clicking outside or pressing Escape (no page overlay)
  useEffect(() => {
    if (!open) return;

    const handlePointerDownOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-search-trigger="true"]')) {
        return;
      }
      if (
        containerRef.current &&
        containerRef.current.offsetParent !== null &&
        !containerRef.current.contains(e.target as Node)
      ) {
        onOpenChange(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
        inputRef.current?.blur();
      }
    };

    document.addEventListener('mousedown', handlePointerDownOutside);
    document.addEventListener('touchstart', handlePointerDownOutside, { passive: true });
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
      document.removeEventListener('touchstart', handlePointerDownOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open, onOpenChange]);

  // Debounced search effect
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setData(null);
      setIsLoading(false);
      setError(null);
      setActiveIndex(-1);
      return;
    }

    setIsLoading(true);
    setError(null);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: trimmed, sort: 'relevance' }),
        });

        if (!res.ok) {
          throw new Error('Search failed to fetch results');
        }

        const json: SearchResponse = await res.json();
        setData(json);
        setActiveIndex(json.results.length > 0 ? 0 : -1);
      } catch {
        setError(
          isRtl
            ? 'حدث خطأ أثناء البحث، يرجى المحاولة ثانية'
            : 'Error retrieving search results'
        );
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, isRtl]);

  const handleSelectSuggestion = (suggestedText: string) => {
    setQuery(suggestedText);
    onOpenChange(true);
    inputRef.current?.focus();
  };

  const filteredResults =
    data?.results.filter((result) => {
      if (filterKind === 'all') return true;
      return result.kind === filterKind;
    }) || [];

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onOpenChange(false);
      inputRef.current?.blur();
      return;
    }

    if (!query.trim()) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % POPULAR_SUGGESTIONS.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev <= 0 ? POPULAR_SUGGESTIONS.length - 1 : prev - 1
        );
      } else if (
        e.key === 'Enter' &&
        activeIndex >= 0 &&
        activeIndex < POPULAR_SUGGESTIONS.length
      ) {
        e.preventDefault();
        const picked = POPULAR_SUGGESTIONS[activeIndex];
        handleSelectSuggestion(isRtl ? picked.ar : picked.en);
      }
      return;
    }

    if (filteredResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? filteredResults.length - 1 : prev - 1
      );
    } else if (
      e.key === 'Enter' &&
      activeIndex >= 0 &&
      activeIndex < filteredResults.length
    ) {
      e.preventDefault();
      const target = filteredResults[activeIndex];
      onOpenChange(false);
      router.push(target.href as any);
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid={
        variant === 'mobile'
          ? 'search-dropdown-mobile'
          : 'search-dropdown-desktop'
      }
      className={
        variant === 'mobile'
          ? 'static sm:relative w-full'
          : 'relative ms-1.5 hidden lg:block w-56 xl:w-72 2xl:w-80 shrink-0'
      }
    >
      {/* Search Input Box inside the Top Navbar (Desktop, Tablet & Mobile) */}
      <div
        className={`flex items-center gap-2 px-2.5 sm:px-3 h-9 rounded-xl bg-surface-secondary border transition-colors ${
          open
            ? 'border-border-strong'
            : 'border-border-subtle hover:border-border'
        }`}
      >
        <Search className="w-4 h-4 text-content-muted shrink-0" />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => onOpenChange(true)}
          onClick={() => onOpenChange(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) onOpenChange(true);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-medium text-content-primary placeholder:text-content-muted outline-none border-none ring-0 focus:ring-0"
        />

        {isLoading && (
          <Loader2 className="w-3.5 h-3.5 text-primary animate-spin shrink-0" />
        )}

        {query && !isLoading && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="p-0.5 rounded-md text-content-muted hover:text-content-primary transition-colors cursor-pointer"
            title={isRtl ? 'مسح البحث' : 'Clear search'}
            aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {!query && !open && variant === 'desktop' && (
          <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-content-muted bg-surface border border-border-subtle rounded select-none shrink-0">
            /
          </kbd>
        )}
      </div>

      {/* Anchored Dropdown Menu Directly Below the Search Input (Zero Page Overlay, Expanded +15% Left & Right) */}
      {open && (
        <div
          role="listbox"
          data-testid="search-anchored-dropdown-panel"
          className={`absolute top-full mt-1.5 z-50 rounded-xl bg-surface border border-border-subtle shadow-2xl overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150 ${
            variant === 'mobile'
              ? 'start-0 w-full'
              : '-start-[15%] w-[508px] xl:w-[628px] max-w-[calc(100vw-2rem)]'
          }`}
        >
          {/* Filter Pills when search results exist */}
          {query.trim() && data && data.results.length > 0 && (
            <div className="flex items-center justify-between px-3.5 sm:px-4 py-2 sm:py-2.5 bg-surface-secondary border-b border-border-subtle text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFilterKind('all')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                    filterKind === 'all'
                      ? 'bg-primary text-white'
                      : 'text-content-muted hover:text-content-primary'
                  }`}
                >
                  {isRtl ? 'الكل' : 'All'} ({data.count})
                </button>

                <button
                  type="button"
                  onClick={() => setFilterKind('video')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                    filterKind === 'video'
                      ? 'bg-primary text-white'
                      : 'text-content-muted hover:text-content-primary'
                  }`}
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>{isRtl ? 'فيديو' : 'Videos'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterKind('lesson')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                    filterKind === 'lesson'
                      ? 'bg-primary text-white'
                      : 'text-content-muted hover:text-content-primary'
                  }`}
                >
                  <FileText className="w-3 h-3" />
                  <span>{isRtl ? 'دروس' : 'Lessons'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Dropdown Content Body (+15% max-h on Tablet & Desktop sm:max-h-[69vh], unchanged max-h-[60vh] on Mobile) */}
          <div
            data-testid="search-results-scroll-box"
            className="max-h-[60vh] sm:max-h-[69vh] overflow-y-auto py-2 sm:py-2.5"
          >
            {/* Zero-Query State: Polymarket-style "Trending" + TrendingUp icon rows */}
            {!query.trim() && (
              <div>
                <div className="px-4 pt-1.5 pb-2 text-xs font-medium text-content-muted">
                  {isRtl ? 'الأكثر بحثاً' : 'Trending'}
                </div>
                <div className="flex flex-col">
                  {POPULAR_SUGGESTIONS.map((sug, i) => {
                    const text = isRtl ? sug.ar : sug.en;
                    const isHighlighted = activeIndex === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSelectSuggestion(text)}
                        onMouseEnter={() => setActiveIndex(i)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-start transition-colors cursor-pointer ${
                          isHighlighted
                            ? 'bg-surface-secondary text-content-primary'
                            : 'text-content-primary hover:bg-surface-secondary/70'
                        }`}
                      >
                        <TrendingUp className="w-4 h-4 text-content-muted shrink-0" />
                        <span className="text-sm font-bold truncate">
                          {text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Loading State */}
            {query.trim() && isLoading && !data && (
              <div className="py-8 text-center space-y-2">
                <Loader2 className="w-6 h-6 text-primary animate-spin mx-auto" />
                <div className="text-xs font-semibold text-content-muted">
                  {isRtl ? 'جارٍ البحث...' : 'Searching...'}
                </div>
              </div>
            )}

            {/* Error State */}
            {query.trim() && error && (
              <div className="mx-3 my-2 p-3 rounded-xl bg-surface-secondary border border-border-subtle text-center space-y-1.5">
                <AlertCircle className="w-5 h-5 text-red-500 mx-auto" />
                <div className="text-xs font-bold text-red-500">{error}</div>
              </div>
            )}

            {/* Empty State */}
            {query.trim() && !isLoading && data && filteredResults.length === 0 && (
              <div className="py-8 px-4 text-center space-y-1.5">
                <div className="text-xs font-bold text-content-primary">
                  {isRtl ? 'لم نعثر على نتائج مطابقة' : 'No matching results found'}
                </div>
                <div className="text-[11px] text-content-muted">
                  {isRtl
                    ? `لا توجد نتائج لـ "${query}"`
                    : `No results for "${query}"`}
                </div>
              </div>
            )}

            {/* Live Results List (Horizontal Row Layout Across Expanded Width) */}
            {query.trim() &&
              filteredResults.map((result, idx) => {
                const isVideo = result.kind === 'video';
                const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
                const isSelected = idx === activeIndex;

                return (
                  <Link
                    key={idx}
                    href={result.href}
                    data-testid="search-result-item"
                    onClick={() => onOpenChange(false)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    aria-selected={isSelected}
                    className={`group block px-4 py-3 sm:px-5 sm:py-3.5 border-b last:border-b-0 border-border-subtle/60 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-surface-secondary'
                        : 'hover:bg-surface-secondary/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      {/* Start Side: Horizontal Primary Info + Inline Reason */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 flex-1 min-w-0">
                        <div className="flex items-center gap-2 min-w-0 sm:max-w-[58%] shrink-0">
                          {isVideo ? (
                            <Badge
                              variant="video"
                              size="sm"
                              icon={<Play className="w-3 h-3 fill-current shrink-0" />}
                            >
                              <span>{isRtl ? 'فيديو' : 'Video'}</span>
                            </Badge>
                          ) : (
                            <Badge
                              variant="lesson"
                              size="sm"
                              icon={<FileText className="w-3 h-3 shrink-0" />}
                            >
                              <span>{isRtl ? 'درس' : 'Lesson'}</span>
                            </Badge>
                          )}

                          <h3 className="text-xs sm:text-sm font-extrabold text-content-primary group-hover:text-primary transition-colors truncate">
                            {result.lessonTitle}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 flex-1 min-w-0 text-[11px] text-content-secondary">
                          <span className="hidden sm:inline text-content-muted">•</span>
                          <span className="font-bold text-primary truncate max-w-[140px] shrink-0">
                            {result.courseTitle}
                          </span>
                          <span className="text-content-muted">•</span>
                          <p className="truncate flex-1 min-w-0">
                            {result.keyPoints && result.keyPoints.length > 0
                              ? result.keyPoints[0]
                              : result.reason}
                          </p>
                        </div>
                      </div>

                      {/* End Side: Timestamp & Action Trigger */}
                      <div className="flex items-center gap-2 shrink-0">
                        {isVideo && result.momentLabel && (
                          <span className="inline-flex items-center gap-1 text-accent text-[11px] font-bold">
                            <Clock className="w-3 h-3 text-accent" />
                            <span>{result.momentLabel}</span>
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-secondary group-hover:bg-primary group-hover:text-white text-content-primary text-[11px] font-semibold transition-colors">
                          {isVideo ? (
                            <Play className="w-3 h-3 fill-current" />
                          ) : (
                            <Layers className="w-3 h-3" />
                          )}
                          <ArrowIcon className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
          </div>

          {/* Footer info bar (Desktop >= 640px only; hidden on touch-first mobile viewports) */}
          <div
            data-testid="search-keyboard-instructions"
            className="hidden sm:flex px-4 py-2 bg-surface-secondary border-t border-border-subtle items-center justify-between text-[11px] text-content-muted"
          >
            <span>
              {isRtl
                ? 'استخدم الأسهم أو الفأرة للاختيار'
                : 'Use arrow keys or mouse to navigate'}
            </span>
            <div className="flex items-center gap-2.5">
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle font-mono text-[10px]">
                  ↵
                </kbd>{' '}
                {isRtl ? 'للانتقال' : 'to select'}
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle font-mono text-[10px]">
                  esc
                </kbd>{' '}
                {isRtl ? 'للإغلاق' : 'to close'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

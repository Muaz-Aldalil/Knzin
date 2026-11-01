'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import {
  Search,
  SlidersHorizontal,
  Play,
  FileText,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { SearchResponse, SortOption } from '@/lib/search/types';
import { Badge } from '@/components/ui/badge';
import { SearchInput } from '@/components/ui/search-input';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { getUserErrorMessage } from '@/lib/user-error';

const SUGGESTED_QUERIES_AR = [
  'علاج خدوش الصبغ بالنانو',
  'حساب أحمال الطاقة الشمسية والإنفرتر',
  'تشخيص شورت الباور والـ VDD',
  'شحن غاز التبريد R410A بالميزان',
  'برمجة كاميرات المراقبة IP عن بعد',
  'تدريج السكين فيد ونحت اللحية',
  'معايرة طاحونة الإسبريسو واللاتيه آرت',
  'تسعير مشاريع الفريلانس بالعراق',
];

const SUGGESTED_QUERIES_EN = [
  'Nano ceramic paint correction',
  'Solar PV inverter sizing & battery bank',
  'Phone board short & VDD power rail',
  'Inverter AC R410A refrigerant charge',
  'IP CCTV PoE camera remote viewing',
  'Skin fade haircut & beard sculpting',
  'Espresso grinder dialing & latte art',
  'Freelance project pricing & contracts',
];

function SearchResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useLocale();
  const isAr = locale === 'ar';

  const { data: cmsData } = useSiteWideCms();
  const searchCms = cmsData?.sections?.search_page;

  const initialQuery = searchParams.get('q') || '';
  const initialSort = (searchParams.get('sort') as SortOption) || 'relevance';

  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortOption>(initialSort);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync URL query & sort parameters when navigating via header search dialog
  useEffect(() => {
    setQuery(initialQuery);
    setSort(initialSort);
  }, [initialQuery, initialSort]);

  // Fetch search results on query, sort, or locale change
  useEffect(() => {
    if (!query.trim()) {
      setData(null);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, sort, locale }),
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(isAr ? 'فشل تحميل نتائج البحث' : 'Failed to load search results');
        return res.json();
      })
      .then((json: SearchResponse) => {
        const safeResults = Array.isArray(json?.results) ? json.results : [];
        setData({
          ...json,
          results: safeResults,
          count: typeof json?.count === 'number' ? json.count : safeResults.length,
          courseCount: typeof json?.courseCount === 'number' ? json.courseCount : 0,
        });
        setIsLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(getUserErrorMessage(err, locale, 'تعذّر تحميل نتائج البحث حالياً. يرجى المحاولة مرة أخرى.', 'Unable to load search results right now. Please try again.', 'load'));
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [query, sort, locale, isAr]);

  const handleSearchSubmit = (newQuery: string) => {
    setQuery(newQuery);
    const params = new URLSearchParams(searchParams.toString());
    params.set('q', newQuery);
    params.set('sort', sort);
    router.replace(`/search?${params.toString()}`);
  };

  const handleSortChange = (newSort: SortOption) => {
    setSort(newSort);
    const params = new URLSearchParams(searchParams.toString());
    if (query) params.set('q', query);
    params.set('sort', newSort);
    router.replace(`/search?${params.toString()}`);
  };

    const heroHeadline =
      (isAr ? searchCms?.hero_headline_ar : searchCms?.hero_headline_en) ||
      (isAr ? 'البحث المهني الذكي' : 'Intelligent Vocational Search');

    const heroSubtitle =
      (isAr ? searchCms?.hero_subtitle_ar : searchCms?.hero_subtitle_en) ||
      (isAr
        ? 'ابحث باللغة الطبيعية عن مهارة، تقنية، أو أداة للوصول مباشرة إلى الدقيقة المحددة في الفيديو.'
        : 'Search in natural language to deep-link directly to precise video timestamps.');

    const placeholderText =
      (isAr ? searchCms?.search_placeholder_ar : searchCms?.search_placeholder_en) ||
      (isAr
        ? 'ابحث مثلاً: علاج خدوش الصبغ، شورت الباور، نظام التصميم في فيجما...'
        : 'Search skills, tools, e.g. nano ceramic, power IC short, figma design...');

    const suggestedQueries =
      ((isAr ? searchCms?.suggested_queries_ar : searchCms?.suggested_queries_en)?.length
        ? (isAr ? searchCms?.suggested_queries_ar : searchCms?.suggested_queries_en)
        : null) || (isAr ? SUGGESTED_QUERIES_AR : SUGGESTED_QUERIES_EN);

    const tipsTitle = isAr ? searchCms?.search_tips_title_ar : searchCms?.search_tips_title_en;
    const tipsItems = isAr ? searchCms?.search_tips_items_ar : searchCms?.search_tips_items_en;

    return (
      <div className="max-w-5xl mx-auto space-y-8 pb-16">
        {/* Top Header & Search Bar */}
        <div className="space-y-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-content-primary">
              {heroHeadline}
            </h1>
            <p className="text-sm text-content-secondary mt-1">
              {heroSubtitle}
            </p>
          </div>

          {/* Search Input Bar */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <SearchInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearchSubmit(query);
                  }
                }}
                placeholder={placeholderText}
                size="lg"
              />
            </div>

            <button
              type="button"
              onClick={() => handleSearchSubmit(query)}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-black transition-all shadow-xs shrink-0 cursor-pointer"
            >
              {locale === 'ar' ? 'بحث' : 'Search'}
            </button>
          </div>

          {/* Suggested Queries Chips */}
          {searchCms?.is_visible !== false && suggestedQueries && suggestedQueries.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-content-muted font-medium">
                {locale === 'ar' ? 'مقترحات شائعة:' : 'Suggestions:'}
              </span>
              {suggestedQueries.map((sq, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSearchSubmit(sq)}
                  className="px-3 py-1 rounded-full bg-surface-secondary hover:bg-surface-elevated text-content-secondary hover:text-content-primary font-medium transition-colors cursor-pointer"
                >
                  {sq}
                </button>
              ))}
            </div>
          )}

          {/* Search Tips if configured */}
          {tipsItems && tipsItems.length > 0 && (
            <div className="p-3.5 rounded-xl bg-surface-secondary/70 text-xs space-y-1">
              {tipsTitle && (
                <span className="font-bold text-content-primary block">
                  {tipsTitle}
                </span>
              )}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-content-secondary">
                {tipsItems.map((tip, idx) => (
                  <span key={idx}>• {tip}</span>
                ))}
              </div>
            </div>
          )}
        </div>

      {/* Results Header: Count & Sort */}
      {data && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2">
            <span className="text-sm font-black text-content-primary">
              {locale === 'ar' ? `النتائج (${data.count})` : `Results (${data.count})`}
            </span>
            <span className="text-xs text-content-muted">
              {locale === 'ar'
                ? `عبر ${data.courseCount} دورات تدريبية`
                : `across ${data.courseCount} courses`}
            </span>
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <SlidersHorizontal className="w-3.5 h-3.5 text-content-muted" />
            <span className="text-xs text-content-secondary font-medium">
              {locale === 'ar' ? 'الترتيب حسب:' : 'Sort by:'}
            </span>
            <select
              value={sort}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="px-3 py-1.5 rounded-lg border border-border-subtle bg-surface text-xs font-bold text-content-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="relevance">{locale === 'ar' ? 'الأكثر صلة' : 'Most Relevant'}</option>
              <option value="newest">{locale === 'ar' ? 'الأحدث' : 'Newest'}</option>
              <option value="duration">{locale === 'ar' ? 'المدة الزمنية' : 'Duration'}</option>
            </select>
          </div>
        </div>
      )}

      {/* State 1: Loading Skeleton */}
      {isLoading && (
        <div className="space-y-4 py-8">
          <div className="flex items-center justify-center gap-2 text-primary font-bold text-sm">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>{locale === 'ar' ? 'جارٍ تحليل واسترجاع اللحظات التدريبية...' : 'Grounding vocational moments...'}</span>
          </div>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-5 rounded-2xl bg-surface border border-border-subtle animate-pulse space-y-3"
            >
              <div className="h-4 bg-surface-secondary rounded w-1/4" />
              <div className="h-5 bg-surface-secondary rounded w-3/4" />
              <div className="h-3 bg-surface-secondary rounded w-1/2" />
            </div>
          ))}
        </div>
      )}

      {/* State 2: Error */}
      {error && (
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-danger mx-auto" />
          <h3 className="text-sm font-bold text-content-primary">{error}</h3>
          <button
            type="button"
            onClick={() => handleSearchSubmit(query)}
            className="text-xs text-primary font-bold hover:underline"
          >
            {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {/* State 3: Empty State */}
      {!isLoading && data && (data.results?.length ?? 0) === 0 && (
        <div className="p-12 text-center rounded-2xl bg-surface border border-border-subtle space-y-4">
          <div className="text-content-muted flex items-center justify-center mx-auto">
            <Search className="w-10 h-10" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-content-primary">
              {(isAr ? searchCms?.empty_title_ar : searchCms?.empty_title_en) ||
                (locale === 'ar' ? 'لم يتم العثور على نتائج مباشرة' : 'No direct matches found')}
            </h3>
            <p className="text-xs text-content-secondary max-w-md mx-auto">
              {(isAr ? searchCms?.empty_desc_ar : searchCms?.empty_desc_en) ||
                (locale === 'ar'
                  ? 'جرّب البحث بكلمات أخرى أو تصفح الدورات المهنية الشاملة المتاحة في الدليل.'
                  : 'Try different keywords or explore our complete vocational courses.')}
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
            >
              {locale === 'ar' ? 'تصفح جميع الدورات' : 'Explore All Courses'}
            </Link>
          </div>
        </div>
      )}

      {/* State 4: Results List */}
      {!isLoading && data && (data.results?.length ?? 0) > 0 && (
        <div className="space-y-4">
          {data.results.map((result, idx) => {
            if (result.kind === 'video') {
              return (
                <Link
                  key={idx}
                  href={result.href}
                  className="p-5 rounded-2xl bg-surface border border-border-subtle hover:border-border hover:bg-surface-secondary/40 transition-all shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5 group cursor-pointer block"
                >
                  <div className="space-y-2.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="video" icon={<Play className="w-3.5 h-3.5 fill-current shrink-0" />}>
                        <span>{locale === 'ar' ? 'فيديو تدريبي' : 'Video Moment'}</span>
                      </Badge>

                      <span className="text-xs font-bold text-primary">
                        {result.courseTitle}
                      </span>

                      <span className="text-xs text-content-muted">•</span>

                      <span className="text-xs text-content-secondary font-semibold">
                        {result.label}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-content-primary group-hover:text-primary transition-colors">
                      {result.lessonTitle}
                    </h3>

                    <p className="text-xs text-content-secondary leading-relaxed max-w-2xl">
                      {result.reason}
                    </p>

                    {/* Timestamp Deep-link Tag */}
                    <div className="inline-flex items-center gap-1.5 text-accent text-xs font-bold">
                      <Clock className="w-3.5 h-3.5 text-accent" />
                      <span>{result.momentLabel}</span>
                    </div>
                  </div>

                  <div className="shrink-0 self-start md:self-center">
                    <span
                      className="px-5 py-2.5 rounded-xl bg-primary group-hover:bg-primary-hover text-white text-xs font-black shadow-xs transition-all flex items-center gap-2 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>{locale === 'ar' ? 'مشاهدة اللحظة' : 'Watch Moment'}</span>
                    </span>
                  </div>
                </Link>
              );
            }

            // Lesson Result Card
            return (
              <Link
                key={idx}
                href={result.href}
                className="p-5 rounded-2xl bg-surface border border-border-subtle hover:border-border hover:bg-surface-secondary/40 transition-all shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5 group cursor-pointer block"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="lesson" icon={<FileText className="w-3.5 h-3.5 shrink-0" />}>
                      <span>{isAr ? 'درس مهني' : 'Vocational Lesson'}</span>
                    </Badge>

                    <span className="text-xs font-bold text-content-primary">
                      {result.courseTitle}
                    </span>

                    <span className="text-xs text-content-muted">•</span>

                    <span className="text-xs text-content-secondary font-semibold">
                      {result.label}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-content-primary group-hover:text-primary transition-colors">
                    {result.lessonTitle}
                  </h3>

                  <p className="text-xs text-content-secondary leading-relaxed max-w-2xl">
                    {result.reason}
                  </p>

                  {/* Key Points snippet */}
                  <div className="flex items-center gap-4 text-xs text-content-secondary flex-wrap">
                    <span className="flex items-center gap-1 text-success font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{result.keyPoints[0] || (isAr ? 'شرح تطبيقي عملي' : 'Hands-on practical guide')}</span>
                    </span>
                    <span className="flex items-center gap-1 text-content-muted">
                      <Clock className="w-3 h-3" />
                      <span>{Math.round(result.durationSeconds / 60)} {isAr ? 'دقيقة' : 'min'}</span>
                    </span>
                  </div>
                </div>

                <div className="shrink-0 self-start md:self-center">
                  <span
                    className="px-5 py-2.5 rounded-xl bg-surface-secondary group-hover:bg-primary text-content-primary group-hover:text-white text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>{locale === 'ar' ? 'فتح الجزء' : 'Open Part'}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 ltr:rotate-0" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[50vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}

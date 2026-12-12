<?php

namespace App\Http\Controllers;

use App\Http\Resources\CourseResource;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class CatalogController extends ApiController
{
    public const CACHE_VERSION_KEY = 'catalog_courses_cache_version';

    /**
     * Closed allowlist of public catalog sort modes.
     *
     * @var array<int, string>
     */
    public const ALLOWED_SORTS = [
        'featured',
        'most_purchased',
        'bestselling',
        'newest',
        'most_tickets',
        'price_asc',
        'price_desc',
    ];

    /**
     * Atomically invalidate all cached catalog course permutations across all drivers.
     */
    public static function flushCatalogCache(?string $slug = null): void
    {
        $currentVersion = (int) Cache::get(self::CACHE_VERSION_KEY, 1);
        $nextVersion = $currentVersion + 1;
        Cache::forever(self::CACHE_VERSION_KEY, $nextVersion);

        Cache::forget("catalog_courses_active_v{$currentVersion}");
        Cache::forget('catalog_courses_index');
        if ($slug !== null && $slug !== '') {
            Cache::forget("catalog_course_v{$currentVersion}_{$slug}");
        }

        $tags = ['courses'];
        if ($slug !== null && $slug !== '') {
            $tags[] = "course-{$slug}";
        }
        \App\Services\LandingCmsService::triggerFrontendRevalidation($tags);
    }

    /**
     * List all active courses with parts count, verified completed purchases count, and pricing.
     *
     * Security & Scalability:
     * - Caches a single base active-courses collection per version (`catalog_courses_active_v{N}`),
     *   preventing unauthenticated `?category=` or `?limit=` query floods from bypassing cache or polluting Redis.
     * - Validates `?sort=` against a closed allowlist (`ALLOWED_SORTS`) with zero raw SQL interpolation.
     */
    public function index(\Illuminate\Http\Request $request): JsonResponse
    {
        $rawSort = strtolower(trim((string) $request->query('sort', 'featured')));
        $sort = in_array($rawSort, self::ALLOWED_SORTS, true) ? $rawSort : 'featured';
        $rawLimit = $request->query('limit');
        $limit = ($rawLimit !== null && $rawLimit !== '')
            ? min(max((int) $rawLimit, 1), 500)
            : null;
        $category = mb_substr(trim((string) $request->query('category', '')), 0, 120);
        $version = (int) Cache::get(self::CACHE_VERSION_KEY, 1);
        $baseCacheKey = "catalog_courses_active_v{$version}";

        $activeCourses = Cache::remember($baseCacheKey, 60, function () {
            return Course::where('is_active', true)
                ->withCount('parts')
                ->withCompletedPurchasesCount()
                ->withMax('parts as part_price_cents', 'part_price_cents')
                ->get();
        });

        $courses = $this->sortCoursesCollection($activeCourses, $sort);

        if ($category !== '' && strtolower($category) !== 'all') {
            $needle = mb_strtolower($category);
            $courses = $courses->filter(function (Course $course) use ($needle) {
                if (mb_strtolower((string) $course->category_en) === $needle || mb_strtolower((string) $course->category_ar) === $needle) {
                    return true;
                }
                foreach ($course->getNormalizedCategories() as $cat) {
                    if (mb_strtolower((string) ($cat['name_en'] ?? '')) === $needle || mb_strtolower((string) ($cat['name_ar'] ?? '')) === $needle) {
                        return true;
                    }
                }
                return false;
            })->values();
        }

        if ($limit !== null) {
            $courses = $courses->take($limit)->values();
        }

        $etag = 'W/"cat-v' . $version . '-' . md5($sort . '|' . $category . '|' . (string) $limit . '|' . $courses->count()) . '"';
        if ($request->headers->get('If-None-Match') === $etag) {
            return response()->json(null, Response::HTTP_NOT_MODIFIED, [
                'Cache-Control' => 'public, max-age=0, must-revalidate',
                'ETag' => $etag,
            ]);
        }

        return $this->successResponse(
            CourseResource::collection($courses),
            Response::HTTP_OK,
            [
                'Cache-Control' => 'public, max-age=0, must-revalidate',
                'ETag' => $etag,
            ]
        );
    }

    /**
     * Deterministically sort active courses according to the validated catalog sort mode.
     *
     * @param  \Illuminate\Support\Collection<int, Course>  $courses
     * @return \Illuminate\Support\Collection<int, Course>
     */
    protected function sortCoursesCollection(\Illuminate\Support\Collection $courses, string $sort): \Illuminate\Support\Collection
    {
        return $courses->sort(function (Course $a, Course $b) use ($sort): int {
            $aPurchases = $a->effectivePurchaseCount();
            $bPurchases = $b->effectivePurchaseCount();
            $aSortOrder = (int) ($a->sort_order ?? 0);
            $bSortOrder = (int) ($b->sort_order ?? 0);
            $aPrice = (int) ($a->bundle_price_cents ?? 0);
            $bPrice = (int) ($b->bundle_price_cents ?? 0);
            $aTickets = (int) ($a->bundle_promotional_tickets ?? 0);
            $bTickets = (int) ($b->bundle_promotional_tickets ?? 0);
            $aCreated = $a->created_at?->getTimestamp() ?? 0;
            $bCreated = $b->created_at?->getTimestamp() ?? 0;

            return match ($sort) {
                'most_purchased', 'bestselling' => ($bPurchases <=> $aPurchases)
                    ?: ($aSortOrder <=> $bSortOrder)
                    ?: strcmp((string) $a->slug, (string) $b->slug),

                'newest' => ($bCreated <=> $aCreated)
                    ?: ($aSortOrder <=> $bSortOrder)
                    ?: strcmp((string) $a->slug, (string) $b->slug),

                'most_tickets' => ($bTickets <=> $aTickets)
                    ?: ($bPurchases <=> $aPurchases)
                    ?: ($aSortOrder <=> $bSortOrder)
                    ?: strcmp((string) $a->slug, (string) $b->slug),

                'price_asc' => ($aPrice <=> $bPrice)
                    ?: ($bTickets <=> $aTickets)
                    ?: ($aSortOrder <=> $bSortOrder)
                    ?: strcmp((string) $a->slug, (string) $b->slug),

                'price_desc' => ($bPrice <=> $aPrice)
                    ?: ($bTickets <=> $aTickets)
                    ?: ($aSortOrder <=> $bSortOrder)
                    ?: strcmp((string) $a->slug, (string) $b->slug),

                default => (($aPrice === 0 ? 0 : 1) <=> ($bPrice === 0 ? 0 : 1))
                    ?: ($aSortOrder <=> $bSortOrder)
                    ?: ($bPurchases <=> $aPurchases)
                    ?: ($aCreated <=> $bCreated)
                    ?: strcmp((string) $a->slug, (string) $b->slug),
            };
        })->values();
    }

    /**
     * Show a single course by slug with all modular parts.
     */
    public function show(\Illuminate\Http\Request $request, string $slug): JsonResponse
    {
        $version = (int) Cache::get(self::CACHE_VERSION_KEY, 1);
        $cacheKey = "catalog_course_v{$version}_{$slug}";

        $course = Cache::remember($cacheKey, 60, function () use ($slug) {
            $found = Course::where('slug', $slug)
                ->where('is_active', true)
                ->withCompletedPurchasesCount()
                ->with(['parts' => function ($query) {
                    $query->where('is_active', true)->orderBy('part_number', 'asc');
                }])
                ->first();

            if ($found) {
                $found->part_price_cents = $found->parts->max('part_price_cents');
            }

            return $found;
        });

        if (!$course) {
            return $this->failResponse(
                'ERR_COURSE_NOT_FOUND',
                "Course with slug '{$slug}' not found",
                [],
                Response::HTTP_NOT_FOUND
            );
        }

        $authUser = $request->user('sanctum') ?? $request->user()
            ?? (($request->bearerToken() || app()->environment('testing')) ? auth('sanctum')->user() : null);
        if ($course->relationLoaded('parts')) {
            $course->parts->each(fn ($part) => $part->setRelation('course', $course));
        }

        // Batch-prefetch this user's active entitlements for the course in 1 query so
        // CoursePartResource never issues an N+1 query per paid part.
        if ($authUser && !$authUser->canExploreAllCourses()) {
            $entitlementPartIds = \App\Models\CourseEntitlement::query()
                ->where('user_id', $authUser->id)
                ->where('course_id', $course->id)
                ->where('status', 'active')
                ->pluck('course_part_id')
                ->all();

            $hasBundleEntitlement = false;
            $ownedPartIdMap = [];
            foreach ($entitlementPartIds as $partId) {
                if ($partId === null) {
                    $hasBundleEntitlement = true;
                } else {
                    $ownedPartIdMap[(string) $partId] = true;
                }
            }

            $course->setAttribute('_prefetched_entitlement_user_id', (string) $authUser->id);
            $course->setAttribute('_prefetched_entitlement_bundle', $hasBundleEntitlement);
            $course->setAttribute('_prefetched_entitlement_part_ids', $ownedPartIdMap);
        }

        // Authenticated requests carry per-user signed media URLs so they must never be cached publicly;
        // public guest requests use max-age=0, must-revalidate so Admin edits surface immediately.
        $cacheControl = $authUser
            ? 'private, no-store, max-age=0'
            : 'public, max-age=0, must-revalidate';

        return $this->successResponse(
            new CourseResource($course),
            Response::HTTP_OK,
            [
                'Cache-Control' => $cacheControl,
                'Vary' => 'Authorization',
            ]
        );
    }
}

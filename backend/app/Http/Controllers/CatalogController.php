<?php

namespace App\Http\Controllers;

use App\Http\Resources\CourseResource;
use App\Models\Course;
use App\Models\CoursePart;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class CatalogController extends ApiController
{
    /**
     * List all active courses with parts count and pricing.
     */
    public function index(\Illuminate\Http\Request $request): JsonResponse
    {
        $sort = $request->query('sort', 'bestselling');
        $rawLimit = $request->query('limit');
        $limit = ($rawLimit !== null && $rawLimit !== '')
            ? min(max((int) $rawLimit, 1), 500)
            : null;
        $limitCacheKey = $limit !== null ? (string) $limit : 'all';
        $category = trim((string) $request->query('category', ''));
        $cacheKey = $category !== ''
            ? "catalog_courses_index_{$sort}_{$limitCacheKey}_" . md5(mb_strtolower($category))
            : "catalog_courses_index_{$sort}_{$limitCacheKey}";

        $courses = Cache::remember($cacheKey, 60, function () use ($sort, $limit, $category) {
            $query = Course::where('is_active', true)
                ->withCount('parts')
                ->orderByRaw('CASE WHEN bundle_price_cents = 0 THEN 0 ELSE 1 END ASC')
                ->orderBy('sort_order', 'asc');

            if ($sort === 'newest') {
                $query->orderBy('created_at', 'desc');
            } else {
                $query->orderBy('sales_base_count', 'desc')->orderBy('created_at', 'asc');
            }

            $allActive = $query->get();

            $partPrices = CoursePart::whereIn('course_id', $allActive->modelKeys())
                ->selectRaw('course_id, MIN(part_price_cents) as min_price')
                ->groupBy('course_id')
                ->pluck('min_price', 'course_id');
            foreach ($allActive as $course) {
                $course->part_price_cents = $partPrices[$course->id] ?? null;
            }

            if ($category !== '' && strtolower($category) !== 'all') {
                $needle = mb_strtolower($category);
                $allActive = $allActive->filter(function (Course $course) use ($needle) {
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

            return $limit !== null ? $allActive->take($limit) : $allActive->values();
        });

        return $this->successResponse(
            CourseResource::collection($courses),
            Response::HTTP_OK,
            ['Cache-Control' => 'public, max-age=60, s-maxage=60, stale-while-revalidate=120']
        );
    }

    /**
     * Show a single course by slug with all modular parts.
     */
    public function show(\Illuminate\Http\Request $request, string $slug): JsonResponse
    {
        $course = Course::where('slug', $slug)
            ->where('is_active', true)
            ->with(['parts' => function ($query) {
                $query->where('is_active', true)->orderBy('part_number', 'asc');
            }])
            ->first();

        if (!$course) {
            return $this->failResponse(
                'ERR_COURSE_NOT_FOUND',
                "Course with slug '{$slug}' not found",
                [],
                Response::HTTP_NOT_FOUND
            );
        }

        $course->part_price_cents = $course->parts->min('part_price_cents');

        $authUser = $request->user('sanctum') ?? auth('sanctum')->user();
        $cacheControl = ($authUser && $authUser->isAdmin())
            ? 'private, no-store, max-age=0'
            : 'public, max-age=60, s-maxage=60, stale-while-revalidate=120';

        return $this->successResponse(
            new CourseResource($course),
            Response::HTTP_OK,
            ['Cache-Control' => $cacheControl]
        );
    }
}

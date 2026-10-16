<?php

namespace App\Http\Controllers;

use App\Http\Resources\CourseResource;
use App\Models\Course;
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
        $limit = min(max((int) $request->query('limit', 20), 1), 50);
        $cacheKey = "catalog_courses_index_{$sort}_{$limit}";

        $courses = Cache::remember($cacheKey, 300, function () use ($sort, $limit) {
            $query = Course::where('is_active', true)
                ->withCount('parts');

            if ($sort === 'newest') {
                $query->orderBy('created_at', 'desc');
            } else {
                $query->orderBy('sales_base_count', 'desc')->orderBy('created_at', 'asc');
            }

            return $query->limit($limit)->get();
        });

        return $this->successResponse(
            CourseResource::collection($courses),
            Response::HTTP_OK,
            ['Cache-Control' => 'public, max-age=60, s-maxage=300, stale-while-revalidate=600']
        );
    }

    /**
     * Show a single course by slug with all modular parts.
     */
    public function show(string $slug): JsonResponse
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

        return $this->successResponse(
            new CourseResource($course),
            Response::HTTP_OK,
            ['Cache-Control' => 'public, max-age=60, s-maxage=300, stale-while-revalidate=600']
        );
    }
}

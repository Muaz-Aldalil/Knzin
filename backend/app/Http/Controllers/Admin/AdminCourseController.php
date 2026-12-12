<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Requests\Admin\AdminFormRequest;
use App\Http\Requests\Admin\ReorderCoursePartsRequest;
use App\Http\Requests\Admin\StoreCoursePartRequest;
use App\Http\Requests\Admin\StoreCourseRequest;
use App\Http\Requests\Admin\UpdateCoursePartRequest;
use App\Http\Requests\Admin\UpdateCourseRequest;
use App\Http\Resources\CoursePartResource;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use App\Models\CoursePart;
use App\Services\Admin\AdminCourseService;
use App\Support\AdminCapabilities;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminCourseController extends ApiController
{
    public function __construct(
        protected AdminCourseService $adminCourseService
    ) {
    }

    /**
     * List all courses with search, filters, and KPI summary.
     */
    public function index(Request $request): JsonResponse
    {
        $includeParts = $request->boolean('include_parts', false);
        $query = Course::withCount('parts')
            ->withCompletedPurchasesCount()
            ->withMax('parts as part_price_cents', 'part_price_cents');

        if ($includeParts) {
            $query->with(['parts' => function ($q) {
                $q->orderBy('part_number', 'asc');
            }]);
        }

        if ($request->filled('search')) {
            $search = trim($request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('title_ar', 'like', "%{$search}%")
                  ->orWhere('title_en', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%")
                  ->orWhere('category_ar', 'like', "%{$search}%")
                  ->orWhere('category_en', 'like', "%{$search}%")
                  ->orWhere('categories', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category') && $request->input('category') !== 'all') {
            $cat = trim((string) $request->input('category'));
            $query->where(function ($q) use ($cat) {
                $q->where('category_en', $cat)
                  ->orWhere('category_ar', $cat)
                  ->orWhere('categories', 'like', '%' . $cat . '%');
            });
        }

        if ($request->has('is_active') && $request->input('is_active') !== '' && $request->input('is_active') !== null) {
            $query->where('is_active', filter_var($request->input('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        $courseStats = Course::query()
            ->selectRaw('COUNT(*) as total_courses, COALESCE(SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END), 0) as active_courses')
            ->first();
        $totalCourses = (int) ($courseStats->total_courses ?? 0);
        $activeCourses = (int) ($courseStats->active_courses ?? 0);
        $totalParts = CoursePart::count();

        $perPage = max(1, min(100, (int) $request->input('per_page', 20)));
        $paginated = $query
            ->orderByRaw('CASE WHEN bundle_price_cents = 0 THEN 0 ELSE 1 END ASC')
            ->orderBy('sort_order', 'asc')
            ->orderBy('sales_base_count', 'desc')
            ->orderBy('created_at', 'asc')
            ->paginate($perPage);

        foreach ($paginated->items() as $item) {
            if ($item->relationLoaded('parts')) {
                $item->parts->each(fn ($p) => $p->setRelation('course', $item));
            }
        }

        return $this->successResponse([
            'items' => CourseResource::collection($paginated->items()),
            'pagination' => [
                'current_page' => $paginated->currentPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
                'last_page' => $paginated->lastPage(),
            ],
            'kpis' => [
                'total_courses' => $totalCourses,
                'active_courses' => $activeCourses,
                'total_parts' => $totalParts,
            ],
        ]);
    }

    /**
     * List all course category filter tabs with linked course IDs and counts.
     */
    public function filters(): JsonResponse
    {
        return $this->successResponse([
            'filters' => $this->adminCourseService->listCategoryFilters(),
        ]);
    }

    /**
     * Create or update a category filter tab and optionally bulk-link/unlink courses.
     */
    public function upsertFilter(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name_ar' => ['nullable', 'string', 'max:120'],
            'name_en' => ['nullable', 'string', 'max:120'],
            'old_name_ar' => ['nullable', 'string', 'max:120'],
            'old_name_en' => ['nullable', 'string', 'max:120'],
            'course_ids' => ['nullable', 'array'],
            'course_ids.*' => ['string'],
        ]);

        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $filters = $this->adminCourseService->upsertCategoryFilter(
            data: $validated,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse([
            'filters' => $filters,
        ]);
    }

    /**
     * Delete a category filter tab and automatically unlink it from all courses.
     */
    public function destroyFilter(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name_ar' => ['nullable', 'string', 'max:120'],
            'name_en' => ['nullable', 'string', 'max:120'],
            'key' => ['nullable', 'string', 'max:120'],
        ]);

        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $filters = $this->adminCourseService->deleteCategoryFilter(
            data: $validated,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse([
            'filters' => $filters,
        ]);
    }

    /**
     * Create a new course.
     */
    public function store(StoreCourseRequest $request): JsonResponse
    {
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $course = $this->adminCourseService->createCourse(
            data: $request->validated(),
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(
            new CourseResource($course->loadCompletedPurchasesCount()->load('parts')),
            201
        );
    }

    /**
     * Show a specific course with its ordered parts.
     */
    public function show(string $id): JsonResponse
    {
        $course = Course::withCount('parts')
            ->withCompletedPurchasesCount()
            ->with(['parts' => function ($q) {
                $q->orderBy('part_number', 'asc');
            }])
            ->findOrFail($id);

        $course->parts->each(fn ($p) => $p->setRelation('course', $course));

        return $this->successResponse(new CourseResource($course));
    }

    /**
     * Update an existing course.
     */
    public function update(UpdateCourseRequest $request, string $id): JsonResponse
    {
        $course = Course::findOrFail($id);
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $updated = $this->adminCourseService->updateCourse(
            course: $course,
            data: $request->validated(),
            actor: $request->user(),
            auditContext: $auditContext
        );

        $updated->loadCompletedPurchasesCount()
            ->load(['parts' => function ($q) {
                $q->orderBy('part_number', 'asc');
            }]);
        $updated->parts->each(fn ($p) => $p->setRelation('course', $updated));

        return $this->successResponse(new CourseResource($updated));
    }

    /**
     * Delete or safely archive a course.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $course = Course::findOrFail($id);
        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $result = $this->adminCourseService->deleteCourse(
            course: $course,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse($result);
    }

    /**
     * Toggle course active/paused status.
     */
    public function toggleStatus(Request $request, string $id): JsonResponse
    {
        $course = Course::findOrFail($id);
        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $updated = $this->adminCourseService->toggleStatus(
            course: $course,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new CourseResource($updated->loadCompletedPurchasesCount()));
    }

    /**
     * Add a part to a course.
     */
    public function storePart(StoreCoursePartRequest $request, string $id): JsonResponse
    {
        $course = Course::findOrFail($id);
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $part = $this->adminCourseService->addPart(
            course: $course,
            data: $request->validated(),
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new CoursePartResource($part), 201);
    }

    /**
     * Update an existing course part.
     */
    public function updatePart(UpdateCoursePartRequest $request, string $id, string $partId): JsonResponse
    {
        $part = CoursePart::where('course_id', $id)->where('id', $partId)->firstOrFail();
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $updated = $this->adminCourseService->updatePart(
            part: $part,
            data: $request->validated(),
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new CoursePartResource($updated));
    }

    /**
     * Remove or safely deactivate a course part.
     */
    public function destroyPart(Request $request, string $id, string $partId): JsonResponse
    {
        $part = CoursePart::where('course_id', $id)->where('id', $partId)->firstOrFail();
        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);
        $force = filter_var($request->input('force', false), FILTER_VALIDATE_BOOLEAN);

        $result = $this->adminCourseService->deletePart(
            part: $part,
            actor: $request->user(),
            auditContext: $auditContext,
            force: $force
        );

        return $this->successResponse($result);
    }

    /**
     * Restore an archived course part back to active.
     */
    public function restorePart(Request $request, string $id, string $partId): JsonResponse
    {
        $part = CoursePart::where('course_id', $id)->where('id', $partId)->firstOrFail();
        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $restored = $this->adminCourseService->restorePart(
            part: $part,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new CoursePartResource($restored));
    }

    /**
     * Atomically reorder parts for a course.
     */
    public function reorderParts(ReorderCoursePartsRequest $request, string $id): JsonResponse
    {
        $course = Course::findOrFail($id);
        $auditContext = $request->auditContext(AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $parts = $this->adminCourseService->reorderParts(
            course: $course,
            orderedPartIds: $request->getOrderedPartIds(),
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse($parts);
    }

    /**
     * Reorder a course in the catalog (top, bottom, up, down, or explicit sort_order).
     */
    public function reorder(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'direction' => ['nullable', 'string', 'in:up,down,top,bottom'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $course = Course::findOrFail($id);
        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);

        $updated = $this->adminCourseService->reorderCourse(
            course: $course,
            direction: $validated['direction'] ?? null,
            explicitSortOrder: isset($validated['sort_order']) ? (int) $validated['sort_order'] : null,
            actor: $request->user(),
            auditContext: $auditContext
        );

        return $this->successResponse(new CourseResource($updated->loadCompletedPurchasesCount()));
    }
}

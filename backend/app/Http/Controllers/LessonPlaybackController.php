<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\CoursePart;
use App\Services\MediaProtectionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LessonPlaybackController extends ApiController
{
    public function __construct(protected MediaProtectionService $mediaProtectionService)
    {
    }

    /**
     * Authorize lesson playback for course part.
     * Part 1 is free public preview; Part 2+ requires authentication and entitlement.
     * Adheres to contracts/playback-auth.contract.md.
     */
    public function playbackAuth(Request $request, string $courseSlug, int $partNumber): JsonResponse
    {
        $isAr = \App\Http\Middleware\SetApiLocale::isArabic($request);

        $course = Course::where('slug', $courseSlug)->where('is_active', true)->first();
        if (!$course) {
            return $this->failResponse(
                'ERR_COURSE_NOT_FOUND',
                $isAr ? 'المساق التدريبي المطلوب غير متاح حالياً.' : 'The requested course is not available.',
                [],
                404
            );
        }

        $part = CoursePart::where('course_id', $course->id)
            ->where('part_number', $partNumber)
            ->where('is_active', true)
            ->first();

        if (!$part) {
            return $this->failResponse(
                'ERR_PART_NOT_FOUND',
                $isAr ? 'الجزء التدريبي المطلوب غير متاح حالياً.' : 'The requested lesson part is not available.',
                [],
                404
            );
        }

        $user = $request->user() ?: auth('sanctum')->user();

        $result = $this->mediaProtectionService->generatePlaybackToken($user, $course, $part);

        if (isset($result['error'])) {
            $code = $result['error'];
            $message = $result['message'];
            $statusCode = $result['status_code'] ?? 403;
            $data = [
                'code' => $code,
                'message' => $message,
            ];

            if (isset($result['pricing'])) {
                $data['pricing'] = $result['pricing'];
            }

            return response()->json([
                'status' => 'fail',
                'code' => $code,
                'message' => $message,
                'data' => $data,
            ], $statusCode);
        }

        return $this->successResponse($result);
    }

    /**
     * Generate signed temporary download URL for lesson trade attachment.
     * Adheres to contracts/downloads.contract.md.
     */
    public function downloadResource(Request $request, string $courseSlug, int $partNumber, string $resourceId): JsonResponse
    {
        $isAr = \App\Http\Middleware\SetApiLocale::isArabic($request);
        $user = $request->user();
        if (!$user) {
            $unauthMsg = $isAr ? 'يرجى تسجيل الدخول لتحميل الملف المرفق.' : 'Please sign in to download this lesson resource.';

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_UNAUTHORIZED',
                'message' => $unauthMsg,
                'data' => [
                    'code' => 'ERR_UNAUTHORIZED',
                    'message' => $unauthMsg,
                ],
            ], 401);
        }

        $notFoundMsg = $isAr ? 'الملف المطلوب غير موجود.' : 'The requested file could not be found.';

        $course = Course::where('slug', $courseSlug)->where('is_active', true)->first();
        if (!$course) {
            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_RESOURCE_NOT_FOUND',
                'message' => $notFoundMsg,
                'data' => [
                    'code' => 'ERR_RESOURCE_NOT_FOUND',
                    'message' => $notFoundMsg,
                ],
            ], 404);
        }

        $part = CoursePart::where('course_id', $course->id)
            ->where('part_number', $partNumber)
            ->where('is_active', true)
            ->first();

        if (!$part) {
            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_RESOURCE_NOT_FOUND',
                'message' => $notFoundMsg,
                'data' => [
                    'code' => 'ERR_RESOURCE_NOT_FOUND',
                    'message' => $notFoundMsg,
                ],
            ], 404);
        }

        $result = $this->mediaProtectionService->generateDownloadToken($user, $course, $part, $resourceId);

        if (isset($result['error'])) {
            $code = $result['error'];
            $message = $result['message'];
            $statusCode = $result['status_code'] ?? 403;

            return response()->json([
                'status' => 'fail',
                'code' => $code,
                'message' => $message,
                'data' => [
                    'code' => $code,
                    'message' => $message,
                ],
            ], $statusCode);
        }

        return $this->successResponse($result);
    }
}

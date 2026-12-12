<?php

namespace App\Http\Controllers;

use App\Services\LandingCmsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicLandingCmsController extends ApiController
{
    public function __construct(
        protected LandingCmsService $landingCmsService
    ) {
    }

    /**
     * Get published CMS content for public visitor pages.
     * Default returns legacy landing sections (count 11).
     * With ?scope=all, returns all 21 site-wide application sections.
     */
    public function index(Request $request): JsonResponse
    {
        $sections = $request->query('scope') === 'all'
            ? $this->landingCmsService->getAllCmsSections()
            : $this->landingCmsService->getAllSections();

        // Shape as key-value map for fast lookup on frontend: { [section]: content }
        $contentMap = [];
        foreach ($sections as $sectionKey => $data) {
            $contentMap[$sectionKey] = $data['content'];
        }

        return $this->successResponse(
            ['sections' => $contentMap],
            \Symfony\Component\HttpFoundation\Response::HTTP_OK,
            ['Cache-Control' => 'public, max-age=60, s-maxage=300, stale-while-revalidate=600']
        );
    }

    /**
     * Dedicated site-wide public endpoint returning all application sections.
     */
    public function siteWide(Request $request): JsonResponse
    {
        $sections = $this->landingCmsService->getAllCmsSections();

        $contentMap = [];
        foreach ($sections as $sectionKey => $data) {
            $contentMap[$sectionKey] = $data['content'];
        }

        $etag = 'W/"sw-' . md5((string) json_encode($contentMap, JSON_UNESCAPED_UNICODE)) . '"';
        if ($request->headers->get('If-None-Match') === $etag) {
            return response()->json(null, \Symfony\Component\HttpFoundation\Response::HTTP_NOT_MODIFIED, [
                'Cache-Control' => 'no-cache, max-age=0, must-revalidate',
                'ETag' => $etag,
            ]);
        }

        return $this->successResponse(
            ['sections' => $contentMap],
            \Symfony\Component\HttpFoundation\Response::HTTP_OK,
            [
                'Cache-Control' => 'no-cache, max-age=0, must-revalidate',
                'ETag' => $etag,
            ]
        );
    }
}

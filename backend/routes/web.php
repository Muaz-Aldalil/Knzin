<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', function (Request $request) {
    $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/');
    $queryString = $request->getQueryString();
    return redirect($frontendUrl . ($queryString ? '?' . $queryString : ''));
});

Route::get('/storage/{path}', function (Request $request, string $path) {
    $cleanPath = ltrim(str_replace('\\', '/', $path), '/');
    if (str_contains($cleanPath, '..')) {
        abort(403, 'Forbidden storage path.');
    }

    // Paid lesson PDFs and audio must only be accessed through signed /api/v1/media/* endpoints (or by an authenticated admin)
    if (str_starts_with($cleanPath, 'course-materials/') || str_starts_with($cleanPath, 'course-audio/')) {
        $authUser = $request->user('sanctum') ?? auth('sanctum')->user();
        if (!$authUser || !$authUser->isAdmin()) {
            abort(403, 'Protected course media requires signed playback or download authorization.');
        }
    }

    $disk = \Illuminate\Support\Facades\Storage::disk('public');
    if (!$disk->exists($cleanPath)) {
        abort(404, 'File not found');
    }
    $headers = [
        'X-Content-Type-Options' => 'nosniff',
    ];
    if (str_ends_with(strtolower($cleanPath), '.svg')) {
        $headers['Content-Security-Policy'] = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox";
    }
    return $disk->response($cleanPath, null, $headers);
})->where('path', '.*')->name('storage.fallback');


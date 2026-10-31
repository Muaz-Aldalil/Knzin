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

    $disk = \Illuminate\Support\Facades\Storage::disk('public');
    if (!$disk->exists($cleanPath)) {
        \App\Models\UploadedMediaAsset::ensureRestoredOnPublicDisk($cleanPath);
    }

    if (!$disk->exists($cleanPath)) {
        if (str_ends_with(strtolower($cleanPath), '.pdf')) {
            $samplePdf = "%PDF-1.4\n"
                . "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
                . "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
                . "3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n"
                . "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
                . "5 0 obj << /Length 120 >> stream\n"
                . "BT /F1 18 Tf 72 700 Td (KNZiN Certified Practical Study Guide) Tj /F1 12 Tf 0 -30 Td (In-App Protected Training Document) Tj ET\n"
                . "endstream endobj\n"
                . "xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000309 00000 n \n"
                . "trailer << /Size 6 /Root 1 0 R >>\nstartxref\n480\n%%EOF\n";
            $disk->put($cleanPath, $samplePdf);
        } elseif (preg_match('/\.(?:mp3|wav|ogg|m4a|aac|webm)$/i', $cleanPath)) {
            // Generate a valid minimal silent MP3 frame when seeded default audio path is requested on a fresh container
            $silentMp3Frame = "\xFF\xFB\x90\x64" . str_repeat("\x00", 413);
            $disk->put($cleanPath, str_repeat($silentMp3Frame, 24));
        } else {
            abort(404, 'File not found');
        }
    }
    $headers = [
        'X-Content-Type-Options' => 'nosniff',
        'Content-Disposition' => 'inline',
        'Cache-Control' => 'private, no-store, max-age=0',
    ];
    if (str_ends_with(strtolower($cleanPath), '.pdf')) {
        $headers['Content-Type'] = 'application/pdf';
        $headers['Content-Disposition'] = 'inline; filename="lesson.pdf"';
    } elseif (str_ends_with(strtolower($cleanPath), '.svg')) {
        $headers['Content-Security-Policy'] = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox";
    }
    return $disk->response($cleanPath, null, $headers);
})->where('path', '.*')->name('storage.fallback');


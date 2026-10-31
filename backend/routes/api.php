<?php

declare(strict_types=1);

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\AffiliateDashboardController;
use App\Http\Controllers\AffiliatePayoutController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DrawController;
use App\Http\Controllers\Admin\AdminBroadcastController;
use App\Http\Controllers\LessonPlaybackController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\NotificationPreferenceController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PaymentSimulatorController;
use App\Http\Controllers\PaymentWebhookController;
use App\Http\Controllers\ProgressController;
use App\Http\Controllers\ReferralController;
use App\Http\Controllers\TicketController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

Route::get('/health', function () {
    $dbAlive = false;
    try {
        DB::select('SELECT 1');
        $dbAlive = true;
    } catch (\Throwable) {
        $dbAlive = false;
    }

    return response()->json([
        'status' => 'healthy',
        'db' => $dbAlive ? 'connected' : 'unreachable',
        'timestamp' => now()->toIso8601String(),
    ], 200, [
        'Cache-Control' => 'no-cache, no-store, must-revalidate',
    ]);
});

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('v1')->group(function () {
    // Health / Keep-Alive Endpoint for Render Container & External Managed MySQL (Zero Cold Starts)
    Route::get('/health', function () {
        $dbAlive = false;
        try {
            DB::select('SELECT 1');
            $dbAlive = true;
        } catch (\Throwable) {
            $dbAlive = false;
        }

        return response()->json([
            'status' => 'healthy',
            'db' => $dbAlive ? 'connected' : 'unreachable',
            'timestamp' => now()->toIso8601String(),
        ], 200, [
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
        ]);
    });

    // Auth Endpoints (US3) - Throttled 60 req/min (DEF-02G)
    Route::post('/auth/guest', [AuthController::class, 'guest'])->middleware('throttle:60,1');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:15,1');
    Route::post('/auth/login/remembered', [AuthController::class, 'loginRemembered'])->middleware('throttle:15,1');
    Route::post('/auth/remembered/revoke', [AuthController::class, 'revokeRemembered'])->middleware('throttle:30,1');
    Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/auth/password/forgot', [AuthController::class, 'forgotPassword'])->middleware('throttle:10,1');
    Route::post('/auth/password/reset', [AuthController::class, 'resetPassword'])->middleware('throttle:15,1');
    Route::post('/auth/otp/send', [AuthController::class, 'sendOtp'])->middleware('throttle:10,1');
    Route::post('/auth/otp/verify', [AuthController::class, 'verifyOtp'])->middleware('throttle:15,1');
    Route::get('/auth/google/redirect', [AuthController::class, 'googleRedirect'])->middleware('throttle:30,1');
    Route::get('/auth/google/callback', [AuthController::class, 'googleCallback'])->middleware('throttle:30,1');
    Route::post('/auth/google/verify', [AuthController::class, 'googleVerifyToken'])->middleware('throttle:30,1');
    Route::post('/auth/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::get('/auth/me', [AuthController::class, 'me'])->middleware('auth:sanctum');

    // Dedicated Isolated Admin Portal Authentication Endpoints
    Route::prefix('admin/auth')->group(function () {
        Route::post('/login', [\App\Http\Controllers\Admin\AdminAuthController::class, 'login'])->middleware('throttle:15,1');
        Route::post('/verify-questions', [\App\Http\Controllers\Admin\AdminAuthController::class, 'verifyQuestions'])->middleware('throttle:15,1');
        Route::post('/questions/send-reset-otp', [\App\Http\Controllers\Admin\AdminAuthController::class, 'sendQuestionsResetOtp'])->middleware('throttle:10,1');
        Route::post('/password/forgot', [\App\Http\Controllers\Admin\AdminAuthController::class, 'forgotPassword'])->middleware('throttle:10,1');
        Route::post('/password/reset', [\App\Http\Controllers\Admin\AdminAuthController::class, 'resetPassword'])->middleware('throttle:15,1');
    });

    // Catalog Endpoints (US2) - Throttled 120 req/min (PROD-029)
    Route::get('/catalog/courses', [CatalogController::class, 'index'])->middleware('throttle:120,1');
    Route::get('/catalog/courses/{slug}', [CatalogController::class, 'show'])->middleware('throttle:120,1');

    // Promotional Draws Endpoints (US1 & US3) - Throttled 120 req/min (PROD-029)
    Route::get('/draws/active', [DrawController::class, 'active'])->middleware('throttle:120,1');
    Route::get('/draws/concluded', [DrawController::class, 'concluded'])->middleware('throttle:120,1');
    Route::get('/draws/live-belt', [DrawController::class, 'liveBeltState'])->middleware('throttle:120,1');
    Route::post('/draws/sync-lifecycle', [DrawController::class, 'syncLifecycle'])->middleware('throttle:60,1');

    // Public Activity Feed Endpoints (US3 - Feature 004) - Throttled 120 req/min (PROD-029)
    Route::get('/activity/recent', [ActivityController::class, 'recent'])->middleware('throttle:120,1');

    // Public Landing & Site-Wide CMS Content - Throttled 120 req/min (PROD-029)
    Route::get('/content/landing', [\App\Http\Controllers\PublicLandingCmsController::class, 'index'])->middleware('throttle:120,1');
    Route::get('/content/site-wide', [\App\Http\Controllers\PublicLandingCmsController::class, 'siteWide'])->middleware('throttle:120,1');

    // First-Party Privacy-Safe Analytics Telemetry Ingestion (Feature 030)
    Route::post('/analytics/event', [\App\Http\Controllers\AnalyticsEventController::class, 'store'])->middleware('throttle:120,1');

    // Referral Resolution Endpoints (Feature 006 - US1)
    Route::get('/referrals/resolve/{codeOrSlug}', [ReferralController::class, 'resolve'])->middleware('throttle:60,1');

    // Checkout Endpoints (US1) - Throttled 60 req/min (DEF-02G, PROD-029)
    Route::post('/checkout/orders', [CheckoutController::class, 'store'])->middleware('throttle:60,1');
    Route::get('/checkout/orders/{orderNumber}', [CheckoutController::class, 'show'])->middleware('throttle:60,1');
    Route::post('/checkout/orders/{orderNumber}/pay', [PaymentController::class, 'pay'])->middleware('throttle:60,1');
    Route::get('/checkout/orders/{orderNumber}/payment-status', [PaymentController::class, 'paymentStatus'])->middleware('throttle:60,1');

    // Payment Webhook Ingestion Endpoints (Feature 007)
    Route::post('/payments/webhooks/stripe', [PaymentWebhookController::class, 'stripe']);

    // Payment Sandbox Simulator & Financial Testing Tools (Feature 007 / 010)
    if (!app()->isProduction() || config('payments.simulator_enabled', false)) {
        Route::post('/checkout/orders/{orderNumber}/simulate-success', [CheckoutController::class, 'simulateSuccess'])->middleware('throttle:60,1');
        Route::post('/payments/webhooks/simulator', [PaymentWebhookController::class, 'simulator']);

        Route::prefix('payments/simulator')->middleware('throttle:60,1')->group(function () {
            Route::get('/transactions', [PaymentSimulatorController::class, 'listTransactions']);
            Route::post('/seed-scenario', [PaymentSimulatorController::class, 'seedScenario']);
            Route::post('/fast-forward-maturation', [PaymentSimulatorController::class, 'fastForwardMaturation']);
            Route::post('/simulate-co-prize', [PaymentSimulatorController::class, 'simulateCoPrize']);
            Route::get('/{transactionRef}', [PaymentSimulatorController::class, 'show']);
            Route::post('/{transactionRef}/reconcile', [PaymentSimulatorController::class, 'reconcile']);
            Route::post('/{transactionRef}/refund', [PaymentSimulatorController::class, 'refund']);
        });
    }

    // Learner Hub, Profile Management & Ticket Ledger (Feature 005 & Feature 017)
    Route::get('/user/dashboard', [DashboardController::class, 'index'])->middleware(['auth:sanctum', 'throttle:60,1']);
    Route::get('/user/kyc-claims', [\App\Http\Controllers\WinnerClaimController::class, 'index'])->middleware(['auth:sanctum', 'throttle:60,1']);
    Route::post('/user/kyc-claims', [\App\Http\Controllers\WinnerClaimController::class, 'store'])->middleware(['auth:sanctum', 'throttle:30,1']);
    Route::patch('/user/profile', [\App\Http\Controllers\ProfileController::class, 'update'])->middleware(['auth:sanctum', 'throttle:30,1']);
    Route::patch('/user/settings', [\App\Http\Controllers\ProfileController::class, 'updateSettings'])->middleware(['auth:sanctum', 'throttle:30,1']);
    Route::post('/user/profile/avatar', [\App\Http\Controllers\ProfileController::class, 'uploadAvatar'])->middleware(['auth:sanctum', 'throttle:30,1']);
    Route::get('/user/security-questions', [\App\Http\Controllers\Admin\AdminSecurityQuestionController::class, 'show'])->middleware(['auth:sanctum', 'throttle:60,1']);
    Route::post('/user/security-questions/send-otp', [\App\Http\Controllers\Admin\AdminSecurityQuestionController::class, 'sendOtp'])->middleware(['auth:sanctum', 'throttle:10,1']);
    Route::put('/user/security-questions', [\App\Http\Controllers\Admin\AdminSecurityQuestionController::class, 'update'])->middleware(['auth:sanctum', 'throttle:15,1']);
    Route::post('/user/interest-quiz', [DashboardController::class, 'submitInterestQuiz'])->middleware(['auth:sanctum', 'throttle:30,1']);
    Route::post('/learner/interest-quiz', [DashboardController::class, 'submitInterestQuiz'])->middleware(['auth:sanctum', 'throttle:30,1']);
    Route::post('/dashboard/interest-quiz', [DashboardController::class, 'submitInterestQuiz'])->middleware(['auth:sanctum', 'throttle:30,1']);
    Route::get('/user/tickets', [TicketController::class, 'index'])->middleware(['auth:sanctum', 'throttle:60,1']);
    Route::get('/tickets', [TicketController::class, 'index'])->middleware(['auth:sanctum', 'throttle:60,1']);

    // Affiliate Portal Endpoints (Feature 006 - US4)
    Route::get('/affiliate/dashboard', [AffiliateDashboardController::class, 'dashboard'])->middleware(['auth:sanctum', 'throttle:60,1']);
    Route::get('/affiliate/ledger', [AffiliateDashboardController::class, 'ledger'])->middleware(['auth:sanctum', 'throttle:60,1']);

    // Affiliate Payout Endpoints (Feature 006 - US5)
    Route::post('/affiliate/payouts/request', [AffiliatePayoutController::class, 'requestPayout'])->middleware(['auth:sanctum', 'throttle:30,1']);
    Route::get('/affiliate/payouts', [AffiliatePayoutController::class, 'history'])->middleware(['auth:sanctum', 'throttle:60,1']);

    // Lesson Playback & Protected Resources (Feature 005)
    Route::post('/lessons/{courseSlug}/parts/{partNumber}/playback-auth', [LessonPlaybackController::class, 'playbackAuth'])->middleware('throttle:60,1');
    Route::post('/lessons/{courseSlug}/parts/{partNumber}/downloads/{resourceId}', [LessonPlaybackController::class, 'downloadResource'])->middleware(['auth:sanctum', 'throttle:30,1']);

    // Progress & Continuation Endpoints (Scrimba & Vertex Alignment)
    Route::post('/progress', [ProgressController::class, 'recordProgress'])->middleware(['auth:sanctum', 'throttle:60,1']);
    Route::get('/user/active-learning', [ProgressController::class, 'getActiveLearning'])->middleware(['auth:sanctum', 'throttle:60,1']);
    Route::get('/courses/{slug}/progress', [ProgressController::class, 'getCourseProgress'])->middleware(['auth:sanctum', 'throttle:60,1']);

    // Feature 009: In-App Notification Center & Marketing Preferences (US2 & US6)
    Route::middleware(['auth:sanctum', 'throttle:60,1'])->group(function () {
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::patch('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
        Route::post('/notifications/mark-all-read', [NotificationController::class, 'markAllAsRead']);
        Route::get('/notifications/preferences', [NotificationPreferenceController::class, 'show']);
        Route::put('/notifications/preferences', [NotificationPreferenceController::class, 'update']);
    });

    // Feature 009: Cryptographically signed one-click marketing email unsubscribe (US6)
    Route::get('/notifications/unsubscribe', [NotificationPreferenceController::class, 'unsubscribe'])
        ->middleware('throttle:30,1')
        ->name('api.v1.notifications.unsubscribe');

    // Media Protection Streaming & Downloads (US2 - Feature 005)
    $authorizeProtectedMedia = function ($courseSlug, $partNumber, string $modality, Request $request) {
        $course = \App\Models\Course::where('slug', $courseSlug)->first();
        $part = $course
            ? \App\Models\CoursePart::where('course_id', $course->id)->where('part_number', (int) $partNumber)->first()
            : null;

        if ($part) {
            $types = is_array($part->resource_types) ? $part->resource_types : ['video', 'pdf'];
            if (!in_array($modality, $types, true)) {
                abort(403, 'Requested media modality is disabled for this lesson part.');
            }
        }

        $isFree = $part ? (bool) ($part->is_free ?? ((int) $partNumber === 1)) : ((int) $partNumber === 1);

        if (!$isFree) {
            if (!$request->hasValidSignature() && !$request->hasValidSignature(false)) {
                abort(403, 'Invalid or expired media signature.');
            }

            // Block direct address-bar / Incognito tab navigation
            $fetchMode = strtolower((string) $request->header('Sec-Fetch-Mode', ''));
            $fetchDest = strtolower((string) $request->header('Sec-Fetch-Dest', ''));
            if ($fetchMode === 'navigate' || $fetchDest === 'document') {
                abort(403, 'Direct browser navigation to protected media is forbidden.');
            }

            $authUser = $request->user('sanctum') ?? auth('sanctum')->user();
            $signedUid = $request->query('uid');

            if ($authUser && $signedUid && (string) $authUser->id !== (string) $signedUid) {
                abort(403, 'Cross-account media token replay is forbidden.');
            }

            // Require either an authenticated Sanctum session or an embedded in-page media/PDF container with a signed uid
            $allowedMediaDests = $modality === 'pdf'
                ? ['video', 'audio', 'iframe', 'embed', 'object', 'empty']
                : ['video', 'audio'];
            if (!$authUser && !in_array($fetchDest, $allowedMediaDests, true)) {
                abort(403, 'Unauthenticated or private-tab media access is forbidden.');
            }

            $targetUser = $authUser ?: ($signedUid ? \App\Models\User::find($signedUid) : null);
            if (!$targetUser || ($course && $part && !app(\App\Services\EntitlementService::class)->hasAccess($targetUser, $course, $part))) {
                abort(403, 'Active course entitlement is required to stream this resource.');
            }
        }

        return [$course, $part, $isFree];
    };

    $extractStorageRelPath = function (?string $url): ?string {
        if (!$url) {
            return null;
        }
        $path = str_starts_with($url, 'http://') || str_starts_with($url, 'https://')
            ? (string) parse_url($url, PHP_URL_PATH)
            : $url;
        if (str_starts_with($path, '/storage/')) {
            $rel = ltrim(substr($path, strlen('/storage/')), '/');
            \App\Models\UploadedMediaAsset::ensureRestoredOnPublicDisk($rel);
            return $rel;
        }
        return null;
    };

    Route::get('/media/stream/{courseSlug}/{partNumber}', function ($courseSlug, $partNumber, Request $request) use ($authorizeProtectedMedia, $extractStorageRelPath) {
        [$course, $part] = $authorizeProtectedMedia($courseSlug, $partNumber, 'video', $request);

        $headers = [
            'Content-Type' => 'video/mp4',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => 'inline',
        ];

        $relPath = $extractStorageRelPath($part?->video_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            $ext = strtolower(pathinfo($relPath, PATHINFO_EXTENSION));
            $videoMimes = [
                'mp4' => 'video/mp4',
                'm4v' => 'video/mp4',
                'webm' => 'video/webm',
                'mov' => 'video/quicktime',
                'mkv' => 'video/x-matroska',
                'avi' => 'video/x-msvideo',
                'wmv' => 'video/x-ms-wmv',
                'flv' => 'video/x-flv',
                'ogv' => 'video/ogg',
                'ogg' => 'video/ogg',
                '3gp' => 'video/3gpp',
                '3g2' => 'video/3gpp2',
                'mpeg' => 'video/mpeg',
                'mpg' => 'video/mpeg',
                'ts' => 'video/mp2t',
            ];
            $headers['Content-Type'] = $videoMimes[$ext] ?? 'video/mp4';
            return Storage::disk('public')->response($relPath, null, $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "videos/{$courseSlug}/part_{$partNumber}.mp4";

        if ($disk->exists($filePath)) {
            return $disk->response($filePath, null, $headers);
        }

        if ($part && !empty($part->video_url) && !$relPath && (str_starts_with($part->video_url, 'http://') || str_starts_with($part->video_url, 'https://'))) {
            return redirect()->away($part->video_url);
        }

        if (!app()->environment('local', 'testing')) {
            abort(404, 'Protected video stream not found.');
        }

        return response('SIMULATED_STREAM_CHUNKS_FOR_' . strtoupper($courseSlug) . '_PART_' . $partNumber, 200, $headers);
    })->name('api.media.stream');

    Route::get('/media/audio/{courseSlug}/{partNumber}', function ($courseSlug, $partNumber, Request $request) use ($authorizeProtectedMedia, $extractStorageRelPath) {
        [$course, $part] = $authorizeProtectedMedia($courseSlug, $partNumber, 'audio', $request);

        $headers = [
            'Content-Type' => 'audio/mpeg',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => 'inline',
        ];

        $relPath = $extractStorageRelPath($part?->audio_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            return Storage::disk('public')->response($relPath, null, $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "audio/{$courseSlug}/part_{$partNumber}.mp3";
        if ($disk->exists($filePath)) {
            return $disk->response($filePath, null, $headers);
        }

        if ($part && !empty($part->audio_url) && !$relPath && (str_starts_with($part->audio_url, 'http://') || str_starts_with($part->audio_url, 'https://'))) {
            return redirect()->away($part->audio_url);
        }

        if (!app()->environment('local', 'testing')) {
            abort(404, 'Protected audio stream not found.');
        }

        return response('SIMULATED_AUDIO_STREAM_FOR_' . strtoupper($courseSlug) . '_PART_' . $partNumber, 200, $headers);
    })->name('api.media.audio');

    Route::get('/media/pdf/{courseSlug}/{partNumber}', function ($courseSlug, $partNumber, Request $request) use ($authorizeProtectedMedia, $extractStorageRelPath) {
        [$course, $part] = $authorizeProtectedMedia($courseSlug, $partNumber, 'pdf', $request);

        $headers = [
            'Content-Type' => 'application/pdf',
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => 'inline; filename="lesson.pdf"',
        ];

        $relPath = $extractStorageRelPath($part?->pdf_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            return Storage::disk('public')->response($relPath, 'lesson.pdf', $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "pdfs/{$courseSlug}/part_{$partNumber}.pdf";
        if ($disk->exists($filePath)) {
            return $disk->response($filePath, 'lesson.pdf', $headers);
        }

        if ($part && !empty($part->pdf_url) && !$relPath && (str_starts_with($part->pdf_url, 'http://') || str_starts_with($part->pdf_url, 'https://'))) {
            return redirect()->away($part->pdf_url);
        }

        if (!app()->environment('local', 'testing')) {
            abort(404, 'Protected PDF document not found.');
        }

        $samplePdf = "%PDF-1.4\n"
            . "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
            . "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
            . "3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n"
            . "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
            . "5 0 obj << /Length 120 >> stream\n"
            . "BT /F1 18 Tf 72 700 Td (KNZiN Certified Practical Study Guide) Tj /F1 12 Tf 0 -30 Td (Part {$partNumber} In-App Protected Document) Tj ET\n"
            . "endstream endobj\n"
            . "xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000309 00000 n \n"
            . "trailer << /Size 6 /Root 1 0 R >>\nstartxref\n480\n%%EOF\n";

        return response($samplePdf, 200, $headers);
    })->name('api.media.pdf');

    Route::get('/media/download/{courseSlug}/{partNumber}/{resourceId}', function ($courseSlug, $partNumber, $resourceId, Request $request) use ($authorizeProtectedMedia, $extractStorageRelPath) {
        if (!$request->hasValidSignature() && !$request->hasValidSignature(false)) {
            abort(403, 'Invalid or expired download signature.');
        }

        [$course, $part] = $authorizeProtectedMedia($courseSlug, $partNumber, 'pdf', $request);

        // Downloading PDFs as attachments is prohibited; always serve inline inside the app
        $disposition = 'inline; filename="lesson.pdf"';

        $headers = [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => $disposition,
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ];

        $relPath = $extractStorageRelPath($part?->pdf_url);
        if ($relPath && Storage::disk('public')->exists($relPath)) {
            return Storage::disk('public')->response($relPath, "{$resourceId}.pdf", $headers);
        }

        $disk = Storage::disk('protected-media');
        $filePath = "downloads/{$courseSlug}/part_{$partNumber}/{$resourceId}.pdf";

        if ($disk->exists($filePath)) {
            return $disk->response($filePath, "{$resourceId}.pdf", $headers);
        }

        if ($part && !empty($part->pdf_url) && !$relPath && (str_starts_with($part->pdf_url, 'http://') || str_starts_with($part->pdf_url, 'https://'))) {
            return redirect()->away($part->pdf_url);
        }

        if (!app()->environment('local', 'testing')) {
            abort(404, 'Protected resource file not found.');
        }

        $samplePdf = "%PDF-1.4\n"
            . "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
            . "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
            . "3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n"
            . "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
            . "5 0 obj << /Length 120 >> stream\n"
            . "BT /F1 18 Tf 72 700 Td (KNZiN Resource Attachment) Tj /F1 12 Tf 0 -30 Td (Resource: {$resourceId}) Tj ET\n"
            . "endstream endobj\n"
            . "xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000309 00000 n \n"
            . "trailer << /Size 6 /Root 1 0 R >>\nstartxref\n480\n%%EOF\n";

        return response($samplePdf, 200, $headers);
    })->name('api.media.download');

    // Administrative Operations (Feature 008 — 30 Admin Routes)
    Route::prefix('admin')->middleware([
        'admin.request_id',
        'admin.audit_failures',
        'auth:sanctum',
        'admin.principal',
        'throttle:admin',
    ])->group(function () {
        // Session profile & capabilities (UI hint only)
        Route::get('/me', [\App\Http\Controllers\Admin\AdminSessionController::class, 'me']);
        Route::post('/session/extend', [\App\Http\Controllers\Admin\AdminSessionController::class, 'extend']);
        Route::get('/security-questions', [\App\Http\Controllers\Admin\AdminSecurityQuestionController::class, 'show']);
        Route::post('/security-questions/send-otp', [\App\Http\Controllers\Admin\AdminSecurityQuestionController::class, 'sendOtp']);
        Route::put('/security-questions', [\App\Http\Controllers\Admin\AdminSecurityQuestionController::class, 'update']);

        // Platform settings & Financial/Platform Analytics (manage_platform_settings)
        Route::middleware('admin.capability:manage_platform_settings')->group(function () {
            Route::get('/settings', [\App\Http\Controllers\Admin\AdminSettingsController::class, 'show']);
            Route::patch('/settings', [\App\Http\Controllers\Admin\AdminSettingsController::class, 'update']);

            // Dedicated Financial, Course, Ticket, Draw & Traffic Analytics (Feature 030)
            Route::get('/analytics', [\App\Http\Controllers\Admin\AdminAnalyticsController::class, 'index']);
            Route::get('/analytics/export', [\App\Http\Controllers\Admin\AdminAnalyticsController::class, 'exportCsv']);

            // Landing Page CMS Management
            Route::get('/cms/landing', [\App\Http\Controllers\Admin\AdminLandingCmsController::class, 'index']);
            Route::get('/cms/landing/{section}', [\App\Http\Controllers\Admin\AdminLandingCmsController::class, 'show']);
            Route::put('/cms/landing/{section}', [\App\Http\Controllers\Admin\AdminLandingCmsController::class, 'update']);

            // Administrative Broadcast Dispatch, History & Subscriber Directory (US6 / 019)
            Route::get('/notifications/broadcasts', [AdminBroadcastController::class, 'index']);
            Route::post('/notifications/broadcast', [AdminBroadcastController::class, 'store']);
            Route::get('/notifications/subscribers', [AdminBroadcastController::class, 'subscribers']);
            Route::get('/notifications/subscribers/export', [AdminBroadcastController::class, 'exportSubscribersCsv']);
        });

        // Affiliate oversight (manage_platform_settings OR settle_affiliate_payout)
        Route::middleware('admin.capability:manage_platform_settings,settle_affiliate_payout')->group(function () {
            Route::get('/affiliates', [\App\Http\Controllers\Admin\AdminAffiliateController::class, 'index']);
            Route::get('/affiliates/{userId}/ledger', [\App\Http\Controllers\Admin\AdminAffiliateController::class, 'ledger']);
            Route::get('/payouts', [\App\Http\Controllers\Admin\AdminPayoutController::class, 'index']);
        });

        // Affiliate payout settlement & 1-click balance zeroing (settle_affiliate_payout)
        Route::middleware('admin.capability:settle_affiliate_payout')->group(function () {
            Route::post('/affiliates/{userId}/zero-balance', [\App\Http\Controllers\Admin\AdminAffiliateController::class, 'zeroBalance']);
            Route::post('/payouts/{payoutNumber}/settle', [\App\Http\Controllers\Admin\AdminPayoutController::class, 'settle']);
            Route::post('/payouts/{payoutNumber}/reject', [\App\Http\Controllers\Admin\AdminPayoutController::class, 'reject']);
        });

        // Co-prize adjudication (adjudicate_affiliate_coprize)
        Route::middleware('admin.capability:adjudicate_affiliate_coprize')->group(function () {
            Route::get('/coprizes', [\App\Http\Controllers\Admin\AdminCoPrizeController::class, 'index']);
            Route::post('/coprizes/{serial}/release', [\App\Http\Controllers\Admin\AdminCoPrizeController::class, 'release']);
            Route::post('/coprizes/{serial}/revoke', [\App\Http\Controllers\Admin\AdminCoPrizeController::class, 'revoke']);
        });

        // Approvals (issue_kyc_approval, issue_draw_audit_approval)
        Route::get('/approvals', [\App\Http\Controllers\Admin\AdminApprovalController::class, 'index'])
            ->middleware('admin.capability:issue_kyc_approval,issue_draw_audit_approval');
        Route::post('/approvals/kyc', [\App\Http\Controllers\Admin\AdminApprovalController::class, 'issueKyc'])
            ->middleware('admin.capability:issue_kyc_approval');
        Route::post('/approvals/draw-integrity', [\App\Http\Controllers\Admin\AdminApprovalController::class, 'issueDrawIntegrity'])
            ->middleware('admin.capability:issue_draw_audit_approval');
        Route::post('/approvals/{approvalId}/revoke', [\App\Http\Controllers\Admin\AdminApprovalController::class, 'revoke'])
            ->middleware('admin.capability:issue_kyc_approval,issue_draw_audit_approval');

        // Winner Prize Claims & Responses (manage_platform_settings OR issue_kyc_approval)
        Route::middleware('admin.capability:manage_platform_settings,issue_kyc_approval')->group(function () {
            Route::get('/winner-claims', [\App\Http\Controllers\Admin\AdminWinnerClaimController::class, 'index']);
            Route::post('/winner-claims/{id}/respond', [\App\Http\Controllers\Admin\AdminWinnerClaimController::class, 'respond']);
            Route::post('/winner-claims/resend-kyc/{winnerId}', [\App\Http\Controllers\Admin\AdminWinnerClaimController::class, 'resendKycNotification']);
        });

        // Draws, prizes, winner metadata, and promotional awards (manage_platform_settings)
        Route::middleware('admin.capability:manage_platform_settings')->group(function () {
            Route::post('/winner-claims/automated-draws/execute', [\App\Http\Controllers\Admin\AdminWinnerClaimController::class, 'executeAutomatedDraw']);

            Route::get('/draws/winners', [\App\Http\Controllers\Admin\AdminDrawWinnerController::class, 'index']);
            Route::post('/draws/winners', [\App\Http\Controllers\Admin\AdminDrawWinnerController::class, 'storeDirect']);
            Route::patch('/draws/winners/{id}', [\App\Http\Controllers\Admin\AdminDrawWinnerController::class, 'updateDirect']);
            Route::delete('/draws/winners/{id}', [\App\Http\Controllers\Admin\AdminDrawWinnerController::class, 'destroyDirect']);

            Route::get('/draws', [\App\Http\Controllers\Admin\AdminDrawController::class, 'index']);
            Route::post('/draws', [\App\Http\Controllers\Admin\AdminDrawController::class, 'store']);
            Route::get('/draws/{id}', [\App\Http\Controllers\Admin\AdminDrawController::class, 'show']);
            Route::patch('/draws/{id}', [\App\Http\Controllers\Admin\AdminDrawController::class, 'update']);
            Route::delete('/draws/{id}', [\App\Http\Controllers\Admin\AdminDrawController::class, 'destroy']);
            Route::post('/draws/{id}/publish', [\App\Http\Controllers\Admin\AdminDrawController::class, 'publish']);
            Route::post('/draws/{id}/complete', [\App\Http\Controllers\Admin\AdminDrawController::class, 'complete']);
            Route::post('/draws/{id}/toggle-active', [\App\Http\Controllers\Admin\AdminDrawController::class, 'toggleActive']);
            Route::post('/draws/{id}/alternate', [\App\Http\Controllers\Admin\AdminDrawController::class, 'alternate']);

            Route::post('/draws/{drawId}/prizes', [\App\Http\Controllers\Admin\AdminPrizeController::class, 'store']);
            Route::patch('/prizes/{id}', [\App\Http\Controllers\Admin\AdminPrizeController::class, 'update']);
            Route::delete('/prizes/{id}', [\App\Http\Controllers\Admin\AdminPrizeController::class, 'destroy']);

            Route::patch('/draws/{drawId}/winner', [\App\Http\Controllers\Admin\AdminDrawWinnerController::class, 'update']);
            Route::get('/draws/{drawId}/belt-pool', [\App\Http\Controllers\Admin\AdminDrawWinnerController::class, 'beltPool']);
            Route::post('/draws/{drawId}/execute-live', [\App\Http\Controllers\Admin\AdminDrawWinnerController::class, 'executeLive']);
            Route::post('/draws/live-belt/broadcast', [\App\Http\Controllers\Admin\AdminDrawWinnerController::class, 'broadcastLiveBelt']);

            Route::post('/awards', [\App\Http\Controllers\Admin\AdminPromotionalAwardController::class, 'store']);

            // Courses & Curriculum management
            Route::get('/courses/filters', [\App\Http\Controllers\Admin\AdminCourseController::class, 'filters']);
            Route::post('/courses/filters', [\App\Http\Controllers\Admin\AdminCourseController::class, 'upsertFilter']);
            Route::delete('/courses/filters', [\App\Http\Controllers\Admin\AdminCourseController::class, 'destroyFilter']);
            Route::get('/courses', [\App\Http\Controllers\Admin\AdminCourseController::class, 'index']);
            Route::post('/courses', [\App\Http\Controllers\Admin\AdminCourseController::class, 'store']);
            Route::get('/courses/{id}', [\App\Http\Controllers\Admin\AdminCourseController::class, 'show']);
            Route::patch('/courses/{id}', [\App\Http\Controllers\Admin\AdminCourseController::class, 'update']);
            Route::patch('/courses/{id}/reorder', [\App\Http\Controllers\Admin\AdminCourseController::class, 'reorder']);
            Route::delete('/courses/{id}', [\App\Http\Controllers\Admin\AdminCourseController::class, 'destroy']);
            Route::post('/courses/{id}/toggle-status', [\App\Http\Controllers\Admin\AdminCourseController::class, 'toggleStatus']);

            Route::post('/courses/{id}/parts', [\App\Http\Controllers\Admin\AdminCourseController::class, 'storePart']);
            Route::patch('/courses/{id}/parts/{partId}', [\App\Http\Controllers\Admin\AdminCourseController::class, 'updatePart']);
            Route::delete('/courses/{id}/parts/{partId}', [\App\Http\Controllers\Admin\AdminCourseController::class, 'destroyPart']);
            Route::post('/courses/{id}/parts/{partId}/restore', [\App\Http\Controllers\Admin\AdminCourseController::class, 'restorePart']);
            Route::post('/courses/{id}/parts/reorder', [\App\Http\Controllers\Admin\AdminCourseController::class, 'reorderParts']);

            // Media & Asset Uploads
            Route::post('/media/upload-image', [\App\Http\Controllers\Admin\AdminMediaController::class, 'uploadImage']);
            Route::post('/media/upload-pdf', [\App\Http\Controllers\Admin\AdminMediaController::class, 'uploadPdf']);
            Route::post('/media/upload-audio', [\App\Http\Controllers\Admin\AdminMediaController::class, 'uploadAudio']);
            Route::post('/media/upload-video', [\App\Http\Controllers\Admin\AdminMediaController::class, 'uploadVideo']);
        });

        // Users & Capabilities, and Centralized Audit Logs (manage_admin_capabilities)
        Route::middleware('admin.capability:manage_admin_capabilities,manage_platform_settings')->group(function () {
            Route::get('/users', [\App\Http\Controllers\Admin\AdminUserController::class, 'index']);
            Route::patch('/users/{id}/influencer', [\App\Http\Controllers\Admin\AdminUserController::class, 'toggleInfluencer']);
        });

        Route::middleware('admin.capability:manage_admin_capabilities')->group(function () {
            Route::post('/users/{id}/capabilities', [\App\Http\Controllers\Admin\AdminCapabilityController::class, 'store']);
            Route::delete('/users/{id}/capabilities/{capability}', [\App\Http\Controllers\Admin\AdminCapabilityController::class, 'destroy']);

            Route::get('/audit-logs', [\App\Http\Controllers\Admin\AdminAuditLogController::class, 'index']);
        });
    });
});

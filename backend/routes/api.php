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
use App\Http\Controllers\HealthController;
use App\Http\Controllers\LessonPlaybackController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\NotificationPreferenceController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PaymentSimulatorController;
use App\Http\Controllers\PaymentWebhookController;
use App\Http\Controllers\ProgressController;
use App\Http\Controllers\ProtectedMediaStreamController;
use App\Http\Controllers\ReferralController;
use App\Http\Controllers\TicketController;
use Illuminate\Support\Facades\Route;

Route::get('/health', [HealthController::class, 'status']);

Route::get('/user', [HealthController::class, 'currentUser'])->middleware('auth:sanctum');

Route::prefix('v1')->group(function () {
    // Health / Keep-Alive Endpoint for Render Container & External Managed MySQL (Zero Cold Starts)
    Route::get('/health', [HealthController::class, 'status']);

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
    Route::get('/auth/google/config', [AuthController::class, 'googleConfig'])->middleware('throttle:120,1');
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
    Route::get('/payments/availability', [PaymentController::class, 'availability'])->middleware('throttle:120,1');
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

    // Media Protection Streaming & Downloads (US2 - Feature 005 — Law 6 Inline Only)
    Route::get('/media/stream/{courseSlug}/{partNumber}', [ProtectedMediaStreamController::class, 'streamVideo'])
        ->name('api.media.stream');
    Route::get('/media/audio/{courseSlug}/{partNumber}', [ProtectedMediaStreamController::class, 'streamAudio'])
        ->name('api.media.audio');
    Route::get('/media/pdf/{courseSlug}/{partNumber}', [ProtectedMediaStreamController::class, 'streamPdf'])
        ->name('api.media.pdf');
    Route::get('/media/download/{courseSlug}/{partNumber}/{resourceId}', [ProtectedMediaStreamController::class, 'streamResource'])
        ->name('api.media.download');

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

        // Encrypted Stripe API Key Vault (Protected Owner, Permanent Admins, or Owner-delegated manage_payment_gateway)
        Route::middleware('admin.capability:manage_payment_gateway')->group(function () {
            Route::get('/settings/payment-gateway', [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'show']);
            Route::put('/settings/payment-gateway', [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'update'])
                ->middleware('throttle:stripe-vault-mutation');
            Route::patch('/settings/payment-gateway/pause', [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'togglePause'])
                ->middleware('throttle:stripe-vault-mutation');
        });

        // Users & Capabilities, and Centralized Audit Logs (manage_admin_capabilities)
        Route::middleware('admin.capability:manage_admin_capabilities,manage_platform_settings')->group(function () {
            Route::get('/users', [\App\Http\Controllers\Admin\AdminUserController::class, 'index']);
            Route::patch('/users/{id}/influencer', [\App\Http\Controllers\Admin\AdminUserController::class, 'toggleInfluencer']);
        });

        Route::middleware('admin.capability:manage_admin_capabilities')->group(function () {
            Route::post('/users/{id}/capabilities', [\App\Http\Controllers\Admin\AdminCapabilityController::class, 'store']);
            Route::delete('/users/{id}/capabilities/{capability}', [\App\Http\Controllers\Admin\AdminCapabilityController::class, 'destroy']);
            Route::patch('/users/{id}/permanent-admin', [\App\Http\Controllers\Admin\AdminUserController::class, 'updatePermanentAdmin']);

            Route::get('/audit-logs', [\App\Http\Controllers\Admin\AdminAuditLogController::class, 'index']);
        });
    });
});

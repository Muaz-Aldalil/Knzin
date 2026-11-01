<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\User;
use App\Support\AdminCapabilities;
use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminPrincipal
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $isAr = SetApiLocale::isArabic($request);
        /** @var User|null $user */
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_UNAUTHORIZED',
                'message' => $isAr
                    ? 'يلزم تسجيل الدخول للوصول إلى لوحة الإدارة.'
                    : 'Authentication required.',
            ], Response::HTTP_UNAUTHORIZED);
        }

        // Safety guard: unsafe mock configuration outside local or testing
        $isMock = (bool) config('services.google.mock', false);
        $allowDemoAdmin = !app()->isProduction() && (bool) config('knzin.auth.allow_demo_admin', false);
        if ($isMock && !$allowDemoAdmin && !app()->environment(['local', 'testing'])) {
            return response()->json([
                'status' => 'error',
                'code' => 'ERR_ADMIN_AUTH_UNSAFE_CONFIG',
                'message' => $isAr
                    ? 'الدخول الإداري غير متاح حالياً في هذا الوضع. يرجى مراجعة إعدادات البيئة.'
                    : 'Admin access is disabled with mock authentication outside development/testing environments.',
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        // Production guard: immediately purge and block any demonstration administrator accounts or capabilities
        if (app()->isProduction()) {
            app(\App\Services\Admin\AdminAuthService::class)->purgeDemoPrivilegesInProduction();
            $normalizedEmail = strtolower(trim((string) $user->email));
            if (in_array($normalizedEmail, \App\Services\Admin\AdminAuthService::DEMO_EMAILS, true)) {
                return response()->json([
                    'status' => 'fail',
                    'code' => 'ERR_FORBIDDEN',
                    'message' => $isAr
                        ? 'الحسابات التجريبية غير مصرح لها بالدخول في بيئة الإنتاج.'
                        : 'Demonstration accounts are permanently disabled in production.',
                ], Response::HTTP_FORBIDDEN);
            }
        }

        // Validate Sanctum token type and session age
        $token = $user->currentAccessToken();
        if ($token instanceof PersonalAccessToken) {
            if (in_array($token->name, ['guest_session_token', 'learner_session_token', 'learner_remember_token', 'google_auth_token', 'admin_challenge_token'], true)) {
                return response()->json([
                    'status' => 'fail',
                    'code' => 'ERR_FORBIDDEN',
                    'message' => $isAr
                        ? 'هذا الحساب مسجل كمتعلم وليس كجلسة إدارية. يرجى تسجيل الدخول عبر بوابة الإدارة.'
                        : 'Guest or learner tokens are not authorized for administrative access. Please sign in via the Admin Portal.',
                ], Response::HTTP_FORBIDDEN);
            }

            $maxAgeMinutes = (int) config('knzin.admin.session_max_age_minutes', 480);
            if ($token->created_at && $token->created_at->addMinutes($maxAgeMinutes)->isPast()) {
                return response()->json([
                    'status' => 'fail',
                    'code' => 'ERR_ADMIN_SESSION_EXPIRED',
                    'message' => $isAr
                        ? 'انتهت صلاحية الجلسة الإدارية. يرجى إعادة تسجيل الدخول.'
                        : 'Admin session has expired. Please sign in again.',
                ], Response::HTTP_UNAUTHORIZED);
            }
        }

        // User account integrity checks
        if ($user->status !== 'active') {
            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_FORBIDDEN',
                'message' => $isAr
                    ? 'هذا الحساب غير نشط حالياً.'
                    : 'User account is not active.',
            ], Response::HTTP_FORBIDDEN);
        }

        if ($user->merged_into_user_id !== null) {
            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_FORBIDDEN',
                'message' => $isAr
                    ? 'لا يمكن تنفيذ إجراءات إدارية باستخدام حساب مدمج.'
                    : 'Merged user accounts cannot perform administrative actions.',
            ], Response::HTTP_FORBIDDEN);
        }

        if (method_exists($user, 'isVerified') && !$user->isVerified()) {
            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_FORBIDDEN',
                'message' => $isAr
                    ? 'يرجى تأكيد بريدك الإلكتروني أولاً قبل تنفيذ الإجراءات الإدارية.'
                    : 'Unverified accounts cannot perform administrative actions.',
            ], Response::HTTP_FORBIDDEN);
        }

        // Must hold at least one active approved capability
        $hasAnyCapability = false;
        foreach (AdminCapabilities::ALL as $capability) {
            if ($user->hasCapability($capability)) {
                $hasAnyCapability = true;
                break;
            }
        }

        if (!$hasAnyCapability) {
            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_FORBIDDEN',
                'message' => $isAr
                    ? 'لا يمتلك حسابك صلاحيات إدارية مفعّلة حالياً.'
                    : 'User holds no active administrative capabilities.',
            ], Response::HTTP_FORBIDDEN);
        }

        return $next($request);
    }
}

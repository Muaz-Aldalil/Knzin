<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Services\Admin\AdminAuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAuthController extends ApiController
{
    public function __construct(
        protected AdminAuthService $adminAuthService
    ) {}

    /**
     * Step 1: Verify Admin email & password, check lockout, and return the 3 Security Questions challenge.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:6', 'max:128'],
            'device_fingerprint' => ['nullable', 'string', 'max:128'],
        ]);

        $deviceFp = $validated['device_fingerprint'] ?? $request->header('X-Device-Fingerprint');

        $result = $this->adminAuthService->initiateLogin(
            $validated['email'],
            $validated['password'],
            is_string($deviceFp) ? $deviceFp : null,
            $request->ip()
        );

        return $this->successResponse($result);
    }

    /**
     * Step 2: Verify the 3 Security Question answers (or first-time setup with Email OTP)
     * and issue the 8-hour `admin_session_token`.
     */
    public function verifyQuestions(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'challenge_token' => ['required', 'string', 'min:16', 'max:255'],
            'answers' => ['required', 'array', 'min:3'],
            'questions' => ['nullable', 'array'],
            'otp_code' => ['nullable', 'string', 'min:6', 'max:6'],
            'device_fingerprint' => ['nullable', 'string', 'max:128'],
        ]);

        $deviceFp = $validated['device_fingerprint'] ?? $request->header('X-Device-Fingerprint');

        $result = $this->adminAuthService->verifyQuestionsAndIssueSession(
            $validated['challenge_token'],
            $validated['answers'],
            $validated['questions'] ?? null,
            $validated['otp_code'] ?? null,
            is_string($deviceFp) ? $deviceFp : null,
            $request->ip(),
            $request->userAgent()
        );

        return $this->successResponse($result);
    }

    /**
     * Request a 6-digit confirmation email to remake/reset Security Questions during an active login challenge.
     */
    public function sendQuestionsResetOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'challenge_token' => ['required', 'string', 'min:16', 'max:255'],
        ]);

        $result = $this->adminAuthService->initiateChallengeResetOtp(
            $validated['challenge_token'],
            $request->ip()
        );

        return $this->successResponse($result);
    }

    /**
     * Initiate Admin Password Restore: sends a 6-digit Email OTP and returns the 3 Security Questions.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
        ]);

        $result = $this->adminAuthService->initiatePasswordReset(
            $validated['email'],
            $request->ip()
        );

        return $this->successResponse($result);
    }

    /**
     * Complete Admin Password Restore: requires BOTH the 6-digit Email OTP AND all 3 Security Questions.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'code' => ['required', 'string', 'min:6', 'max:6'],
            'answers' => ['required', 'array', 'min:3'],
            'questions' => ['nullable', 'array'],
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
            'device_fingerprint' => ['nullable', 'string', 'max:128'],
        ]);

        $deviceFp = $validated['device_fingerprint'] ?? $request->header('X-Device-Fingerprint');

        $result = $this->adminAuthService->completePasswordReset(
            $validated['email'],
            $validated['code'],
            $validated['answers'],
            $validated['password'],
            is_string($deviceFp) ? $deviceFp : null,
            $request->ip(),
            $request->userAgent(),
            $validated['questions'] ?? null
        );

        return $this->successResponse($result);
    }
}

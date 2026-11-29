<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Controllers\AuthController;
use App\Models\AdminSecurityQuestion;
use App\Services\Admin\AdminAuthService;
use App\Services\OtpAuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class AdminSecurityQuestionController extends ApiController
{
    public function __construct(
        protected AdminAuthService $adminAuthService,
        protected OtpAuthService $otpAuthService
    ) {}

    /**
     * Retrieve the authenticated Admin's current Security Questions status, Google Auth status,
     * and pre-filled editable question prompts.
     */
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user || !$user->isAdmin()) {
            return $this->failResponse(
                'ERR_FORBIDDEN',
                'هذه الصلاحية مخصصة للمشرفين فقط.',
                [],
                Response::HTTP_FORBIDDEN
            );
        }

        $questions = $user->adminSecurityQuestions()->orderBy('question_index')->get();
        $defaultQuestions = $this->adminAuthService->formatDefaultQuestions($user);

        return $this->successResponse([
            'is_admin' => true,
            'email' => $user->email,
            'auth_provider' => $user->auth_provider,
            'google_auth_enabled' => $user->auth_provider === 'google',
            'has_password' => $user->hasPassword(),
            'is_protected_owner' => $user->isProtectedOwner(),
            'is_permanent_admin' => $user->isPermanentAdmin(),
            'can_manage_payment_gateway' => $user->canManagePaymentGateway(),
            'can_remake_questions' => true,
            'configured_count' => $questions->count(),
            'is_configured' => $questions->count() >= 3,
            'questions' => $questions->map(fn (AdminSecurityQuestion $q) => [
                'index' => $q->question_index,
                'question_order' => $q->question_index,
                'question_text' => $q->question_text,
                'updated_at' => $q->updated_at?->toIso8601String(),
            ])->values()->all(),
            'default_questions' => $defaultQuestions,
        ]);
    }

    /**
     * Send a 6-digit confirmation email (OTP) to the authenticated Admin's email address
     * only after validating that all 3 Security Questions, secret answers, and optional password are complete.
     */
    public function sendOtp(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user || !$user->isAdmin()) {
            return $this->failResponse(
                'ERR_FORBIDDEN',
                'هذه الصلاحية مخصصة للمشرفين فقط.',
                [],
                Response::HTTP_FORBIDDEN
            );
        }

        $validated = $request->validate([
            'questions' => ['required', 'array', 'size:3'],
            'questions.*.index' => ['nullable', 'integer', 'min:1', 'max:3'],
            'questions.*.question_order' => ['nullable', 'integer', 'min:1', 'max:3'],
            'questions.*.question_text' => ['required', 'string', 'min:3', 'max:255'],
            'questions.*.answer' => ['nullable', 'string', 'min:2', 'max:255'],
            'answers' => ['nullable', 'array', 'size:3'],
            'answers.*.index' => ['nullable', 'integer', 'min:1', 'max:3'],
            'answers.*.question_order' => ['nullable', 'integer', 'min:1', 'max:3'],
            'answers.*.answer' => ['required_with:answers', 'string', 'min:2', 'max:255'],
            'password' => ['nullable', 'string', 'min:8', 'max:128', 'confirmed'],
        ]);

        $answerByIndex = [];
        if (!empty($validated['answers']) && is_array($validated['answers'])) {
            foreach (array_values($validated['answers']) as $aIdx => $aItem) {
                $order = (int) ($aItem['index'] ?? $aItem['question_order'] ?? ($aIdx + 1));
                $answerByIndex[$order] = trim((string) ($aItem['answer'] ?? ''));
            }
        }

        $questionsInput = array_values($validated['questions']);
        for ($i = 0; $i < 3; $i++) {
            $item = $questionsInput[$i];
            $idx = (int) ($item['index'] ?? $item['question_order'] ?? ($i + 1));
            if ($idx < 1 || $idx > 3) {
                $idx = $i + 1;
            }
            $ansText = trim((string) ($item['answer'] ?? $answerByIndex[$idx] ?? ''));
            if ($ansText === '' || mb_strlen($ansText) < 2) {
                throw ValidationException::withMessages([
                    'answers' => ["يرجى إدخال الإجابة السرية للسؤال رقم {$idx} قبل إرسال رمز التأكيد للبريد."],
                ]);
            }
        }

        $otpResult = $this->otpAuthService->sendOtp(
            $user->email,
            $request->ip(),
            null,
            null,
            true
        );

        $responsePayload = [
            'message' => 'تم إرسال رمز التأكيد المكون من 6 أرقام إلى بريدك الإلكتروني لإعداد أو تحديث الأسئلة الأمنية.',
            'email' => $otpResult['email'],
            'expires_in_seconds' => $otpResult['expires_in_seconds'],
        ];

        if (app()->environment('testing')) {
            $responsePayload['dev_code'] = $otpResult['dev_code'];
        }

        return $this->successResponse($responsePayload);
    }

    /**
     * Verify the 6-digit email confirmation code and persist the Admin's 3 Security Questions
     * (custom or default question texts + secret hashed answers) and optional Admin password.
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user || !$user->isAdmin()) {
            return $this->failResponse(
                'ERR_FORBIDDEN',
                'هذه الصلاحية مخصصة للمشرفين فقط.',
                [],
                Response::HTTP_FORBIDDEN
            );
        }

        $validated = $request->validate([
            'otp_code' => ['nullable', 'string', 'min:6', 'max:6'],
            'code' => ['nullable', 'string', 'min:6', 'max:6'],
            'questions' => ['required', 'array', 'size:3'],
            'questions.*.index' => ['nullable', 'integer', 'min:1', 'max:3'],
            'questions.*.question_order' => ['nullable', 'integer', 'min:1', 'max:3'],
            'questions.*.question_text' => ['required', 'string', 'min:3', 'max:255'],
            'questions.*.answer' => ['nullable', 'string', 'min:2', 'max:255'],
            'answers' => ['nullable', 'array', 'size:3'],
            'answers.*.index' => ['nullable', 'integer', 'min:1', 'max:3'],
            'answers.*.question_order' => ['nullable', 'integer', 'min:1', 'max:3'],
            'answers.*.answer' => ['required_with:answers', 'string', 'min:2', 'max:255'],
            'password' => ['nullable', 'string', 'min:8', 'max:128', 'confirmed'],
        ]);

        $otpCode = trim((string) ($validated['otp_code'] ?? $validated['code'] ?? ''));
        if (strlen($otpCode) !== 6) {
            throw ValidationException::withMessages([
                'otp_code' => ['رمز التأكيد المرسل إلى البريد الإلكتروني (6 أرقام) مطلوب لحفظ الأسئلة الأمنية.'],
            ]);
        }

        $this->otpAuthService->consumeAndValidateOtpCode($user->email, $otpCode);

        DB::transaction(function () use ($user, $validated) {
            $userUpdates = [];
            if ($user->auth_provider !== 'google') {
                $userUpdates['auth_provider'] = 'google';
            }
            if (!empty($validated['password'])) {
                $userUpdates['password'] = Hash::make($validated['password']);
                $userUpdates['password_set_at'] = now();
            }
            if (!empty($userUpdates)) {
                $user->update($userUpdates);
            }

            $answerByIndex = [];
            if (!empty($validated['answers']) && is_array($validated['answers'])) {
                foreach (array_values($validated['answers']) as $aIdx => $aItem) {
                    $order = (int) ($aItem['index'] ?? $aItem['question_order'] ?? ($aIdx + 1));
                    $answerByIndex[$order] = trim((string) ($aItem['answer'] ?? ''));
                }
            }

            $questionsInput = array_values($validated['questions']);
            for ($i = 0; $i < 3; $i++) {
                $item = $questionsInput[$i];
                $idx = (int) ($item['index'] ?? $item['question_order'] ?? ($i + 1));
                if ($idx < 1 || $idx > 3) {
                    $idx = $i + 1;
                }

                $qText = trim((string) $item['question_text']);
                $ansText = trim((string) ($item['answer'] ?? $answerByIndex[$idx] ?? ''));

                if ($ansText === '' || mb_strlen($ansText) < 2) {
                    throw ValidationException::withMessages([
                        'answers' => ["يرجى إدخال الإجابة السرية للسؤال رقم {$idx}."],
                    ]);
                }

                AdminSecurityQuestion::updateOrCreate(
                    [
                        'user_id' => $user->id,
                        'question_index' => $idx,
                    ],
                    [
                        'question_text' => $qText,
                        'answer_hash' => AdminSecurityQuestion::hashAnswer($ansText),
                    ]
                );
            }
        });

        $freshUser = $user->fresh();
        $questions = $freshUser->adminSecurityQuestions()->orderBy('question_index')->get();

        return $this->successResponse([
            'message' => 'تم تحديث الأسئلة الأمنية الثلاثة وحفظها بنجاح.',
            'configured_count' => $questions->count(),
            'is_configured' => $questions->count() >= 3,
            'has_password' => $freshUser->hasPassword(),
            'questions' => $questions->map(fn (AdminSecurityQuestion $q) => [
                'index' => $q->question_index,
                'question_order' => $q->question_index,
                'question_text' => $q->question_text,
                'updated_at' => $q->updated_at?->toIso8601String(),
            ])->values()->all(),
            'default_questions' => $this->adminAuthService->formatDefaultQuestions($freshUser),
            'user' => AuthController::formatUserPayload($freshUser),
        ]);
    }
}

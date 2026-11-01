<?php

use App\Exceptions\AdminStateConflictException;
use App\Exceptions\AlreadyEntitledException;
use App\Exceptions\AmbiguousCommitException;
use App\Exceptions\CoPrizeApprovalsIncompleteException;
use App\Exceptions\IdempotencyConflictException;
use App\Exceptions\LastAdminLockoutException;
use App\Exceptions\PayoutStateConflictException;
use App\Exceptions\ProtectedFieldException;
use App\Http\Middleware\AssignAdminRequestId;
use App\Http\Middleware\AuditAdminFailures;
use App\Http\Middleware\EnsureAdminCapability;
use App\Http\Middleware\EnsureAdminPrincipal;
use App\Http\Middleware\SetApiLocale;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->prepend(SetApiLocale::class);

        $trustedProxies = env('TRUSTED_PROXIES');
        $middleware->trustProxies(
            at: $trustedProxies ? (str_contains($trustedProxies, ',') ? explode(',', $trustedProxies) : $trustedProxies) : [
                '10.0.0.0/8',
                '172.16.0.0/12',
                '192.168.0.0/16',
                '127.0.0.1',
            ],
            headers: Request::HEADER_X_FORWARDED_FOR |
                Request::HEADER_X_FORWARDED_HOST |
                Request::HEADER_X_FORWARDED_PORT |
                Request::HEADER_X_FORWARDED_PROTO |
                Request::HEADER_X_FORWARDED_AWS_ELB
        );
        $middleware->redirectGuestsTo(fn () => null);

        $middleware->alias([
            'admin.principal' => EnsureAdminPrincipal::class,
            'admin.capability' => EnsureAdminCapability::class,
            'admin.request_id' => AssignAdminRequestId::class,
            'admin.audit_failures' => AuditAdminFailures::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $isSafeHumanMessage = static function (?string $msg, bool $isAr): bool {
            if ($msg === null) {
                return false;
            }
            $trimmed = trim($msg);
            if ($trimmed === '') {
                return false;
            }
            if (preg_match('/(SQLSTATE|PDOException|App\\\\|Illuminate\\\\|Symfony\\\\|No query results|Call to |Undefined |Cannot read |Stack trace|This action is unauthorized)/i', $trimmed)) {
                return false;
            }
            if ($isAr && !preg_match('/[\x{0600}-\x{06FF}]/u', $trimmed)) {
                return false;
            }

            return true;
        };

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            $isAr = SetApiLocale::isArabic($request);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_UNAUTHORIZED',
                'message' => $isAr
                    ? 'انتهت جلسة تسجيل الدخول أو يلزم تسجيل الدخول للمتابعة.'
                    : 'Unauthenticated or session expired.',
            ], 401);
        });

        $exceptions->render(function (AuthorizationException $e, Request $request) use ($isSafeHumanMessage) {
            $isAr = SetApiLocale::isArabic($request);
            $raw = $e->getMessage();
            $fallback = $isAr
                ? 'ليس لديك الصلاحية لتنفيذ هذا الإجراء.'
                : 'Unauthorized action.';

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_FORBIDDEN',
                'message' => $isSafeHumanMessage($raw, $isAr) ? $raw : $fallback,
            ], 403);
        });

        $exceptions->render(function (ModelNotFoundException|NotFoundHttpException $e, Request $request) {
            $isAr = SetApiLocale::isArabic($request);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_NOT_FOUND',
                'message' => $isAr
                    ? 'المحتوى أو السجل المطلوب غير موجود أو لم يعد متاحاً.'
                    : 'Requested resource not found.',
            ], 404);
        });

        $exceptions->render(function (MethodNotAllowedHttpException $e, Request $request) {
            $isAr = SetApiLocale::isArabic($request);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_METHOD_NOT_ALLOWED',
                'message' => $isAr
                    ? 'طريقة تنفيذ هذا الطلب غير مدعومة حالياً.'
                    : 'This action method is not supported.',
            ], 405);
        });

        $exceptions->render(function (PostTooLargeException $e, Request $request) {
            $isAr = SetApiLocale::isArabic($request);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_PAYLOAD_TOO_LARGE',
                'message' => $isAr
                    ? 'حجم الملف المرفوع كبير جداً. يرجى اختيار ملف بحجم أصغر والمحاولة مرة أخرى.'
                    : 'The uploaded file is too large. Please choose a smaller file and try again.',
            ], 413);
        });

        $exceptions->render(function (ValidationException $e, Request $request) {
            $isAr = SetApiLocale::isArabic($request);
            $errors = $e->errors();
            $firstMessage = '';
            foreach ($errors as $fieldMessages) {
                if (is_array($fieldMessages) && !empty($fieldMessages[0])) {
                    $firstMessage = (string) $fieldMessages[0];
                    break;
                }
            }

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_VALIDATION',
                'message' => $firstMessage !== ''
                    ? $firstMessage
                    : ($isAr
                        ? 'يرجى مراجعة البيانات المدخلة والتأكد من صحتها.'
                        : 'Please check the entered information and try again.'),
                'errors' => $errors,
            ], $e->status);
        });

        $exceptions->render(function (LastAdminLockoutException $e, Request $request) use ($isSafeHumanMessage) {
            $isAr = SetApiLocale::isArabic($request);
            $raw = $e->getMessage();

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_LAST_ADMIN_LOCKOUT',
                'message' => $isSafeHumanMessage($raw, $isAr)
                    ? $raw
                    : ($isAr
                        ? 'لا يمكن إزالة صلاحية إدارة المشرفين عن آخر مشرف يمتلكها في المنصة.'
                        : ($raw ?: 'Cannot remove the last administrator with manage_admin_capabilities.')),
            ], 409);
        });

        $exceptions->render(function (CoPrizeApprovalsIncompleteException $e, Request $request) use ($isSafeHumanMessage) {
            $isAr = SetApiLocale::isArabic($request);
            $raw = $e->getMessage();

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_COPRIZE_APPROVALS_INCOMPLETE',
                'message' => $isSafeHumanMessage($raw, $isAr)
                    ? $raw
                    : ($isAr
                        ? 'يلزم استكمال الموافقات الإدارية المزدوجة قبل صرف الجائزة المشتركة.'
                        : ($raw ?: 'Dual approvals incomplete for co-prize release.')),
                'data' => $e->data,
            ], 409);
        });

        $exceptions->render(function (
            AdminStateConflictException|PayoutStateConflictException|AmbiguousCommitException $e,
            Request $request
        ) use ($isSafeHumanMessage) {
            $isAr = SetApiLocale::isArabic($request);
            $raw = $e->getMessage();

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_STATE_CONFLICT',
                'message' => $isSafeHumanMessage($raw, $isAr)
                    ? $raw
                    : ($isAr
                        ? 'لا يمكن إتمام هذا الإجراء بسبب تعارض مع الحالة الحالية للسجل. يرجى تحديث الصفحة والمحاولة مجدداً.'
                        : ($raw ?: 'State conflict.')),
            ], 409);
        });

        $exceptions->render(function (IdempotencyConflictException $e, Request $request) use ($isSafeHumanMessage) {
            $isAr = SetApiLocale::isArabic($request);
            $raw = $e->getMessage();

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_IDEMPOTENCY_KEY_CONFLICT',
                'message' => $isSafeHumanMessage($raw, $isAr)
                    ? $raw
                    : ($isAr
                        ? 'تم إرسال طلب مماثل بالفعل. يرجى تحديث الصفحة والمحاولة مرة أخرى.'
                        : ($raw ?: 'Idempotency key belongs to another customer order.')),
            ], 409);
        });

        $exceptions->render(function (AlreadyEntitledException $e, Request $request) {
            $isAr = SetApiLocale::isArabic($request);
            $msgAr = $e->getMessage() ?: 'أنت تمتلك هذه الدورة أو هذا الجزء بالفعل ولا داعي لإعادة الشراء.';
            $msgEn = $e->messageEn ?: 'You already own this course or lesson part.';
            $activeMsg = $isAr ? $msgAr : $msgEn;

            return response()->json([
                'success' => false,
                'status' => 'fail',
                'code' => 'ERR_ALREADY_ENTITLED',
                'message' => $activeMsg,
                'message_ar' => $msgAr,
                'message_en' => $msgEn,
                'error' => [
                    'code' => 'ERR_ALREADY_ENTITLED',
                    'message' => $activeMsg,
                    'message_ar' => $msgAr,
                    'message_en' => $msgEn,
                ],
            ], 409);
        });

        $exceptions->render(function (ProtectedFieldException $e, Request $request) use ($isSafeHumanMessage) {
            $isAr = SetApiLocale::isArabic($request);
            $raw = $e->getMessage();

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_PROTECTED_FIELD',
                'message' => $isSafeHumanMessage($raw, $isAr)
                    ? $raw
                    : ($isAr
                        ? 'هذا الحقل محمي ولا يمكن تعديله مباشرة.'
                        : ($raw ?: 'Protected field cannot be modified.')),
            ], 422);
        });

        $exceptions->render(function (TooManyRequestsHttpException $e, Request $request) {
            $isAr = SetApiLocale::isArabic($request);

            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_TOO_MANY_REQUESTS',
                'message' => $isAr
                    ? 'تم إرسال عدد كبير من المحاولات خلال وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.'
                    : 'Too many requests. Please slow down.',
            ], 429);
        });

        $exceptions->render(function (QueryException $e, Request $request) {
            if (!$request->is('api/*') && !$request->expectsJson()) {
                return null;
            }

            $isAr = SetApiLocale::isArabic($request);
            Log::error('Database QueryException intercepted at API boundary', [
                'path' => $request->path(),
                'sql_code' => $e->getCode(),
                'exception' => $e->getMessage(),
            ]);

            return response()->json([
                'status' => 'error',
                'code' => 'ERR_INTERNAL_SERVER',
                'message' => $isAr
                    ? 'تعذّر إتمام العملية حالياً بسبب مشكلة تقنية مؤقتة. يرجى المحاولة مرة أخرى بعد قليل.'
                    : 'We could not complete your request due to a temporary server issue. Please try again shortly.',
            ], 500);
        });

        $exceptions->render(function (\Throwable $e, Request $request) use ($isSafeHumanMessage) {
            if ($e instanceof HttpResponseException) {
                return null;
            }
            if (!$request->is('api/*') && !$request->expectsJson()) {
                return null;
            }

            $isAr = SetApiLocale::isArabic($request);

            if ($e instanceof HttpExceptionInterface) {
                $status = $e->getStatusCode();
                if ($status >= 400 && $status < 500) {
                    $raw = $e->getMessage();

                    return response()->json([
                        'status' => 'fail',
                        'code' => $status === 403 ? 'ERR_FORBIDDEN' : ($status === 401 ? 'ERR_UNAUTHORIZED' : 'ERR_REQUEST_FAILED'),
                        'message' => $isSafeHumanMessage($raw, $isAr)
                            ? $raw
                            : ($isAr
                                ? 'تعذّر تنفيذ الطلب. يرجى التحقق من البيانات والمحاولة مرة أخرى.'
                                : 'Unable to complete the request. Please review and try again.'),
                    ], $status);
                }
            }

            Log::error('Unhandled Throwable intercepted at API boundary', [
                'path' => $request->path(),
                'class' => $e::class,
                'exception' => $e->getMessage(),
            ]);

            return response()->json([
                'status' => 'error',
                'code' => 'ERR_INTERNAL_SERVER',
                'message' => $isAr
                    ? 'واجهت المنصة مشكلة تقنية مؤقتة أثناء معالجة طلبك. يرجى إعادة المحاولة بعد قليل.'
                    : 'We encountered a temporary issue while processing your request. Please try again shortly.',
            ], 500);
        });
    })->create();

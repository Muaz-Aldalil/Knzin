<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class AssignAdminRequestId
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $requestId = $request->header('X-Request-Id');

        if (
            !$requestId
            || !is_string($requestId)
            || !preg_match('/^[A-Za-z0-9._-]{8,64}$/', trim($requestId))
        ) {
            $requestId = (string) Str::uuid();
        } else {
            $requestId = trim($requestId);
        }

        $request->attributes->set('request_id', $requestId);

        $response = $next($request);

        $response->headers->set('X-Request-Id', $requestId);

        return $response;
    }
}

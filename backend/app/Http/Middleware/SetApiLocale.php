<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Purpose: Synchronizes Laravel's active locale ('ar' | 'en') from X-Locale or Accept-Language headers.
 * Reused In: Global HTTP middleware stack (bootstrap/app.php) and API exception renderers.
 * Key Inputs: X-Locale header (primary), Accept-Language header (secondary), config('app.locale') fallback.
 */
class SetApiLocale
{
    /**
     * Resolve 'ar' or 'en' from the incoming HTTP request without altering default CLI/test locale when headers are absent.
     */
    public static function resolveLocale(?Request $request = null): string
    {
        if ($request !== null) {
            $explicitHeader = strtolower(trim((string) $request->header('X-Locale', '')));
            if (str_starts_with($explicitHeader, 'ar')) {
                return 'ar';
            }
            if (str_starts_with($explicitHeader, 'en')) {
                return 'en';
            }

            $acceptLanguage = strtolower(trim((string) $request->header('Accept-Language', '')));
            if ($acceptLanguage !== '') {
                foreach (explode(',', $acceptLanguage) as $segment) {
                    $langTag = trim(explode(';', $segment)[0] ?? '');
                    if (str_starts_with($langTag, 'ar')) {
                        return 'ar';
                    }
                    if (str_starts_with($langTag, 'en')) {
                        return 'en';
                    }
                }
            }
        }

        $configured = strtolower((string) app()->getLocale());

        return str_starts_with($configured, 'ar') ? 'ar' : 'en';
    }

    /**
     * Convenience helper for bilingual controller and exception responses.
     */
    public static function isArabic(?Request $request = null): bool
    {
        return self::resolveLocale($request) === 'ar';
    }

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $hasLocaleHeader = $request->hasHeader('X-Locale') || $request->hasHeader('Accept-Language');
        if ($hasLocaleHeader) {
            app()->setLocale(self::resolveLocale($request));
        }

        return $next($request);
    }
}

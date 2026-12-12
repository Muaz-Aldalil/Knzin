<?php

namespace App\Http\Controllers;

use App\Models\AnalyticsPageview;
use App\Models\AnalyticsSession;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Privacy-first first-party analytics telemetry collector.
 *
 * Records anonymous session metadata (country code, device type, OS, browser,
 * referrer domain, UTM source) and pageviews without storing raw IP addresses.
 */
class AnalyticsEventController extends ApiController
{
    private const TABLES_READY_CACHE_KEY = 'knzin_analytics_tables_ready_v1';

    private static ?bool $telemetryTablesExist = null;

    public static function resetTableCacheForTesting(): void
    {
        self::$telemetryTablesExist = null;
        Cache::forget(self::TABLES_READY_CACHE_KEY);
    }

    private static function hasTelemetryTables(): bool
    {
        if (self::$telemetryTablesExist === true) {
            return true;
        }

        if (!app()->environment('testing') && Cache::get(self::TABLES_READY_CACHE_KEY) === true) {
            self::$telemetryTablesExist = true;
            return true;
        }

        try {
            $exists = Schema::hasTable('analytics_sessions') && Schema::hasTable('analytics_pageviews');
            if ($exists) {
                self::$telemetryTablesExist = true;
                if (!app()->environment('testing')) {
                    Cache::put(self::TABLES_READY_CACHE_KEY, true, 3600);
                }
            }
            return $exists;
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * Ingest a first-party pageview or session heartbeat event.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'session_id' => 'required|uuid',
            'path' => 'required|string|max:255',
            'locale' => 'nullable|string|in:ar,en',
            'referrer' => 'nullable|string|max:500',
            'utm_source' => 'nullable|string|max:100',
            'duration_ms' => 'nullable|integer|min:0|max:86400000',
            'country_code' => 'nullable|string|size:2',
        ]);

        if (!self::hasTelemetryTables()) {
            return response()->json([
                'status' => 'success',
                'data' => ['recorded' => false],
            ], 202);
        }

        $sessionId = (string) $validated['session_id'];
        $path = '/' . ltrim(trim((string) $validated['path']), '/');
        $locale = in_array($validated['locale'] ?? 'ar', ['ar', 'en'], true)
            ? (string) $validated['locale']
            : 'ar';
        $durationMs = (int) ($validated['duration_ms'] ?? 0);
        $referrerDomain = self::extractReferrerDomain($validated['referrer'] ?? $request->header('Referer'));
        $utmSource = isset($validated['utm_source']) && trim((string) $validated['utm_source']) !== ''
            ? substr(trim((string) $validated['utm_source']), 0, 100)
            : null;

        $uaMeta = self::parseUserAgent((string) $request->userAgent());
        $countryCode = self::resolveCountryCode($request, $validated['country_code'] ?? null);
        $userId = $request->user('sanctum')?->id ?? $request->user()?->id;
        $now = now();

        $pdo = DB::getPdo();
        $quotedUserId = $userId !== null ? $pdo->quote((string) $userId) : 'NULL';
        $quotedReferrer = $referrerDomain !== null ? $pdo->quote($referrerDomain) : 'NULL';
        $quotedUtm = $utmSource !== null ? $pdo->quote($utmSource) : 'NULL';

        $updatePayload = [
            'user_id' => DB::raw("COALESCE(user_id, {$quotedUserId})"),
            'pageviews_count' => DB::raw('pageviews_count + 1'),
            'is_bounce' => false,
            'last_activity_at' => $now,
            'referrer_domain' => DB::raw("COALESCE(referrer_domain, {$quotedReferrer})"),
            'utm_source' => DB::raw("COALESCE(utm_source, {$quotedUtm})"),
        ];

        $updatedRows = AnalyticsSession::query()
            ->where('id', $sessionId)
            ->update($updatePayload);

        if ($updatedRows === 0) {
            try {
                AnalyticsSession::query()->create([
                    'id' => $sessionId,
                    'user_id' => $userId,
                    'country_code' => $countryCode,
                    'device_type' => $uaMeta['device_type'],
                    'os' => $uaMeta['os'],
                    'browser' => $uaMeta['browser'],
                    'referrer_domain' => $referrerDomain,
                    'utm_source' => $utmSource,
                    'entry_path' => $path,
                    'locale' => $locale,
                    'pageviews_count' => 1,
                    'is_bounce' => $durationMs < 10000,
                    'started_at' => $now,
                    'last_activity_at' => $now,
                ]);
            } catch (UniqueConstraintViolationException|QueryException $e) {
                $sqlState = (string) ($e->errorInfo[0] ?? $e->getCode());
                $msg = $e->getMessage();
                $isDuplicateKey = $e instanceof UniqueConstraintViolationException
                    || $sqlState === '23000'
                    || str_contains($msg, 'Duplicate entry')
                    || str_contains($msg, 'UNIQUE constraint failed');

                if (!$isDuplicateKey) {
                    throw $e;
                }

                // Concurrent sibling request created the session first; fold this hit into it atomically.
                AnalyticsSession::query()
                    ->where('id', $sessionId)
                    ->update($updatePayload);
            }
        }

        AnalyticsPageview::query()->create([
            'id' => (string) Str::uuid(),
            'session_id' => $sessionId,
            'path' => $path,
            'locale' => $locale,
            'referrer_domain' => $referrerDomain,
            'duration_ms' => $durationMs,
            'created_at' => $now,
        ]);

        return response()->json([
            'status' => 'success',
            'data' => [
                'recorded' => true,
                'session_id' => $sessionId,
            ],
        ], 201);
    }

    /**
     * Resolve a 2-letter uppercase ISO country code from edge/proxy headers or payload.
     */
    public static function resolveCountryCode(Request $request, ?string $fallbackCode = null): string
    {
        $candidates = [
            $request->header('CF-IPCountry'),
            $request->header('X-Vercel-IP-Country'),
            $request->header('X-Country-Code'),
            $fallbackCode,
        ];

        foreach ($candidates as $candidate) {
            if (is_string($candidate) && preg_match('/^[A-Za-z]{2}$/', trim($candidate))) {
                $code = strtoupper(trim($candidate));
                if ($code !== 'XX') {
                    return $code;
                }
            }
        }

        return 'UN';
    }

    /**
     * Extract only the hostname from a referrer URL so query strings/tokens are never stored.
     */
    public static function extractReferrerDomain(?string $referrer): ?string
    {
        if (!is_string($referrer) || trim($referrer) === '') {
            return null;
        }

        $host = parse_url(trim($referrer), PHP_URL_HOST);
        if (!is_string($host) || trim($host) === '') {
            return null;
        }

        $cleanHost = strtolower(preg_replace('/^www\./i', '', trim($host)));
        if (in_array($cleanHost, ['localhost', '127.0.0.1'], true)) {
            return null;
        }

        return substr($cleanHost, 0, 191);
    }

    /**
     * Lightweight, deterministic User-Agent parser for device type, OS, and browser.
     *
     * @return array{device_type: string, os: string, browser: string}
     */
    public static function parseUserAgent(string $ua): array
    {
        $lower = strtolower($ua);

        // 1. Device Type
        $deviceType = 'desktop';
        if (str_contains($lower, 'ipad') || str_contains($lower, 'tablet')) {
            $deviceType = 'tablet';
        } elseif (
            str_contains($lower, 'mobi') ||
            str_contains($lower, 'iphone') ||
            str_contains($lower, 'android')
        ) {
            $deviceType = 'mobile';
        }

        // 2. Operating System
        $os = 'Other';
        if (str_contains($lower, 'windows')) {
            $os = 'Windows';
        } elseif (str_contains($lower, 'iphone') || str_contains($lower, 'ipad') || str_contains($lower, 'ios')) {
            $os = 'iOS';
        } elseif (str_contains($lower, 'android')) {
            $os = 'Android';
        } elseif (str_contains($lower, 'mac os') || str_contains($lower, 'macintosh')) {
            $os = 'macOS';
        } elseif (str_contains($lower, 'linux')) {
            $os = 'Linux';
        }

        // 3. Browser
        $browser = 'Other';
        if (str_contains($lower, 'edg/')) {
            $browser = 'Edge';
        } elseif (str_contains($lower, 'opr/') || str_contains($lower, 'opera')) {
            $browser = 'Opera';
        } elseif (str_contains($lower, 'chrome/') || str_contains($lower, 'crios/')) {
            $browser = 'Chrome';
        } elseif (str_contains($lower, 'firefox/') || str_contains($lower, 'fxios/')) {
            $browser = 'Firefox';
        } elseif (str_contains($lower, 'safari/')) {
            $browser = 'Safari';
        }

        return [
            'device_type' => $deviceType,
            'os' => $os,
            'browser' => $browser,
        ];
    }
}

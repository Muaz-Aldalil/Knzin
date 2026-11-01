<?php

declare(strict_types=1);

/**
 * Purpose: Serializable health, authenticated user, and root frontend-redirect endpoints unlocking `php artisan route:cache`.
 * Reused In: backend/routes/api.php (/api/health, /api/v1/health, /api/user) and backend/routes/web.php (/).
 * Key Inputs: Illuminate\Http\Request (optional Sanctum bearer token or root query string).
 */

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HealthController extends Controller
{
    public function status(): JsonResponse
    {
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
    }

    public function currentUser(Request $request): mixed
    {
        return $request->user();
    }

    public function redirectToFrontend(Request $request): RedirectResponse
    {
        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/');
        $queryString = $request->getQueryString();

        return redirect($frontendUrl . ($queryString ? '?' . $queryString : ''));
    }
}

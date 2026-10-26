<?php

namespace Tests\Feature\Admin;

use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class AdminRoutesCapabilityCoverageTest extends TestCase
{
    public function test_all_admin_routes_adhere_to_capability_coverage_invariants(): void
    {
        $adminRoutes = collect(Route::getRoutes()->getRoutes())
            ->filter(fn ($r) => str_starts_with($r->uri(), 'api/v1/admin'));

        $this->assertCount(79, $adminRoutes, 'Expected exactly 79 admin routes.');

        $selfServiceSessionRoutes = [
            'api/v1/admin/me',
            'api/v1/admin/session/extend',
            'api/v1/admin/security-questions',
            'api/v1/admin/security-questions/send-otp',
        ];

        foreach ($adminRoutes as $route) {
            $uri = $route->uri();
            $middleware = $route->gatherMiddleware();

            // Invariant 4: No bootstrap route exists under API
            $this->assertStringNotContainsString('bootstrap', $uri, "Admin routes must never expose bootstrap endpoint: {$uri}");

            // Pre-auth admin login/recovery routes must be throttled
            if (str_starts_with($uri, 'api/v1/admin/auth/')) {
                $hasThrottle = collect($middleware)->contains(fn ($m) => str_starts_with($m, 'throttle:'));
                $this->assertTrue($hasThrottle, "Admin auth route [{$uri}] must be rate-limited.");
                continue;
            }

            // Invariant 1: All protected admin routes must have admin.principal
            $this->assertContains(
                'admin.principal',
                $middleware,
                "Admin route [{$uri}] is missing 'admin.principal' middleware."
            );

            // Invariant 2 & 3: Self-service session/2FA routes are intentional exceptions to admin.capability
            if (in_array($uri, $selfServiceSessionRoutes, true)) {
                $hasCapabilityMiddleware = collect($middleware)->contains(fn ($m) => str_starts_with($m, 'admin.capability'));
                $this->assertFalse(
                    $hasCapabilityMiddleware,
                    "Route [{$uri}] is an intentional session exception and must not require a specific capability."
                );
            } else {
                $hasCapabilityMiddleware = collect($middleware)->contains(fn ($m) => str_starts_with($m, 'admin.capability'));
                $this->assertTrue(
                    $hasCapabilityMiddleware,
                    "Route [{$uri}] must require specific capability via 'admin.capability:<specific>' middleware."
                );
            }
        }
    }
}

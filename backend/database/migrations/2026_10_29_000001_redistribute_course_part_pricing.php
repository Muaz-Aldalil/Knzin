<?php

use App\Models\Course;
use App\Services\Admin\AdminAuditContext;
use App\Services\Admin\AdminCourseService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * One-time repair: part prices are derived state of the authoritative
 * bundle price. Legacy rows carry hand-set values that drift (seeders and
 * old admin edits), so every course re-derives here. Prices are derived
 * state, not schema: down() is intentionally irreversible.
 */
return new class extends Migration
{
    public function up(): void
    {
        $auditContext = new AdminAuditContext(
            actorUserId: null,
            capabilityUsed: null,
            requestId: 'pricing-repair-2026-10-29',
            justification: 'One-time repair: derive part prices from the authoritative bundle price',
        );

        $service = app(AdminCourseService::class);

        Course::query()->chunkById(100, function ($courses) use ($service, $auditContext): void {
            foreach ($courses as $course) {
                DB::transaction(fn () => $service->redistributeCoursePricing($course, $auditContext));
            }
        });
    }

    public function down(): void
    {
        // Derived pricing state cannot be rolled back.
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::dropIfExists('course_entitlements');

        Schema::create('course_entitlements', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignUuid('course_id')->constrained('courses')->restrictOnDelete();
            $table->foreignUuid('course_part_id')->nullable()->constrained('course_parts')->restrictOnDelete();
            $table->foreignUuid('order_id')->constrained('orders')->restrictOnDelete();
            $table->string('status', 20)->default('active');
            $table->string('scope_key', 36)->default('BUNDLE');
            $table->string('active_scope_key', 36)->nullable()->default('BUNDLE');
            $table->foreignUuid('superseded_by_entitlement_id')->nullable()->constrained('course_entitlements')->nullOnDelete();
            $table->timestamps();

            $table->unique(['user_id', 'course_id', 'active_scope_key'], 'uq_user_course_active_scope');
            $table->index(['user_id', 'course_id', 'status'], 'idx_entitlements_user_lookup');
            $table->index('order_id', 'idx_entitlements_order');
        });

        DB::unprepared("
            DROP TRIGGER IF EXISTS trg_course_entitlements_bi;
            CREATE TRIGGER trg_course_entitlements_bi BEFORE INSERT ON course_entitlements
            FOR EACH ROW BEGIN
                SET NEW.scope_key = COALESCE(NEW.course_part_id, 'BUNDLE');
                SET NEW.active_scope_key = IF(COALESCE(NEW.status, 'active') = 'active', COALESCE(NEW.course_part_id, 'BUNDLE'), NULL);
            END;

            DROP TRIGGER IF EXISTS trg_course_entitlements_bu;
            CREATE TRIGGER trg_course_entitlements_bu BEFORE UPDATE ON course_entitlements
            FOR EACH ROW BEGIN
                SET NEW.scope_key = COALESCE(NEW.course_part_id, 'BUNDLE');
                SET NEW.active_scope_key = IF(COALESCE(NEW.status, 'active') = 'active', COALESCE(NEW.course_part_id, 'BUNDLE'), NULL);
            END;
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::unprepared('DROP TRIGGER IF EXISTS trg_course_entitlements_bi; DROP TRIGGER IF EXISTS trg_course_entitlements_bu;');
        Schema::dropIfExists('course_entitlements');
    }
};

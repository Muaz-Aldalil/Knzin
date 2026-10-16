<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'country_code')) {
                $table->char('country_code', 2)->nullable()->default(null)->after('avatar_url');
            }
            if (!Schema::hasColumn('users', 'referred_by_user_id')) {
                $table->foreignUuid('referred_by_user_id')->nullable()->after('country_code')->constrained('users')->nullOnDelete();
            }
            if (!Schema::hasColumn('users', 'interest_answers_json')) {
                $table->json('interest_answers_json')->nullable()->after('email_verified_at');
            }
            if (!Schema::hasColumn('users', 'interest_quiz_completed_at')) {
                $table->timestamp('interest_quiz_completed_at')->nullable()->after('interest_answers_json');
            }
            if (!Schema::hasColumn('users', 'registration_device_fingerprint')) {
                $table->string('registration_device_fingerprint', 128)->nullable()->index('idx_users_reg_device_fp');
            }
        });

        Schema::table('tickets', function (Blueprint $table) {
            $table->uuid('order_id')->nullable()->change();
            $table->unsignedTinyInteger('order_ticket_index')->nullable()->change();

            if (!Schema::hasColumn('tickets', 'source_type')) {
                $table->string('source_type', 32)->default('course_purchase')->after('serial_number');
            }
            if (!Schema::hasColumn('tickets', 'source_reference')) {
                $table->string('source_reference', 64)->nullable()->unique('uq_tickets_source_reference')->after('source_type');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tickets', function (Blueprint $table) {
            if (Schema::hasColumn('tickets', 'source_reference')) {
                $table->dropUnique('uq_tickets_source_reference');
                $table->dropColumn('source_reference');
            }
            if (Schema::hasColumn('tickets', 'source_type')) {
                $table->dropColumn('source_type');
            }
        });

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'referred_by_user_id')) {
                $table->dropForeign(['referred_by_user_id']);
                $table->dropColumn('referred_by_user_id');
            }
            $cols = array_filter(
                ['country_code', 'interest_answers_json', 'interest_quiz_completed_at'],
                fn (string $col) => Schema::hasColumn('users', $col)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};

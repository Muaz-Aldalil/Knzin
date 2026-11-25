<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add Protected-Owner payment gateway pause/resume controls and allow pause-only rows
     * on .env-configured deployments that have not vaulted a Stripe key yet.
     */
    public function up(): void
    {
        Schema::table('payment_gateway_credentials', function (Blueprint $table) {
            $table->string('mode', 16)->nullable()->default(null)->change();
            $table->string('key_type', 16)->nullable()->default(null)->change();
            $table->text('secret_key_encrypted')->nullable()->change();
            $table->char('secret_key_last4', 4)->nullable()->change();

            $table->boolean('is_paused')->default(false)->after('is_active');
            $table->timestamp('paused_at')->nullable()->after('is_paused');
            $table->foreignUuid('paused_by_user_id')
                ->nullable()
                ->after('paused_at')
                ->constrained('users')
                ->nullOnDelete();

            $table->index(['gateway', 'is_paused'], 'idx_pg_credentials_gateway_paused');
        });
    }

    public function down(): void
    {
        Schema::table('payment_gateway_credentials', function (Blueprint $table) {
            $table->dropForeign(['paused_by_user_id']);
            $table->dropIndex('idx_pg_credentials_gateway_paused');
            $table->dropColumn(['is_paused', 'paused_at', 'paused_by_user_id']);
        });

        // Remove pause-only rows that carry no vaulted credentials before restoring NOT NULL constraints
        DB::table('payment_gateway_credentials')
            ->whereNull('secret_key_encrypted')
            ->orWhereNull('secret_key_last4')
            ->delete();

        Schema::table('payment_gateway_credentials', function (Blueprint $table) {
            $table->string('mode', 16)->default('live')->nullable(false)->change();
            $table->string('key_type', 16)->default('restricted')->nullable(false)->change();
            $table->text('secret_key_encrypted')->nullable(false)->change();
            $table->char('secret_key_last4', 4)->nullable(false)->change();
        });
    }
};

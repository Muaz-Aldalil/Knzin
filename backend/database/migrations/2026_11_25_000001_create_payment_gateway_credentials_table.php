<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create an isolated, encrypted-at-rest credentials table for payment gateways.
     * Kept strictly separate from `platform_settings` so secrets are never bulk-cached
     * into file cache or logged into plain before/after audit diffs.
     */
    public function up(): void
    {
        Schema::create('payment_gateway_credentials', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('gateway', 32)->unique();
            $table->string('mode', 16)->default('live');
            $table->string('key_type', 16)->default('restricted');
            $table->text('secret_key_encrypted');
            $table->char('secret_key_last4', 4);
            $table->text('webhook_secret_encrypted')->nullable();
            $table->char('webhook_secret_last4', 4)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamp('last_verified_at')->nullable();
            $table->foreignUuid('updated_by_user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamps();

            $table->index(['gateway', 'is_active'], 'idx_pg_credentials_gateway_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_gateway_credentials');
    }
};

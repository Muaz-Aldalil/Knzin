<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analytics_sessions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('user_id')->nullable()->index();
            $table->char('country_code', 2)->default('UN')->index();
            $table->string('device_type', 20)->default('desktop')->index();
            $table->string('os', 50)->default('Unknown');
            $table->string('browser', 50)->default('Unknown');
            $table->string('referrer_domain', 191)->nullable()->index();
            $table->string('utm_source', 100)->nullable()->index();
            $table->string('entry_path', 255)->default('/');
            $table->char('locale', 2)->default('ar');
            $table->unsignedInteger('pageviews_count')->default(1);
            $table->boolean('is_bounce')->default(true);
            $table->timestamp('started_at')->useCurrent()->index();
            $table->timestamp('last_activity_at')->useCurrent()->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analytics_sessions');
    }
};

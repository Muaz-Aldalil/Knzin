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
        if (!Schema::hasTable('winner_prize_claims')) {
            Schema::create('winner_prize_claims', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->string('claim_number', 40)->unique('uq_winner_prize_claims_number');
                $table->uuid('user_id')->index('idx_winner_prize_claims_user');
                $table->uuid('draw_id')->nullable()->index('idx_winner_prize_claims_draw');
                $table->uuid('winner_id')->nullable()->index('idx_winner_prize_claims_winner');
                $table->string('winning_ticket_serial', 64)->index('idx_winner_prize_claims_serial');
                $table->string('prize_title_ar', 255)->nullable();
                $table->string('prize_title_en', 255)->nullable();
                $table->unsignedInteger('prize_valuation_usd')->default(0);
                $table->string('full_name', 180);
                $table->string('national_id', 100);
                $table->string('governorate', 120);
                $table->string('phone', 40);
                $table->text('learner_notes')->nullable();
                $table->string('status', 32)->default('pending')->index('idx_winner_prize_claims_status');
                $table->text('admin_response_message')->nullable();
                $table->text('admin_internal_notes')->nullable();
                $table->string('payout_reference', 120)->nullable();
                $table->uuid('responded_by_user_id')->nullable();
                $table->timestamp('responded_at')->nullable();
                $table->timestamp('delivered_at')->nullable();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('winner_prize_claims');
    }
};

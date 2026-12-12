<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->addIndexIfMissing('admin_activity_logs', 'request_id', 'idx_admin_activity_logs_request_id');
        $this->addIndexIfMissing('approval_records', 'superseded_by_approval_id', 'idx_approval_records_superseded_by');
        $this->addIndexIfMissing('winner_prize_claims', 'responded_by_user_id', 'idx_winner_prize_claims_responded_by');
    }

    public function down(): void
    {
        $this->dropIndexIfExists('admin_activity_logs', 'idx_admin_activity_logs_request_id');
        $this->dropIndexIfExists('approval_records', 'idx_approval_records_superseded_by');
        $this->dropIndexIfExists('winner_prize_claims', 'idx_winner_prize_claims_responded_by');
    }

    private function addIndexIfMissing(string $table, string $column, string $indexName): void
    {
        if (!Schema::hasTable($table) || !Schema::hasColumn($table, $column)) {
            return;
        }

        $existing = collect(Schema::getIndexes($table))->pluck('name')->all();
        if (in_array($indexName, $existing, true)) {
            return;
        }

        Schema::table($table, static function (Blueprint $blueprint) use ($column, $indexName): void {
            $blueprint->index($column, $indexName);
        });
    }

    private function dropIndexIfExists(string $table, string $indexName): void
    {
        if (!Schema::hasTable($table)) {
            return;
        }

        $existing = collect(Schema::getIndexes($table))->pluck('name')->all();
        if (!in_array($indexName, $existing, true)) {
            return;
        }

        Schema::table($table, static function (Blueprint $blueprint) use ($indexName): void {
            $blueprint->dropIndex($indexName);
        });
    }
};

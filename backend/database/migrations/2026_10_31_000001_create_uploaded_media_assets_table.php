<?php

declare(strict_types=1);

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
        if (!Schema::hasTable('uploaded_media_assets')) {
            Schema::create('uploaded_media_assets', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->string('path', 255)->unique();
                $table->string('mime_type', 120)->default('application/octet-stream');
                $table->unsignedBigInteger('size_bytes')->default(0);
                $table->string('original_name', 255)->nullable();
                $table->string('sha256_hash', 64)->nullable();
                $table->unsignedInteger('chunk_count')->default(0);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('uploaded_media_chunks')) {
            Schema::create('uploaded_media_chunks', function (Blueprint $table) {
                $table->id();
                $table->uuid('asset_id');
                $table->unsignedInteger('chunk_index');
                // Base64-encoded 256KB binary slice (~349KB string) — 100% compatible with MySQL, MariaDB, PostgreSQL & SQLite
                // without hitting max_allowed_packet or binary collation escaping issues.
                $table->longText('payload_base64');

                $table->unique(['asset_id', 'chunk_index']);
                $table->foreign('asset_id')
                    ->references('id')
                    ->on('uploaded_media_assets')
                    ->onDelete('cascade');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('uploaded_media_chunks');
        Schema::dropIfExists('uploaded_media_assets');
    }
};

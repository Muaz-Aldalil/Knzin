<?php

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
            if (!Schema::hasColumn('users', 'password')) {
                $table->string('password')->nullable()->after('email');
            }
            if (!Schema::hasColumn('users', 'password_set_at')) {
                $table->timestamp('password_set_at')->nullable()->after('email_verified_at');
            }
        });

        if (!Schema::hasTable('admin_security_questions')) {
            Schema::create('admin_security_questions', function (Blueprint $table) {
                $table->id();
                $table->uuid('user_id');
                $table->unsignedTinyInteger('question_index');
                $table->string('question_text', 255);
                $table->string('answer_hash', 255);
                $table->timestamps();

                $table->foreign('user_id')
                    ->references('id')
                    ->on('users')
                    ->cascadeOnDelete();

                $table->unique(['user_id', 'question_index'], 'admin_sec_questions_user_idx_unique');
            });
        }

        if (!Schema::hasTable('admin_trusted_devices')) {
            Schema::create('admin_trusted_devices', function (Blueprint $table) {
                $table->id();
                $table->uuid('user_id');
                $table->string('device_fingerprint_hash', 128);
                $table->string('ip_address', 64)->nullable();
                $table->string('user_agent', 512)->nullable();
                $table->timestamp('last_verified_at')->nullable();
                $table->timestamp('expires_at')->nullable()->index();
                $table->timestamps();

                $table->foreign('user_id')
                    ->references('id')
                    ->on('users')
                    ->cascadeOnDelete();

                $table->unique(['user_id', 'device_fingerprint_hash'], 'admin_trusted_dev_user_fp_unique');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('admin_trusted_devices');
        Schema::dropIfExists('admin_security_questions');

        Schema::table('users', function (Blueprint $table) {
            $columns = [];
            if (Schema::hasColumn('users', 'password')) {
                $columns[] = 'password';
            }
            if (Schema::hasColumn('users', 'password_set_at')) {
                $columns[] = 'password_set_at';
            }
            if (!empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};

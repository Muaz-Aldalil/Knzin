<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Hash;

class AdminSecurityQuestion extends Model
{
    use HasFactory;

    protected $table = 'admin_security_questions';

    protected $fillable = [
        'user_id',
        'question_index',
        'question_text',
        'answer_hash',
    ];

    protected $hidden = [
        'answer_hash',
    ];

    protected function casts(): array
    {
        return [
            'question_index' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Normalize a security question answer consistently (trimmed, single-spaced, lowercased)
     * before hashing or verifying.
     */
    public static function normalizeAnswer(string $rawAnswer): string
    {
        $collapsed = preg_replace('/\s+/u', ' ', trim($rawAnswer)) ?? trim($rawAnswer);
        return mb_strtolower($collapsed, 'UTF-8');
    }

    /**
     * Hash a normalized security answer using bcrypt/argon2.
     */
    public static function hashAnswer(string $rawAnswer): string
    {
        return Hash::make(self::normalizeAnswer($rawAnswer));
    }

    /**
     * Verify a candidate security answer against the stored hash.
     */
    public function verifyAnswer(string $candidateAnswer): bool
    {
        return Hash::check(self::normalizeAnswer($candidateAnswer), $this->answer_hash);
    }
}

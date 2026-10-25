<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WinnerPrizeClaim extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'winner_prize_claims';

    protected $fillable = [
        'claim_number',
        'user_id',
        'draw_id',
        'winner_id',
        'winning_ticket_serial',
        'prize_title_ar',
        'prize_title_en',
        'prize_valuation_usd',
        'full_name',
        'national_id',
        'governorate',
        'phone',
        'learner_notes',
        'status',
        'admin_response_message',
        'admin_internal_notes',
        'payout_reference',
        'responded_by_user_id',
        'responded_at',
        'delivered_at',
    ];

    protected function casts(): array
    {
        return [
            'prize_valuation_usd' => 'integer',
            'responded_at' => 'datetime',
            'delivered_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (WinnerPrizeClaim $claim): void {
            if (empty($claim->claim_number)) {
                $claim->claim_number = static::generateUniqueClaimNumber();
            }
        });
    }

    public static function generateUniqueClaimNumber(): string
    {
        for ($i = 0; $i < 4; $i++) {
            $candidate = 'KNZ-CLM-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));
            if (!static::where('claim_number', $candidate)->exists()) {
                return $candidate;
            }
        }

        return 'KNZ-CLM-' . date('YmdHis') . '-' . random_int(100, 999);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function draw(): BelongsTo
    {
        return $this->belongsTo(Draw::class, 'draw_id');
    }

    public function winner(): BelongsTo
    {
        return $this->belongsTo(DrawWinner::class, 'winner_id');
    }

    public function respondedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'responded_by_user_id');
    }
}

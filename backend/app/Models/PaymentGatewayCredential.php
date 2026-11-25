<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Isolated encrypted storage for live payment gateway API credentials.
 * Ciphertext columns are permanently hidden from model serialization.
 */
class PaymentGatewayCredential extends Model
{
    use HasUuids;

    protected $table = 'payment_gateway_credentials';

    protected $fillable = [
        'gateway',
        'mode',
        'key_type',
        'secret_key_encrypted',
        'secret_key_last4',
        'webhook_secret_encrypted',
        'webhook_secret_last4',
        'is_active',
        'is_paused',
        'paused_at',
        'paused_by_user_id',
        'last_verified_at',
        'updated_by_user_id',
    ];

    protected $hidden = [
        'secret_key_encrypted',
        'webhook_secret_encrypted',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'is_paused' => 'boolean',
            'paused_at' => 'datetime',
            'last_verified_at' => 'datetime',
        ];
    }

    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by_user_id');
    }

    public function pausedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paused_by_user_id');
    }
}

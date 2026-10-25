<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdminTrustedDevice extends Model
{
    use HasFactory;

    protected $table = 'admin_trusted_devices';

    protected $fillable = [
        'user_id',
        'device_fingerprint_hash',
        'ip_address',
        'user_agent',
        'last_verified_at',
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'last_verified_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}

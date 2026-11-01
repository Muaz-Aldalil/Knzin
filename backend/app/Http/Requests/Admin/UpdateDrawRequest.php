<?php

namespace App\Http\Requests\Admin;

use App\Exceptions\ProtectedFieldException;
use App\Support\KsaTime;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Validation\Rule;
use Throwable;

class UpdateDrawRequest extends AdminFormRequest
{
    protected function prepareForValidation(): void
    {
        $normalized = [];
        foreach (['starts_at', 'ends_at'] as $field) {
            $raw = $this->input($field);
            if (is_string($raw) && trim($raw) !== '') {
                try {
                    $normalized[$field] = KsaTime::parseToUtc($raw)->toIso8601String();
                } catch (Throwable) {
                    // Leave invalid date string intact so the 'date' rule emits a normal 422 error
                }
            }
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }
    protected const PROTECTED_FIELDS = [
        'server_seed_hash',
        'server_seed_encrypted',
        'server_seed_revealed',
        'seed_committed_at',
        'seed_revealed_at',
        'status',
        'is_published',
        'published_at',
        'published_by_user_id',
    ];

    public function rules(): array
    {
        return [
            'tier' => ['sometimes', 'string', Rule::in(['hourly', 'daily', 'weekly', 'monthly'])],
            'execution_type' => ['sometimes', 'string', 'in:automated_electronic,live_broadcast'],
            'title_ar' => ['sometimes', 'string', 'max:255'],
            'title_en' => ['sometimes', 'string', 'max:255'],
            'starts_at' => ['sometimes', 'date'],
            'ends_at' => ['sometimes', 'date'],
            'broadcast_url' => ['nullable', 'url', 'max:500'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            foreach (self::PROTECTED_FIELDS as $field) {
                if ($this->has($field)) {
                    throw new ProtectedFieldException("The field '{$field}' is cryptographically protected or managed by the lifecycle state machine and cannot be modified.");
                }
            }

            if ($this->has('starts_at') && $this->has('ends_at')) {
                if (strtotime($this->input('ends_at')) <= strtotime($this->input('starts_at'))) {
                    $validator->errors()->add('ends_at', 'The ends_at date must be after starts_at.');
                }
            }
        });
    }
}

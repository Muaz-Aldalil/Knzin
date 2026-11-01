<?php

namespace App\Http\Requests\Admin;

use App\Support\KsaTime;
use Throwable;

class StoreDrawRequest extends AdminFormRequest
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

    public function rules(): array
    {
        return [
            'tier' => ['required', 'string', 'in:hourly,daily,weekly,monthly'],
            'execution_type' => ['required', 'string', 'in:automated_electronic,live_broadcast'],
            'title_ar' => ['required', 'string', 'max:255'],
            'title_en' => ['required', 'string', 'max:255'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'broadcast_url' => ['nullable', 'url', 'max:500'],
            'activate_immediately' => ['nullable', 'boolean'],
            'prize_title_ar' => ['nullable', 'string', 'max:255'],
            'prize_title_en' => ['nullable', 'string', 'max:255'],
            'prize_valuation_usd' => ['nullable', 'numeric', 'min:1'],
            'prize_valuation_usd_cents' => ['nullable', 'integer', 'min:100'],
            'prize_category' => ['nullable', 'string', 'in:cash,merchandise'],
            'prize_image_url' => ['nullable', 'string', 'max:500'],
        ];
    }
}

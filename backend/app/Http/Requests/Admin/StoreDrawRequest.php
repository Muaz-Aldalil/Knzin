<?php

namespace App\Http\Requests\Admin;

class StoreDrawRequest extends AdminFormRequest
{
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

<?php

namespace App\Http\Requests\Admin;

class UpdateWinnerMetadataRequest extends AdminFormRequest
{
    public function rules(): array
    {
        return [
            'selection_mode' => ['nullable', 'string', 'in:targeted,random_real'],
            'target_ticket_serial' => ['nullable', 'string', 'max:64'],
            'winning_ticket_serial' => ['nullable', 'string', 'max:64'],
            'pick_from_admin_reserve' => ['nullable', 'boolean'],
            'winner_masked_name' => ['nullable', 'string', 'max:255'],
            'masked_name' => ['nullable', 'string', 'max:255'],
            'winner_governorate' => ['nullable', 'string', 'max:255'],
            'governorate' => ['nullable', 'string', 'max:255'],
            'country_code' => ['nullable', 'string', 'max:255'],
            'winner_avatar_url' => ['nullable', 'string', 'max:500'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'winner_name_format' => ['nullable', 'string', 'in:first_and_starred_rest,first_and_starred_last,first_only,first_and_initials,exact'],
            'prize_delivered' => ['nullable', 'boolean'],
            'stream_recording_url' => ['nullable', 'url', 'max:500'],
            'belt_spin_seconds' => ['sometimes', 'nullable', 'integer', 'min:3', 'max:120'],
        ];
    }
}

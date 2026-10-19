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
            'winner_governorate' => ['nullable', 'string', 'max:255'],
            'prize_delivered' => ['nullable', 'boolean'],
            'stream_recording_url' => ['nullable', 'url', 'max:500'],
            'belt_spin_seconds' => ['sometimes', 'nullable', 'integer', 'min:3', 'max:120'],
        ];
    }
}

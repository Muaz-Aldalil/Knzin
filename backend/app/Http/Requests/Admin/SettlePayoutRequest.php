<?php

namespace App\Http\Requests\Admin;

class SettlePayoutRequest extends AdminFormRequest
{
    public function rules(): array
    {
        return [
            'reference_number' => ['nullable', 'string', 'max:128'],
            'receipt' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}

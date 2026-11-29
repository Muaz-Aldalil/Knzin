<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

/**
 * Validates Protected Owner payment gateway pause/resume payload with Security Question verification.
 */
class ToggleStripePauseRequest extends AdminFormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && $user->canManagePaymentGateway();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'question_index' => ['required', 'integer', 'between:1,3'],
            'security_answer' => ['required', 'string', 'min:1', 'max:255'],
            'paused' => ['required', 'boolean'],
        ];
    }
}

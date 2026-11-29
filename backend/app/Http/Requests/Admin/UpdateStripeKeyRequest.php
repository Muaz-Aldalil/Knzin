<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

/**
 * Validates Protected Owner Stripe API key rotation payload with Security Question verification.
 */
class UpdateStripeKeyRequest extends AdminFormRequest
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
            'stripe_api_key' => ['required', 'string', 'min:20', 'max:255'],
        ];
    }
}

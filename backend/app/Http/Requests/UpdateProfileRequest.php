<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Symfony\Component\HttpFoundation\Response;

final class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $rawName = $this->input('display_name') ?? $this->input('displayName');
        if (is_string($rawName)) {
            $cleaned = preg_replace('/[\x00-\x1F\x7F]+/u', '', $rawName) ?? '';
            $cleaned = preg_replace('/\s+/u', ' ', trim($cleaned)) ?? '';
            $this->merge([
                'display_name' => $cleaned,
            ]);
        }
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'display_name' => ['required', 'string', 'min:2', 'max:100'],
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        $errors = $validator->errors()->toArray();
        $firstMessage = $validator->errors()->first() ?: 'Validation failed.';

        throw new HttpResponseException(response()->json([
            'status' => 'fail',
            'code' => 'ERR_VALIDATION',
            'message' => $firstMessage,
            'errors' => $errors,
        ], Response::HTTP_UNPROCESSABLE_ENTITY));
    }
}

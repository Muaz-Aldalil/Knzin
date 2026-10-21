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

        $rawLocale = $this->input('preferred_locale') ?? $this->input('preferredLocale');
        if (is_string($rawLocale)) {
            $this->merge([
                'preferred_locale' => strtolower(trim($rawLocale)),
            ]);
        }

        $rawTheme = $this->input('preferred_theme') ?? $this->input('preferredTheme');
        if (is_string($rawTheme)) {
            $this->merge([
                'preferred_theme' => strtolower(trim($rawTheme)),
            ]);
        }
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'display_name' => ['required_without_all:preferred_locale,preferred_theme', 'string', 'min:2', 'max:100'],
            'preferred_locale' => ['sometimes', 'nullable', 'string', 'in:ar,en'],
            'preferred_theme' => ['sometimes', 'nullable', 'string', 'in:light,dark,system'],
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

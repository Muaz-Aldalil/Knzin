<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\UpdateProfileRequest;
use App\Http\Requests\UploadProfileAvatarRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

final class ProfileController extends ApiController
{
    /**
     * Update the authenticated user's displayed name and/or UI preferences.
     */
    public function update(UpdateProfileRequest $request): JsonResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        if ($guardResponse = $this->ensureAuthorizedProfileOwner($user)) {
            return $guardResponse;
        }

        $validated = $request->validated();
        $updates = [];

        if (array_key_exists('display_name', $validated) && $validated['display_name'] !== null) {
            $updates['display_name'] = $validated['display_name'];
        }
        if (array_key_exists('preferred_locale', $validated) && $validated['preferred_locale'] !== null) {
            $updates['preferred_locale'] = $validated['preferred_locale'];
        }
        if (array_key_exists('preferred_theme', $validated) && $validated['preferred_theme'] !== null) {
            $updates['preferred_theme'] = $validated['preferred_theme'];
        }

        if (!empty($updates)) {
            $user->update($updates);
        }

        $freshUser = $user->fresh() ?? $user;

        return $this->successResponse([
            'user' => AuthController::formatUserPayload($freshUser),
        ]);
    }

    /**
     * Update the authenticated user's preferred locale and theme settings.
     */
    public function updateSettings(UpdateProfileRequest $request): JsonResponse
    {
        return $this->update($request);
    }

    /**
     * Upload or replace the authenticated user's profile avatar image.
     */
    public function uploadAvatar(UploadProfileAvatarRequest $request): JsonResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        if ($guardResponse = $this->ensureAuthorizedProfileOwner($user)) {
            return $guardResponse;
        }

        $file = $request->file('avatar');
        $realPath = $file?->getRealPath();
        if ($realPath && is_readable($realPath)) {
            $headerBytes = (string) @file_get_contents($realPath, false, null, 0, 512);
            $lowerHeader = strtolower(ltrim($headerBytes));
            foreach (['<?php', '<?=', '<script', '<html', '<!doctype', '#!/'] as $forbiddenSig) {
                if (str_starts_with($lowerHeader, $forbiddenSig) || str_contains($lowerHeader, '<?php')) {
                    return $this->failResponse(
                        'ERR_VALIDATION',
                        'Uploaded file contains invalid script content.',
                        ['avatar' => ['The avatar must be a valid image file.']],
                        Response::HTTP_UNPROCESSABLE_ENTITY
                    );
                }
            }
        }
        $mime = strtolower((string) $file->getMimeType());
        $extMap = [
            'image/jpeg' => 'jpg',
            'image/jpg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
        ];
        $extension = $extMap[$mime] ?? strtolower($file->extension() ?: 'jpg');
        if (!in_array($extension, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true)) {
            $extension = 'jpg';
        }

        $folder = 'avatars';
        $filename = Str::uuid()->toString() . '.' . $extension;
        $path = "{$folder}/{$filename}";

        Storage::disk('public')->putFileAs($folder, $file, $filename);

        $previousAvatar = (string) ($user->avatar_url ?? '');
        $this->deletePreviousLocalAvatarIfOwned($previousAvatar);

        $relativeUrl = "/storage/{$path}";
        $url = url("storage/{$path}");

        $user->update([
            'avatar_url' => $url,
        ]);

        $freshUser = $user->fresh() ?? $user;

        return $this->successResponse([
            'url' => $url,
            'relative_url' => $relativeUrl,
            'filename' => $filename,
            'user' => AuthController::formatUserPayload($freshUser),
        ]);
    }

    /**
     * Verify the authenticated user is a verified, active account and not an unverified guest session.
     */
    private function ensureAuthorizedProfileOwner(?User $user): ?JsonResponse
    {
        if (!$user) {
            return $this->failResponse(
                'ERR_UNAUTHORIZED',
                'Authentication required.',
                [],
                Response::HTTP_UNAUTHORIZED
            );
        }

        $token = $user->currentAccessToken();
        if ($token instanceof PersonalAccessToken && $token->name === 'guest_session_token') {
            return $this->failResponse(
                'ERR_FORBIDDEN',
                'Guest checkout sessions cannot modify account profiles.',
                [],
                Response::HTTP_FORBIDDEN
            );
        }

        if ($user->status !== 'active' || $user->merged_into_user_id !== null || !$user->isVerified()) {
            return $this->failResponse(
                'ERR_FORBIDDEN',
                'Only active verified user accounts can modify their profile.',
                [],
                Response::HTTP_FORBIDDEN
            );
        }

        return null;
    }

    /**
     * Clean up a replaced local avatar file under storage/app/public/avatars without touching external URLs.
     */
    private function deletePreviousLocalAvatarIfOwned(string $previousAvatarUrl): void
    {
        if ($previousAvatarUrl === '') {
            return;
        }

        if (preg_match('#/storage/(avatars/[a-zA-Z0-9_\-]+\.(?:jpg|jpeg|png|webp|gif))$#i', $previousAvatarUrl, $matches)) {
            $oldDiskPath = $matches[1];
            if (Storage::disk('public')->exists($oldDiskPath)) {
                Storage::disk('public')->delete($oldDiskPath);
            }
        }
    }
}

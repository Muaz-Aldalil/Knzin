<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\NotificationPreference;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class NotificationPreferenceController extends ApiController
{
    /**
     * Default preference attributes for a newly initialized user record.
     *
     * @return array<string, mixed>
     */
    private function defaultAttributes(): array
    {
        return [
            'id' => (string) Str::uuid(),
            'course_announcements' => true,
            'course_updates' => true,
            'prize_draw_promotions' => true,
            'admin_broadcasts' => true,
            'course_announcements_in_app' => true,
            'course_announcements_email' => true,
            'course_updates_in_app' => true,
            'course_updates_email' => true,
            'prize_draw_promotions_in_app' => true,
            'prize_draw_promotions_email' => true,
            'admin_broadcasts_in_app' => true,
            'admin_broadcasts_email' => true,
            'unsubscribed_at' => null,
        ];
    }

    /**
     * Format preferences into canonical response payload.
     *
     * @return array<string, bool>
     */
    private function formatPreferences(NotificationPreference $pref): array
    {
        $courseAnnouncements = (bool) ($pref->course_announcements ?? true);
        $courseUpdates = (bool) ($pref->course_updates ?? true);
        $prizeDraws = (bool) ($pref->prize_draw_promotions ?? true);
        $adminBroadcasts = (bool) ($pref->admin_broadcasts ?? true);

        return [
            'course_announcements' => $courseAnnouncements,
            'course_updates' => $courseUpdates,
            'prize_draw_promotions' => $prizeDraws,
            'admin_broadcasts' => $adminBroadcasts,
            'course_announcements_in_app' => $courseAnnouncements && (bool) ($pref->course_announcements_in_app ?? true),
            'course_announcements_email' => $courseAnnouncements && (bool) ($pref->course_announcements_email ?? true),
            'course_updates_in_app' => $courseUpdates && (bool) ($pref->course_updates_in_app ?? true),
            'course_updates_email' => $courseUpdates && (bool) ($pref->course_updates_email ?? true),
            'prize_draw_promotions_in_app' => $prizeDraws && (bool) ($pref->prize_draw_promotions_in_app ?? true),
            'prize_draw_promotions_email' => $prizeDraws && (bool) ($pref->prize_draw_promotions_email ?? true),
            'admin_broadcasts_in_app' => $adminBroadcasts && (bool) ($pref->admin_broadcasts_in_app ?? true),
            'admin_broadcasts_email' => $adminBroadcasts && (bool) ($pref->admin_broadcasts_email ?? true),
            'is_unsubscribed_from_all' => $pref->unsubscribed_at !== null,
        ];
    }

    /**
     * Get authenticated user marketing notification preferences.
     */
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $pref = NotificationPreference::firstOrCreate(
            ['user_id' => $user->id],
            $this->defaultAttributes()
        );

        return $this->successResponse($this->formatPreferences($pref));
    }

    /**
     * Update authenticated user marketing notification preferences.
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'course_announcements' => 'sometimes|boolean',
            'course_updates' => 'sometimes|boolean',
            'prize_draw_promotions' => 'sometimes|boolean',
            'admin_broadcasts' => 'sometimes|boolean',
            'course_announcements_in_app' => 'sometimes|boolean',
            'course_announcements_email' => 'sometimes|boolean',
            'course_updates_in_app' => 'sometimes|boolean',
            'course_updates_email' => 'sometimes|boolean',
            'prize_draw_promotions_in_app' => 'sometimes|boolean',
            'prize_draw_promotions_email' => 'sometimes|boolean',
            'admin_broadcasts_in_app' => 'sometimes|boolean',
            'admin_broadcasts_email' => 'sometimes|boolean',
        ]);

        $pref = NotificationPreference::firstOrCreate(
            ['user_id' => $user->id],
            $this->defaultAttributes()
        );

        $pref->fill($validated);

        foreach (NotificationPreference::CATEGORIES as $cat) {
            $inAppKey = "{$cat}_in_app";
            $emailKey = "{$cat}_email";
            $hasChannelInput = array_key_exists($inAppKey, $validated) || array_key_exists($emailKey, $validated);

            if ($hasChannelInput) {
                $inAppVal = array_key_exists($inAppKey, $validated)
                    ? (bool) $validated[$inAppKey]
                    : (bool) ($pref->{$inAppKey} ?? true);
                $emailVal = array_key_exists($emailKey, $validated)
                    ? (bool) $validated[$emailKey]
                    : (bool) ($pref->{$emailKey} ?? true);

                $pref->{$inAppKey} = $inAppVal;
                $pref->{$emailKey} = $emailVal;
                $pref->{$cat} = $inAppVal || $emailVal;
            } elseif (array_key_exists($cat, $validated)) {
                $masterVal = (bool) $validated[$cat];
                $pref->{$cat} = $masterVal;
                $pref->{$inAppKey} = $masterVal;
                $pref->{$emailKey} = $masterVal;
            }
        }

        // If user re-enabled any category or channel, clear global unsubscribed_at
        foreach ($validated as $val) {
            if ($val === true) {
                $pref->unsubscribed_at = null;
                break;
            }
        }

        $pref->save();

        return $this->successResponse($this->formatPreferences($pref));
    }

    /**
     * Handle one-click signed email unsubscribe.
     */
    public function unsubscribe(Request $request): JsonResponse
    {
        if (!$request->hasValidSignature()) {
            return $this->failResponse(
                'ERR_INVALID_SIGNATURE',
                'Invalid or expired signature.',
                [],
                403
            );
        }

        $userId = $request->query('user');
        $user = User::find($userId);

        if (!$user) {
            return $this->failResponse('ERR_USER_NOT_FOUND', 'User not found.', [], 404);
        }

        $category = $request->query('category', 'all');

        $pref = NotificationPreference::firstOrCreate(
            ['user_id' => $user->id],
            $this->defaultAttributes()
        );

        if ($category === 'all') {
            $pref->update([
                'course_announcements' => false,
                'course_updates' => false,
                'prize_draw_promotions' => false,
                'admin_broadcasts' => false,
                'course_announcements_in_app' => false,
                'course_announcements_email' => false,
                'course_updates_in_app' => false,
                'course_updates_email' => false,
                'prize_draw_promotions_in_app' => false,
                'prize_draw_promotions_email' => false,
                'admin_broadcasts_in_app' => false,
                'admin_broadcasts_email' => false,
                'unsubscribed_at' => now(),
            ]);
        } elseif (in_array($category, NotificationPreference::CATEGORIES, true)) {
            $pref->update([
                $category => false,
                "{$category}_in_app" => false,
                "{$category}_email" => false,
            ]);
        }

        return $this->successResponse([
            'message' => 'Successfully unsubscribed from marketing communications.',
        ]);
    }
}

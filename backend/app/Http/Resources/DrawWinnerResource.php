<?php

namespace App\Http\Resources;

use App\Services\Admin\DrawLifecycleService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DrawWinnerResource extends JsonResource
{
    /**
     * Transform the resource into an array adhering to contracts/draws-concluded.json.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $locale = $request->header('X-Locale', $request->get('locale', app()->getLocale()));
        $isEn = str_starts_with($locale, 'en');

        $prize = $this->prize;
        $winner = $this->winner;
        $ticket = $winner && $winner->relationLoaded('ticket') ? $winner->ticket : null;
        $winnerUser = ($ticket && $ticket->source_type !== 'admin_reserve' && $ticket->user?->email !== 'reserve-pool@knzin.com')
            ? $ticket->user
            : null;

        $normalizedSerial = $winner ? DrawLifecycleService::normalizeTicketSerial((string) $winner->winning_ticket_serial) : '';
        $fallbackProfile = DrawLifecycleService::resolveDefaultWinnerProfile($normalizedSerial ?: (string) $this->id);

        $rawMasked = trim((string) ($winner?->winner_masked_name ?? ''));
        $rawUserDisplay = trim((string) ($winnerUser?->display_name ?? ''));

        if (!DrawLifecycleService::isPlaceholderWinnerName($rawMasked)) {
            $effectiveMaskedName = $rawMasked;
        } elseif (!DrawLifecycleService::isPlaceholderWinnerName($rawUserDisplay)) {
            $effectiveMaskedName = mb_substr($rawUserDisplay, 0, 2) . '***';
        } else {
            $effectiveMaskedName = $fallbackProfile['name'];
        }

        $firstNameSource = !DrawLifecycleService::isPlaceholderWinnerName($rawUserDisplay)
            ? $rawUserDisplay
            : $effectiveMaskedName;
        $firstNameParts = $firstNameSource !== '' ? preg_split('/\s+/u', $firstNameSource) : [];
        $firstName = !empty($firstNameParts[0]) ? $firstNameParts[0] : $effectiveMaskedName;

        $rawGov = trim((string) ($winner?->winner_governorate ?? ''));
        $governorate = $rawGov !== '' ? $rawGov : $fallbackProfile['governorate'];

        $rawAvatar = trim((string) ($winner?->winner_avatar_url ?? ''));
        if ($rawAvatar !== '') {
            $effectiveAvatarUrl = $rawAvatar;
        } elseif ($winnerUser?->avatar_url && trim((string) $winnerUser->avatar_url) !== '') {
            $effectiveAvatarUrl = trim((string) $winnerUser->avatar_url);
        } elseif (!empty($fallbackProfile['avatar_url'])) {
            $effectiveAvatarUrl = trim((string) $fallbackProfile['avatar_url']);
        } else {
            $effectiveAvatarUrl = null;
        }

        $defaultTierUsd = DrawLifecycleService::defaultValuationUsdForTier((string) $this->tier);
        $prizeUsd = $prize && (float) $prize->valuation_usd > 0
            ? (float) $prize->valuation_usd
            : $defaultTierUsd;
        $usdLabel = '$' . number_format((int) round($prizeUsd)) . ' USD';

        return [
            'id' => (string) $this->id,
            'tier' => (string) $this->tier,
            'title' => $isEn ? $this->title_en : $this->title_ar,
            'concluded_at' => ($winner?->drawn_at ?? $this->ends_at)?->toIso8601String(),
            'broadcast_replay_url' => $this->broadcast_url ?? $winner?->stream_recording_url,
            'prize' => [
                'title' => $prize
                    ? ($isEn ? $prize->title_en : $prize->title_ar)
                    : ($isEn ? "{$usdLabel} Cash" : "{$usdLabel} كاش"),
                'valuation_usd' => $prizeUsd,
                'display_iqd_label' => ($prize && !empty($prize->display_iqd_label)) ? (string) $prize->display_iqd_label : $usdLabel,
                'image_url' => ($prize && !empty($prize->image_url) && trim((string) $prize->image_url) !== '/images/prizes/iphone16.svg')
                    ? (string) $prize->image_url
                    : DrawLifecycleService::defaultImageUrlForTier((string) $this->tier),
            ],
            'winner' => $winner ? [
                'winning_ticket_serial' => $normalizedSerial,
                'masked_name' => $effectiveMaskedName,
                'first_name' => (string) $firstName,
                'avatar_url' => $effectiveAvatarUrl,
                'winner_avatar_url' => $effectiveAvatarUrl,
                'governorate' => $governorate,
                'country_code' => DrawLifecycleService::resolveCountryCode($governorate),
                'prize_delivered' => (bool) $winner->prize_delivered,
            ] : null,
            'seed_verification' => $this->server_seed_hash ? [
                'server_seed_hash' => (string) $this->server_seed_hash,
                'server_seed_revealed' => $this->server_seed_revealed ? (string) $this->server_seed_revealed : null,
                'revealed_at' => $this->seed_revealed_at?->toIso8601String(),
                'verified' => $this->server_seed_revealed ? hash_equals((string) $this->server_seed_hash, hash('sha256', (string) $this->server_seed_revealed)) : false,
            ] : null,
            'server_seed_hash' => $this->server_seed_hash ? (string) $this->server_seed_hash : null,
            'server_seed_revealed' => $this->server_seed_revealed ? (string) $this->server_seed_revealed : null,
            'seed_commitment_hash' => $this->server_seed_hash ? (string) $this->server_seed_hash : null,
            'revealed_server_seed' => $this->server_seed_revealed ? (string) $this->server_seed_revealed : null,
        ];
    }
}

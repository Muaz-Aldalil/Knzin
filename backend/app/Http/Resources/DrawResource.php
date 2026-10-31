<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DrawResource extends JsonResource
{
    /**
     * Transform the resource into an array adhering to contracts/draws-active.json.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $locale = $request->header('X-Locale', $request->get('locale', app()->getLocale()));
        $isEn = str_starts_with($locale, 'en');

        $effectiveStatus = $this->computeEffectiveStatus();

        // High-trust badge label — live_broadcast draws render no text badge (product decision 2026-10-29);
        // do not substitute another claim, so the resource keeps the key present with a null value.
        $badgeLabel = $this->execution_type === 'live_broadcast'
            ? null
            : ($isEn ? 'Officially Scheduled & Guaranteed' : 'سحب مضمون ومجدول رسمياً');

        $prize = $this->prize;
        $valuationUsd = (float) ($prize?->valuation_usd ?? 0);
        $tierStr = strtolower((string) $this->tier);

        if ($tierStr === 'monthly' || $valuationUsd >= 50000) {
            $ribbonShape = 'u_extended_gold';
            $themeColor = 'amber';
            $displayPoolSize = max(120000, (int) $this->total_eligible_tickets);
        } elseif ($tierStr === 'weekly' || ($valuationUsd >= 10000 && $valuationUsd < 50000)) {
            $ribbonShape = 'u_curved_green';
            $themeColor = 'emerald';
            $displayPoolSize = max(4000, (int) $this->total_eligible_tickets);
        } else {
            $ribbonShape = 'straight_blue';
            $themeColor = 'blue';
            $displayPoolSize = max(500, (int) $this->total_eligible_tickets);
        }

        $winner = $this->relationLoaded('winner') ? $this->winner : null;
        $exposeTargetSerial = $effectiveStatus === 'completed';
        $concludedAt = $this->seed_revealed_at ?? ($exposeTargetSerial ? $winner?->drawn_at : null);
        $disappearsAt = $concludedAt ? $concludedAt->copy()->addMinutes(5) : null;

        $defaultImage = match ($tierStr) {
            'monthly' => 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?auto=format&fit=crop&q=80&w=1200',
            'weekly' => 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&q=80&w=800',
            'hourly' => '/images/prizes/iphone16.svg',
            default => 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?auto=format&fit=crop&q=80&w=800',
        };
        $rawLabel = trim((string) ($prize?->display_iqd_label ?? ''));
        $usdFormatted = '$' . number_format((int) round($valuationUsd)) . ' USD';
        $displayUsdLabel = ($rawLabel === '' || str_contains($rawLabel, 'د.ع') || stripos($rawLabel, 'IQD') !== false)
            ? $usdFormatted
            : $rawLabel;
        $imageUrl = trim((string) ($prize?->image_url ?? '')) !== ''
            ? (string) $prize->image_url
            : $defaultImage;

        return [
            'id' => (string) $this->id,
            'tier' => (string) $this->tier,
            'execution_type' => (string) $this->execution_type,
            'title' => $isEn ? $this->title_en : $this->title_ar,
            'status' => $effectiveStatus,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'concluded_at' => $concludedAt?->toIso8601String(),
            'disappears_at' => $disappearsAt?->toIso8601String(),
            'winner_summary' => ($exposeTargetSerial && $winner) ? [
                'winning_ticket_serial' => (string) $winner->winning_ticket_serial,
                'masked_name' => (string) $winner->winner_masked_name,
            ] : null,
            'badge_label' => $badgeLabel,
            'broadcast_url' => $this->broadcast_url,
            'total_eligible_tickets' => (int) $this->total_eligible_tickets,
            'track_config' => [
                'ribbon_shape' => $ribbonShape,
                'theme_color' => $themeColor,
                'display_pool_size' => $displayPoolSize,
                'pointer_target_serial' => ($exposeTargetSerial && $winner?->winning_ticket_serial)
                    ? (string) $winner->winning_ticket_serial
                    : null,
            ],
            'prize' => $prize ? [
                'title' => $isEn ? $prize->title_en : $prize->title_ar,
                'description' => $isEn ? $prize->description_en : $prize->description_ar,
                'category' => (string) $prize->category,
                'valuation_usd' => (float) $prize->valuation_usd,
                'display_iqd_label' => $displayUsdLabel,
                'image_url' => $imageUrl,
            ] : null,
            'seed_commitment' => $this->server_seed_hash ? [
                'server_seed_hash' => (string) $this->server_seed_hash,
                'committed_at' => $this->seed_committed_at?->toIso8601String(),
            ] : null,
            'server_seed_hash' => $this->server_seed_hash ? (string) $this->server_seed_hash : null,
            'seed_commitment_hash' => $this->server_seed_hash ? (string) $this->server_seed_hash : null,
        ];
    }
}

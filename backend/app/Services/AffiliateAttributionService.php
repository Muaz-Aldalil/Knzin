<?php

namespace App\Services;

use App\Models\AffiliateProfile;
use App\Models\Order;
use App\Models\ReferralAttribution;
use App\Models\User;

class AffiliateAttributionService
{
    /**
     * Resolve a referral code (learner_code or vanity slug) to an active referrer User and metadata.
     */
    public function resolveReferralCode(string $codeOrSlug): ?array
    {
        $normalized = trim($codeOrSlug);
        if (empty($normalized)) {
            return null;
        }

        // 1. Try finding by learner_code directly on users table (case-insensitive)
        $user = User::where('learner_code', $normalized)
            ->orWhere('learner_code', strtoupper($normalized))
            ->first();
        if ($user && $user->status === 'deactivated' && $user->merged_into_user_id) {
            $user = User::where('id', $user->merged_into_user_id)->where('status', 'active')->first();
        } elseif ($user && $user->status !== 'active') {
            $user = null;
        }

        // 2. If not found, try finding via custom_slug on affiliate_profiles (case-insensitive)
        if ($user === null) {
            $profile = AffiliateProfile::where(function ($q) use ($normalized) {
                $q->where('custom_slug', $normalized)
                  ->orWhere('custom_slug', strtolower($normalized));
            })
                ->where('status', 'active')
                ->with('user')
                ->first();

            if ($profile !== null && $profile->user !== null) {
                $candidate = $profile->user;
                if ($candidate->status === 'deactivated' && $candidate->merged_into_user_id) {
                    $candidate = User::where('id', $candidate->merged_into_user_id)->where('status', 'active')->first();
                }
                if ($candidate && $candidate->status === 'active') {
                    $user = $candidate;
                }
            }
        }

        if ($user === null) {
            return null;
        }

        $effectiveRateBps = (int) ($user->custom_commission_rate_bps
            ?? app(\App\Services\PlatformSettingsService::class)->get('affiliate.commission_rate_bps', 4000));

        return [
            'valid' => true,
            'referrer_id' => $user->id,
            'referral_code' => $user->learner_code,
            'commission_rate_bps' => $effectiveRateBps,
            'referrer' => [
                'display_name' => $user->display_name ?? 'KNZiN Member',
                'avatar_url' => $user->avatar_url,
                'is_verified_creator' => $user->isVerified(),
            ],
            'incentives' => [
                'buyer_promotional_tickets_part' => 1,
                'buyer_promotional_tickets_bundle' => 12,
                'buyer_surcharge' => false,
                'notice_ar' => 'ستحصل على جميع مميزات الدورة وتذاكر السحب المرفقة كاملة دون أي نقصان.',
            ],
        ];
    }

    /**
     * Check if the referral constitutes a self-referral exploit attempt.
     */
    public function isSelfReferral(User|string $referrer, ?string $buyerUserId, ?string $buyerEmail): bool
    {
        $referrerUser = is_string($referrer) ? User::find($referrer) : $referrer;
        if ($referrerUser === null) {
            return false;
        }

        // Check matching User IDs
        if (!empty($buyerUserId) && $referrerUser->id === $buyerUserId) {
            return true;
        }

        // Check matching normalized emails
        if (!empty($buyerEmail) && !empty($referrerUser->email)) {
            $normalizedReferrerEmail = strtolower(trim($referrerUser->email));
            $normalizedBuyerEmail = strtolower(trim($buyerEmail));
            if ($normalizedReferrerEmail === $normalizedBuyerEmail) {
                return true;
            }
        }

        return false;
    }

    /**
     * Resolve a buyer's permanently locked referrer (following merged accounts if deactivated).
     * Never returns the buyer themselves (anti-self-referral invariant).
     */
    public function resolveLockedReferrerForBuyer(?User $buyer): ?User
    {
        if ($buyer === null || empty($buyer->referred_by_user_id)) {
            return null;
        }

        $referrer = User::find($buyer->referred_by_user_id);
        if ($referrer && $referrer->status === 'deactivated' && !empty($referrer->merged_into_user_id)) {
            $referrer = User::where('id', $referrer->merged_into_user_id)
                ->where('status', 'active')
                ->first();
        } elseif ($referrer && $referrer->status !== 'active') {
            $referrer = null;
        }

        if ($referrer === null) {
            return null;
        }

        if ($this->isSelfReferral($referrer, $buyer->id, $buyer->email)) {
            return null;
        }

        return $referrer;
    }

    /**
     * Record referral attribution server-side against an authoritative order.
     * Enforces First-Click Permanent Lock (DEC-030): if the buyer already has a permanently
     * locked referrer on users.referred_by_user_id, that referrer always wins regardless of
     * any newer referral code passed in the request/cookie.
     */
    public function recordAttribution(
        Order $order,
        ?string $codeOrSlug = null,
        ?string $campaignTag = null,
        ?string $ip = null,
        ?string $userAgent = null
    ): ?ReferralAttribution {
        $buyerUser = $order->user ?? User::find($order->user_id);
        $buyerEmail = $buyerUser?->email;

        // 1. Authoritative First-Click Permanent Account Lock takes absolute priority
        $lockedReferrer = $this->resolveLockedReferrerForBuyer($buyerUser);
        if ($lockedReferrer !== null) {
            $referrer = $lockedReferrer;
            $resolvedReferralCode = $lockedReferrer->learner_code ?: trim((string) $codeOrSlug);
        } else {
            $normalizedCode = trim((string) $codeOrSlug);
            if ($normalizedCode === '') {
                return null;
            }

            $resolved = $this->resolveReferralCode($normalizedCode);
            if ($resolved === null) {
                return null;
            }

            $referrer = User::find($resolved['referrer_id']);
            if ($referrer === null) {
                return null;
            }

            // Anti-self-referral check
            if ($this->isSelfReferral($referrer, $order->user_id, $buyerEmail)) {
                return null;
            }

            $resolvedReferralCode = $resolved['referral_code'];
        }

        $salt = (string) config('app.key', 'knzin-affiliate-salt');
        $ipHash = $ip ? hash('sha256', $ip . $salt) : null;
        $uaHash = $userAgent ? hash('sha256', $userAgent . $salt) : null;

        // Resolve immutable locked commission rate:
        // 1. Buyer's permanently locked rate from initial attribution/signup (if same referrer or merged target)
        // 2. Referrer's custom rate (e.g., Influencer/Partner locked rate)
        // 3. Current platform default rate (4000 bps = 40%)
        $lockedBuyerRate = ($buyerUser && $lockedReferrer !== null && $buyerUser->locked_commission_rate_bps !== null)
            ? (int) $buyerUser->locked_commission_rate_bps
            : null;

        $commissionRateBps = (int) ($lockedBuyerRate
            ?? $referrer->custom_commission_rate_bps
            ?? app(\App\Services\PlatformSettingsService::class)->get('affiliate.commission_rate_bps', 4000));

        return ReferralAttribution::create([
            'order_id' => $order->id,
            'referrer_user_id' => $referrer->id,
            'buyer_user_id' => $order->user_id,
            'referral_code' => $resolvedReferralCode,
            'campaign_tag' => $campaignTag,
            'commission_rate_bps' => $commissionRateBps,
            'attribution_type' => 'cookie',
            'ip_hash' => $ipHash,
            'user_agent_hash' => $uaHash,
        ]);
    }

    /**
     * Permanently bind referrer and lock the commission rate on the referred buyer account
     * so future purchases (even 1, 2, or 3+ years later) preserve the exact rate at attribution time.
     */
    public function lockReferralOnUser(User $buyer, User|string $referrer, ?int $explicitRateBps = null): void
    {
        $referrerUser = is_string($referrer) ? User::find($referrer) : $referrer;
        if (!$referrerUser || $this->isSelfReferral($referrerUser, $buyer->id, $buyer->email)) {
            return;
        }

        $updates = [];
        if (empty($buyer->referred_by_user_id)) {
            $updates['referred_by_user_id'] = $referrerUser->id;
        }

        if ($buyer->locked_commission_rate_bps === null && ($buyer->referred_by_user_id === null || $buyer->referred_by_user_id === $referrerUser->id)) {
            $updates['locked_commission_rate_bps'] = $explicitRateBps
                ?? (int) ($referrerUser->custom_commission_rate_bps
                    ?? app(\App\Services\PlatformSettingsService::class)->get('affiliate.commission_rate_bps', 4000));
        }

        if (!empty($updates)) {
            $buyer->update($updates);
        }
    }
}

<?php

declare(strict_types=1);

namespace App\Services\Admin;

use App\Models\AffiliateLedgerEntry;
use App\Models\Draw;
use App\Models\PromotionalAward;
use App\Models\User;
use App\Notifications\PromotionalAwardGrantedNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PromotionalAwardService
{
    public function __construct(
        private readonly AdminAuditWriter $auditWriter = new AdminAuditWriter()
    ) {
    }

    /**
     * Grant a promotional award to an eligible user with full administrative provenance
     * and atomically credit their withdrawable cash wallet when valuation_usd_cents > 0.
     */
    public function grant(array $data, User $actor, ?AdminAuditContext $auditContext = null): PromotionalAward
    {
        $recipient = $this->resolveRecipient($data['recipient_user_id']);

        $drawId = null;
        if (!empty($data['draw_id'])) {
            $draw = Draw::find($data['draw_id']);
            if (!$draw) {
                throw ValidationException::withMessages([
                    'draw_id' => ['Referenced draw not found.'],
                ]);
            }
            $drawId = $draw->id;
        }

        return DB::transaction(function () use ($recipient, $drawId, $data, $actor, $auditContext) {
            $award = PromotionalAward::create([
                'recipient_user_id' => $recipient->id,
                'draw_id' => $drawId,
                'award_title' => $data['award_title'],
                'award_details' => $data['award_details'] ?? null,
                'valuation_usd_cents' => isset($data['valuation_usd_cents']) ? (int) $data['valuation_usd_cents'] : null,
                'reason' => $data['reason'],
                'awarded_by_admin_id' => $actor->id,
                'created_at' => now(),
            ]);

            $this->creditAwardToWalletLedger($award);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'award.granted',
                    targetType: 'promotional_award',
                    targetId: (string) $award->id,
                    beforeState: null,
                    afterState: [
                        'recipient_user_id' => $recipient->id,
                        'draw_id' => $drawId,
                        'award_title' => $award->award_title,
                        'valuation_usd_cents' => $award->valuation_usd_cents,
                    ]
                );
            }

            DB::afterCommit(function () use ($recipient, $award) {
                if ($recipient->status === 'active') {
                    try {
                        $recipient->notify(new PromotionalAwardGrantedNotification($award));
                    } catch (\Throwable $e) {
                        \Illuminate\Support\Facades\Log::warning('PromotionalAwardGrantedNotification mail delivery failed; persisting in-app notification', [
                            'award_id' => $award->id,
                            'recipient_id' => $recipient->id,
                            'error' => $e->getMessage(),
                        ]);
                        try {
                            $recipient->notifyNow(new PromotionalAwardGrantedNotification($award), ['database']);
                        } catch (\Throwable $inner) {
                            // Ignore if database notification already exists
                        }
                    }
                }
            });

            return $award;
        });
    }

    /**
     * Idempotently ensure all promotional awards with valuation_usd_cents > 0 for a user
     * are credited into affiliate_ledger_entries so existing prizes appear in the user's wallet.
     */
    public function syncUserPromotionalAwardsToLedger(string $userId): int
    {
        $awards = PromotionalAward::where('recipient_user_id', $userId)
            ->whereNotNull('valuation_usd_cents')
            ->where('valuation_usd_cents', '>', 0)
            ->orderBy('id', 'asc')
            ->get();

        if ($awards->isEmpty()) {
            return 0;
        }

        $syncedCount = 0;
        foreach ($awards as $award) {
            if ($this->creditAwardToWalletLedger($award)) {
                $syncedCount++;
            }
        }

        return $syncedCount;
    }

    /**
     * Credit a single PromotionalAward into affiliate_ledger_entries if not already credited.
     */
    private function creditAwardToWalletLedger(PromotionalAward $award): bool
    {
        $cents = (int) ($award->valuation_usd_cents ?? 0);
        if ($cents <= 0) {
            return false;
        }

        $idempotencyKey = "promotional_award_{$award->id}";
        if (AffiliateLedgerEntry::where('idempotency_key', $idempotencyKey)->exists()) {
            return false;
        }

        try {
            AffiliateLedgerEntry::create([
                'user_id' => $award->recipient_user_id,
                'order_id' => null,
                'payout_id' => null,
                'entry_type' => 'promotional_award_credit',
                'amount_cents' => $cents,
                'currency' => 'USD',
                'status' => 'available',
                'funding_source' => 'marketing_pool',
                'metadata' => [
                    'award_id' => (string) $award->id,
                    'draw_id' => $award->draw_id,
                    'award_title' => (string) $award->award_title,
                    'award_details' => $award->award_details,
                    'reason' => (string) $award->reason,
                ],
                'matures_at' => null,
                'idempotency_key' => $idempotencyKey,
            ]);
            return true;
        } catch (\Throwable $e) {
            // Duplicate key under concurrent sync is safe to ignore
            return false;
        }
    }

    private function resolveRecipient(string $identifier): User
    {
        if (preg_match('/^[0-9a-fA-F-]{36}$/', $identifier)) {
            $user = User::find($identifier);
            if ($user) {
                $this->assertRecipientEligible($user);
                return $user;
            }
        }

        $byCode = User::where('learner_code', $identifier)->first();
        if ($byCode) {
            $this->assertRecipientEligible($byCode);
            return $byCode;
        }

        throw ValidationException::withMessages([
            'recipient_user_id' => ['Recipient user not found.'],
        ]);
    }

    private function assertRecipientEligible(User $user): void
    {
        if ($user->status !== 'active') {
            throw ValidationException::withMessages([
                'recipient_user_id' => ['Recipient user account is not active.'],
            ]);
        }

        if ($user->merged_into_user_id !== null) {
            throw ValidationException::withMessages([
                'recipient_user_id' => ['Merged user accounts cannot receive awards.'],
            ]);
        }
    }
}

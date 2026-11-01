<?php

declare(strict_types=1);

namespace App\Services;

use App\Exceptions\InsufficientAvailableBalanceException;
use App\Exceptions\PayoutStateConflictException;
use App\Exceptions\PayoutThresholdUnmetException;
use App\Models\AffiliateLedgerEntry;
use App\Models\AffiliatePayout;
use App\Models\User;
use App\Notifications\AffiliatePayoutStatusNotification;
use App\Services\Admin\AdminAuditContext;
use App\Services\Admin\AdminAuditWriter;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Uuid;

class AffiliatePayoutService
{
    public function __construct(
        protected PlatformSettingsService $settingsService,
        protected ?AdminAuditWriter $auditWriter = null
    ) {
        $this->auditWriter = $auditWriter ?? app(AdminAuditWriter::class);
    }

    /**
     * Calculate current mature available balance in integer cents.
     */
    public function calculateAvailableBalance(string $userId): int
    {
        $sum = AffiliateLedgerEntry::where('user_id', $userId)
            ->matureAvailable()
            ->sum('amount_cents');

        return max(0, (int) $sum);
    }

    /**
     * Calculate current pending maturation/KYC balance in integer cents.
     */
    public function calculatePendingBalance(string $userId): int
    {
        $sum = AffiliateLedgerEntry::where('user_id', $userId)
            ->pendingHold()
            ->whereIn('entry_type', ['sales_commission', 'co_prize_credit', 'promotional_award_credit'])
            ->sum('amount_cents');

        return max(0, (int) $sum);
    }

    /**
     * Calculate lifetime earned commissions, co-prizes, and promotional cash awards in integer cents without sweeping.
     */
    public function calculateLifetimeEarned(string $userId): int
    {
        $sum = AffiliateLedgerEntry::where('user_id', $userId)
            ->whereIn('entry_type', ['sales_commission', 'co_prize_credit', 'promotional_award_credit'])
            ->sum('amount_cents');

        return max(0, (int) $sum);
    }

    /**
     * Resolve effective minimum withdrawal threshold in integer cents for a user.
     * Cash prizes / promotional awards (promotional_award_credit or co_prize_credit) are eligible
     * for withdrawal starting from $1.00 USD (100 cents), waiving the $15.00 sales commission threshold.
     */
    public function resolveEffectiveMinimumPayoutCents(string $userId): int
    {
        $configuredThresholdCents = (int) $this->settingsService->get('affiliate.payout_min_cents', 1500);

        $hasCashPrizeCredit = AffiliateLedgerEntry::where('user_id', $userId)
            ->whereIn('entry_type', ['promotional_award_credit', 'co_prize_credit'])
            ->where('amount_cents', '>', 0)
            ->exists();

        if ($hasCashPrizeCredit) {
            return min(100, max(1, $configuredThresholdCents));
        }

        return $configuredThresholdCents;
    }

    /**
     * Calculate net ledger balance across all entries in integer cents.
     */
    public function calculateLedgerNet(string $userId): int
    {
        return (int) AffiliateLedgerEntry::where('user_id', $userId)->sum('amount_cents');
    }

    /**
     * Resolve all learner/partner wallet ledger metrics in a single indexed aggregate query.
     *
     * @return array{
     *     available_cents: int,
     *     pending_cents: int,
     *     lifetime_earned_cents: int,
     *     total_withdrawn_cents: int,
     *     minimum_payout_cents: int
     * }
     */
    public function getConsolidatedWalletBalances(string $userId): array
    {
        $now = now();
        $row = AffiliateLedgerEntry::where('user_id', $userId)
            ->selectRaw("
                COALESCE(SUM(CASE
                    WHEN (
                        entry_type IN ('sales_commission', 'co_prize_credit', 'promotional_award_credit', 'reversal_credit')
                        AND (
                            status IN ('available', 'cleared')
                            OR (status = 'pending' AND matures_at IS NOT NULL AND matures_at <= ?)
                        )
                    ) OR (
                        entry_type IN ('payout_debit', 'reversal_debit')
                        AND status != 'cancelled'
                    )
                    THEN amount_cents
                    ELSE 0
                END), 0) AS available_sum,
                COALESCE(SUM(CASE
                    WHEN status = 'pending'
                        AND (matures_at IS NULL OR matures_at > ?)
                        AND entry_type IN ('sales_commission', 'co_prize_credit', 'promotional_award_credit')
                    THEN amount_cents
                    ELSE 0
                END), 0) AS pending_sum,
                COALESCE(SUM(CASE
                    WHEN entry_type IN ('sales_commission', 'co_prize_credit', 'promotional_award_credit')
                    THEN amount_cents
                    ELSE 0
                END), 0) AS lifetime_earned_sum,
                COALESCE(SUM(CASE
                    WHEN entry_type = 'payout_debit' AND status IN ('cleared', 'available')
                    THEN amount_cents
                    ELSE 0
                END), 0) AS total_withdrawn_sum,
                COALESCE(MAX(CASE
                    WHEN entry_type IN ('promotional_award_credit', 'co_prize_credit') AND amount_cents > 0
                    THEN 1
                    ELSE 0
                END), 0) AS has_cash_prize_credit
            ", [$now, $now])
            ->first();

        $configuredThresholdCents = (int) $this->settingsService->get('affiliate.payout_min_cents', 1500);
        $hasCashPrizeCredit = ((int) ($row->has_cash_prize_credit ?? 0)) > 0;
        $minimumPayoutCents = $hasCashPrizeCredit
            ? min(100, max(1, $configuredThresholdCents))
            : $configuredThresholdCents;

        return [
            'available_cents' => max(0, (int) ($row->available_sum ?? 0)),
            'pending_cents' => max(0, (int) ($row->pending_sum ?? 0)),
            'lifetime_earned_cents' => max(0, (int) ($row->lifetime_earned_sum ?? 0)),
            'total_withdrawn_cents' => abs((int) ($row->total_withdrawn_sum ?? 0)),
            'minimum_payout_cents' => $minimumPayoutCents,
        ];
    }

    /**
     * Request a payout withdrawal with atomic balance locking and dynamic threshold snapshotting.
     *
     * @throws PayoutThresholdUnmetException
     * @throws InsufficientAvailableBalanceException
     */
    public function requestPayout(
        User $user,
        int $amountCents,
        string $payoutMethod,
        array $recipientDetails
    ): AffiliatePayout {
        return DB::transaction(function () use ($user, $amountCents, $payoutMethod, $recipientDetails) {
            // 1. Lock user row to serialize concurrent payout requests and prevent double-spending
            User::where('id', $user->id)->lockForUpdate()->first();

            // 1b. Ensure any granted promotional cash awards are synced into the wallet ledger
            app(\App\Services\Admin\PromotionalAwardService::class)->syncUserPromotionalAwardsToLedger($user->id);

            // 2. Compute live available and pending balances
            $availableCents = $this->calculateAvailableBalance($user->id);
            $pendingCents = $this->calculatePendingBalance($user->id);

            // 3. Resolve current active threshold (waived to $1.00 for promotional cash prize winners)
            $activeThresholdCents = $this->resolveEffectiveMinimumPayoutCents($user->id);

            // 4. Invariant: Available balance must meet or exceed the active threshold
            if ($availableCents < $activeThresholdCents) {
                throw new PayoutThresholdUnmetException(
                    requestedAmountCents: $amountCents,
                    minimumThresholdCents: $activeThresholdCents,
                    availableBalanceCents: $availableCents
                );
            }

            // 5. Invariant: Requested amount must be positive and not exceed available balance
            if ($amountCents <= 0 || $amountCents > $availableCents) {
                throw new InsufficientAvailableBalanceException(
                    requestedAmountCents: $amountCents,
                    availableBalanceCents: $availableCents,
                    pendingBalanceCents: $pendingCents
                );
            }

            // 6. Generate unique payout reference number
            $payoutNumber = 'KNZ-PAY-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));

            // 7. Calculate IQD equivalent using integer math (configurable via platform settings, default 1310 IQD per USD)
            $iqdRate = (int) $this->settingsService->get('platform.iqd_exchange_rate', 1310);
            $amountIqd = intdiv($amountCents * $iqdRate, 100);

            // 8. Create immutable AffiliatePayout record with snapshotted threshold
            $payout = AffiliatePayout::create([
                'payout_number' => $payoutNumber,
                'user_id' => $user->id,
                'amount_cents' => $amountCents,
                'threshold_cents_at_request' => $activeThresholdCents,
                'amount_iqd' => $amountIqd,
                'payout_method' => $payoutMethod,
                'recipient_details' => $recipientDetails,
                'status' => 'requested',
            ]);

            // 9. Debit ledger atomically with negative amount
            AffiliateLedgerEntry::create([
                'user_id' => $user->id,
                'payout_id' => $payout->id,
                'entry_type' => 'payout_debit',
                'amount_cents' => -$amountCents,
                'currency' => 'USD',
                'status' => 'available',
                'idempotency_key' => "payout_debit_{$payout->payout_number}",
            ]);

            // 10. Notify authorized finance/platform admins in Admin Notification Center (scope=admin, category=admin_ops) + Email
            DB::afterCommit(function () use ($payout) {
                $payoutWithUser = $payout->loadMissing('user');
                $adminRecipients = User::query()
                    ->where('status', 'active')
                    ->where(function ($outer) {
                        $outer->where('email', User::PROTECTED_OWNER_EMAIL)
                            ->orWhereHas('capabilities', function ($query) {
                                $query->where('status', 'active')
                                    ->whereIn('capability', [
                                        \App\Support\AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
                                        \App\Support\AdminCapabilities::SETTLE_AFFILIATE_PAYOUT,
                                    ]);
                            });
                    })
                    ->get();

                foreach ($adminRecipients as $admin) {
                    $notifId = Uuid::uuid5(
                        Uuid::NAMESPACE_OID,
                        "affiliate_payout:{$payoutWithUser->id}:requested_admin:{$admin->id}"
                    )->toString();

                    if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                        $notification = new AffiliatePayoutStatusNotification(
                            $payoutWithUser,
                            'requested_admin',
                            null,
                            (string) $admin->id
                        );
                        try {
                            $admin->notify($notification);
                        } catch (\Throwable $e) {
                            \Illuminate\Support\Facades\Log::warning('AffiliatePayoutStatusNotification mail delivery failed; persisting in-app notification', [
                                'payout_id' => $payoutWithUser->id,
                                'admin_id' => $admin->id,
                                'error' => $e->getMessage(),
                            ]);
                            try {
                                if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                                    $admin->notifyNow($notification, ['database']);
                                }
                            } catch (\Throwable $inner) {
                                // Ignore secondary failure so user withdrawal submission always succeeds
                            }
                        }
                    }
                }
            });

            return $payout;
        });
    }

    /**
     * Settle an accepted payout request into completed status with admin reference, receipt evidence, and audit.
     */
    public function settlePayout(
        AffiliatePayout $payout,
        string $adminReferenceNumber,
        ?string $adminId = null,
        ?string $adminNotes = null,
        ?string $receiptPath = null,
        ?string $receiptSha256 = null,
        ?AdminAuditContext $auditContext = null,
        bool $suppressNotification = false
    ): AffiliatePayout {
        return DB::transaction(function () use (
            $payout,
            $adminReferenceNumber,
            $adminId,
            $adminNotes,
            $receiptPath,
            $receiptSha256,
            $auditContext,
            $suppressNotification
        ) {
            $locked = AffiliatePayout::where('id', $payout->id)->lockForUpdate()->firstOrFail();

            // Anti-self-settlement guard
            if ($adminId && $locked->user_id === $adminId) {
                $isAr = \App\Http\Middleware\SetApiLocale::isArabic(request());
                abort(response()->json([
                    'status' => 'fail',
                    'code' => 'ERR_SELF_SETTLEMENT_FORBIDDEN',
                    'message' => $isAr
                        ? 'لا يمكن للمشرف تسوية طلبات السحب الخاصة بحسابه الشخصي.'
                        : 'Administrators cannot settle their own payouts.',
                ], 403));
            }

            if ($locked->status === 'completed') {
                if ($locked->admin_reference_number === $adminReferenceNumber) {
                    return $locked; // Idempotent replay
                }
                throw new PayoutStateConflictException(
                    "Payout has already been settled with reference '{$locked->admin_reference_number}'."
                );
            }

            if ($locked->status === 'rejected') {
                throw new PayoutStateConflictException('Cannot settle an already rejected payout.');
            }

            if (!in_array($locked->status, ['requested', 'processing'], true)) {
                throw new PayoutStateConflictException("Invalid payout status for settlement: '{$locked->status}'.");
            }

            $beforeStatus = $locked->status;
            $ok = $locked->markCompleted($adminReferenceNumber, $adminId, $adminNotes, $receiptPath, $receiptSha256);
            if (!$ok) {
                throw new PayoutStateConflictException('Failed to transition payout to completed.');
            }

            // Transition debit entry to cleared (exactly 1 row)
            $rowsUpdated = AffiliateLedgerEntry::where('payout_id', $locked->id)
                ->where('entry_type', 'payout_debit')
                ->where('status', 'available')
                ->update(['status' => 'cleared']);

            if ($rowsUpdated !== 1) {
                throw new PayoutStateConflictException(
                    "Integrity violation: expected exactly 1 available payout_debit row, updated {$rowsUpdated}."
                );
            }

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'payout.settled',
                    targetType: 'payout',
                    targetId: $locked->payout_number,
                    outcome: 'success',
                    beforeState: ['status' => $beforeStatus],
                    afterState: [
                        'status' => 'completed',
                        'admin_reference_number' => $adminReferenceNumber,
                        'receipt_sha256' => $receiptSha256,
                    ]
                );
            }

            $freshPayout = $locked->fresh();

            if (!$suppressNotification) {
                DB::afterCommit(function () use ($freshPayout) {
                    $recipient = $freshPayout->user ?: User::find($freshPayout->user_id);
                    if (!$recipient) {
                        return;
                    }
                    $notifId = Uuid::uuid5(
                        Uuid::NAMESPACE_OID,
                        "affiliate_payout:{$freshPayout->id}:settled"
                    )->toString();

                    if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                        $recipient->notify(new AffiliatePayoutStatusNotification($freshPayout, 'settled'));
                    }
                });
            }

            return $freshPayout;
        });
    }

    /**
     * Reject an accepted payout and issue a compensating reversal credit without modifying history.
     */
    public function rejectPayout(
        AffiliatePayout $payout,
        string $reason,
        ?string $adminId = null,
        ?AdminAuditContext $auditContext = null
    ): AffiliatePayout {
        return DB::transaction(function () use ($payout, $reason, $adminId, $auditContext) {
            $locked = AffiliatePayout::where('id', $payout->id)->lockForUpdate()->firstOrFail();

            // Anti-self-settlement guard
            if ($adminId && $locked->user_id === $adminId) {
                $isAr = \App\Http\Middleware\SetApiLocale::isArabic(request());
                abort(response()->json([
                    'status' => 'fail',
                    'code' => 'ERR_SELF_SETTLEMENT_FORBIDDEN',
                    'message' => $isAr
                        ? 'لا يمكن للمشرف رفض طلبات السحب الخاصة بحسابه الشخصي.'
                        : 'Administrators cannot reject their own payouts.',
                ], 403));
            }

            if ($locked->status === 'rejected') {
                return $locked; // Idempotent replay
            }

            if ($locked->status === 'completed') {
                throw new PayoutStateConflictException('Cannot reject an already completed payout.');
            }

            if (!in_array($locked->status, ['requested', 'processing'], true)) {
                throw new PayoutStateConflictException("Invalid payout status for rejection: '{$locked->status}'.");
            }

            $beforeStatus = $locked->status;
            $ok = $locked->markRejected($reason, $adminId);
            if (!$ok) {
                throw new PayoutStateConflictException('Failed to transition payout to rejected.');
            }

            // Append compensating reversal credit entry (positive amount to restore balance)
            AffiliateLedgerEntry::create([
                'user_id' => $locked->user_id,
                'payout_id' => $locked->id,
                'entry_type' => 'reversal_credit',
                'amount_cents' => $locked->amount_cents,
                'currency' => 'USD',
                'status' => 'available',
                'idempotency_key' => "payout_reversal_{$locked->payout_number}",
            ]);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'payout.rejected',
                    targetType: 'payout',
                    targetId: $locked->payout_number,
                    outcome: 'success',
                    reasonCode: 'administrative_rejection',
                    justification: $reason,
                    beforeState: ['status' => $beforeStatus],
                    afterState: [
                        'status' => 'rejected',
                        'rejection_reason' => $reason,
                    ]
                );
            }

            $freshPayout = $locked->fresh();

            DB::afterCommit(function () use ($freshPayout) {
                $recipient = $freshPayout->user ?: User::find($freshPayout->user_id);
                if (!$recipient) {
                    return;
                }
                $notifId = Uuid::uuid5(
                    Uuid::NAMESPACE_OID,
                    "affiliate_payout:{$freshPayout->id}:rejected"
                )->toString();

                if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                    $recipient->notify(new AffiliatePayoutStatusNotification($freshPayout, 'rejected'));
                }
            });

            return $freshPayout;
        });
    }

    /**
     * Zero out an affiliate's available balance in 1 click after manual Western Union / WhatsApp transfer.
     * Atomically settles any pending payout requests and creates a completed payout + cleared debit for any remaining balance.
     */
    public function zeroAffiliateBalance(
        User $affiliate,
        User $admin,
        ?string $notes = null,
        ?string $referenceNumber = null,
        ?AdminAuditContext $auditContext = null
    ): array {
        return DB::transaction(function () use ($affiliate, $admin, $notes, $referenceNumber, $auditContext) {
            $lockedUser = User::where('id', $affiliate->id)->lockForUpdate()->firstOrFail();

            if ($lockedUser->id === $admin->id) {
                $isAr = \App\Http\Middleware\SetApiLocale::isArabic(request());
                abort(response()->json([
                    'status' => 'fail',
                    'code' => 'ERR_SELF_SETTLEMENT_FORBIDDEN',
                    'message' => $isAr
                        ? 'لا يمكن للمشرف تسوية أو تصفير رصيد الأرباح الخاص بحسابه الشخصي.'
                        : 'Administrators cannot settle or zero their own affiliate balance.',
                ], 403));
            }

            $ref = trim((string) ($referenceNumber ?? ''));
            if ($ref === '') {
                $ref = 'MANUAL-ZERO-' . now()->format('YmdHis');
            }
            $resolvedNotes = $notes ?: 'تصفير الرصيد بعد التحويل اليدوي (ويسترن يونيون / تواصل مباشر)';

            $totalZeroedCents = 0;
            $lastPayout = null;

            // 1. Settle any existing requested/processing payouts for this affiliate first
            $openPayouts = AffiliatePayout::where('user_id', $lockedUser->id)
                ->whereIn('status', ['requested', 'processing'])
                ->lockForUpdate()
                ->get();

            foreach ($openPayouts as $openPayout) {
                $totalZeroedCents += (int) $openPayout->amount_cents;
                $lastPayout = $this->settlePayout(
                    payout: $openPayout,
                    adminReferenceNumber: $ref,
                    adminId: $admin->id,
                    adminNotes: $resolvedNotes,
                    receiptPath: null,
                    receiptSha256: null,
                    auditContext: $auditContext,
                    suppressNotification: true
                );
            }

            // 2. Mature any pending sales_commission entries if admin is explicitly zeroing balance
            // (Pending co_prize_credit entries remain on hold until Winner KYC + Draw Integrity dual approvals complete)
            AffiliateLedgerEntry::where('user_id', $lockedUser->id)
                ->where('entry_type', 'sales_commission')
                ->where('status', 'pending')
                ->update(['status' => 'available']);

            // 3. Check remaining available balance
            $remainingAvailableCents = $this->calculateAvailableBalance($lockedUser->id);

            if ($remainingAvailableCents > 0) {
                $payoutNumber = 'KNZ-PAY-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));
                $iqdRate = (int) $this->settingsService->get('platform.iqd_exchange_rate', 1310);
                $amountIqd = intdiv($remainingAvailableCents * $iqdRate, 100);

                $payout = AffiliatePayout::create([
                    'payout_number' => $payoutNumber,
                    'user_id' => $lockedUser->id,
                    'amount_cents' => $remainingAvailableCents,
                    'threshold_cents_at_request' => 0,
                    'amount_iqd' => $amountIqd,
                    'payout_method' => 'western_union',
                    'recipient_details' => [
                        'full_name' => $lockedUser->display_name ?: $lockedUser->email,
                        'transfer_type' => 'admin_manual_zero_balance',
                        'notes' => $resolvedNotes,
                    ],
                    'status' => 'completed',
                    'admin_reference_number' => $ref,
                    'admin_notes' => $resolvedNotes,
                    'processed_by_admin_id' => $admin->id,
                    'processed_at' => now(),
                ]);

                AffiliateLedgerEntry::create([
                    'user_id' => $lockedUser->id,
                    'payout_id' => $payout->id,
                    'entry_type' => 'payout_debit',
                    'amount_cents' => -$remainingAvailableCents,
                    'currency' => 'USD',
                    'status' => 'cleared',
                    'idempotency_key' => "payout_debit_{$payout->payout_number}",
                ]);

                $totalZeroedCents += $remainingAvailableCents;
                $lastPayout = $payout;

                if ($auditContext) {
                    $this->auditWriter->record(
                        context: $auditContext,
                        action: 'affiliate.balance_zeroed',
                        targetType: 'user',
                        targetId: $lockedUser->id,
                        outcome: 'success',
                        beforeState: ['available_cents' => $remainingAvailableCents],
                        afterState: [
                            'available_cents' => 0,
                            'zeroed_amount_cents' => $remainingAvailableCents,
                            'payout_number' => $payout->payout_number,
                            'admin_reference_number' => $ref,
                        ]
                    );
                }
            }

            if ($totalZeroedCents > 0 && $lastPayout !== null) {
                $finalPayout = $lastPayout->fresh();
                DB::afterCommit(function () use ($lockedUser, $finalPayout, $totalZeroedCents) {
                    $notifId = Uuid::uuid5(
                        Uuid::NAMESPACE_OID,
                        "affiliate_payout:{$finalPayout->id}:manual_zeroed"
                    )->toString();

                    if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                        $lockedUser->notify(
                            new AffiliatePayoutStatusNotification($finalPayout, 'manual_zeroed', $totalZeroedCents)
                        );
                    }
                });
            }

            $availableAfter = $this->calculateAvailableBalance($lockedUser->id);
            $pendingAfter = $this->calculatePendingBalance($lockedUser->id);

            return [
                'user_id' => $lockedUser->id,
                'zeroed_amount_cents' => $totalZeroedCents,
                'available_cents' => $availableAfter,
                'available_after_cents' => $availableAfter,
                'pending_cents' => $pendingAfter,
                'pending_after_cents' => $pendingAfter,
                'payout_number' => $lastPayout?->payout_number,
                'admin_reference_number' => $ref,
            ];
        });
    }
}

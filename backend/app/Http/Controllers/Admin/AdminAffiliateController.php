<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Models\AffiliateLedgerEntry;
use App\Models\AffiliatePayout;
use App\Models\User;
use App\Services\AffiliatePayoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminAffiliateController extends ApiController
{
    public function __construct(
        protected AffiliatePayoutService $payoutService
    ) {
    }

    /**
     * List affiliates with balance projections and pending payout counts.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 25)));
        $page = max(1, (int) $request->query('page', 1));
        $search = $request->query('search');
        $userId = $request->query('user_id');

        $query = User::query()
            ->where('status', 'active')
            ->whereNotIn('email', ['admin@knzin.com', 'reserve-pool@knzin.com'])
            ->whereNotIn('learner_code', ['LRN-ADMPOOL', 'LRN-5QQD1G']);

        if ($userId) {
            $query->where('id', $userId);
        } elseif ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('email', 'like', "{$search}%")
                  ->orWhere('learner_code', $search)
                  ->orWhere('id', $search);
            });
        }

        $paginator = $query->paginate($perPage, ['*'], 'page', $page);
        $pageUsers = collect($paginator->items());
        $userIds = $pageUsers->pluck('id')->map(static fn ($id): string => (string) $id)->all();

        $pendingPayoutCounts = [];
        $ledgerByUser = collect();
        $accountsCreatedByUser = [];
        $buyersByReferrer = [];

        if (!empty($userIds)) {
            $pendingPayoutCounts = AffiliatePayout::query()
                ->whereIn('user_id', $userIds)
                ->whereIn('status', ['requested', 'processing'])
                ->selectRaw('user_id, COUNT(*) as aggregate_count')
                ->groupBy('user_id')
                ->pluck('aggregate_count', 'user_id')
                ->all();

            $now = now();
            $ledgerByUser = AffiliateLedgerEntry::query()
                ->whereIn('user_id', $userIds)
                ->selectRaw("
                    user_id,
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
                    END), 0) AS lifetime_earned_sum
                ", [$now, $now])
                ->groupBy('user_id')
                ->get()
                ->keyBy('user_id');

            $accountsCreatedByUser = User::query()
                ->whereIn('referred_by_user_id', $userIds)
                ->whereColumn('id', '!=', 'referred_by_user_id')
                ->whereNotNull('email_verified_at')
                ->where('auth_provider', '!=', 'guest')
                ->where('status', 'active')
                ->whereNull('merged_into_user_id')
                ->selectRaw('referred_by_user_id, COUNT(*) as aggregate_count')
                ->groupBy('referred_by_user_id')
                ->pluck('aggregate_count', 'referred_by_user_id')
                ->all();

            $directBuyerPairs = DB::table('orders')
                ->join('referral_attributions', 'referral_attributions.order_id', '=', 'orders.id')
                ->whereIn('referral_attributions.referrer_user_id', $userIds)
                ->whereIn('orders.status', ['completed', 'paid'])
                ->where('orders.total_amount_cents', '>', 0)
                ->whereNotNull('orders.user_id')
                ->whereColumn('orders.user_id', '!=', 'referral_attributions.referrer_user_id')
                ->select('referral_attributions.referrer_user_id as referrer_id', 'orders.user_id as buyer_id')
                ->distinct()
                ->get();

            $accountBuyerPairs = DB::table('orders')
                ->join('users', 'users.id', '=', 'orders.user_id')
                ->whereIn('users.referred_by_user_id', $userIds)
                ->whereIn('orders.status', ['completed', 'paid'])
                ->where('orders.total_amount_cents', '>', 0)
                ->whereNotNull('orders.user_id')
                ->whereColumn('orders.user_id', '!=', 'users.referred_by_user_id')
                ->select('users.referred_by_user_id as referrer_id', 'orders.user_id as buyer_id')
                ->distinct()
                ->get();

            foreach ($directBuyerPairs as $pair) {
                $buyersByReferrer[(string) $pair->referrer_id][(string) $pair->buyer_id] = true;
            }
            foreach ($accountBuyerPairs as $pair) {
                $buyersByReferrer[(string) $pair->referrer_id][(string) $pair->buyer_id] = true;
            }
        }

        $items = $pageUsers->map(function (User $user) use (
            $pendingPayoutCounts,
            $ledgerByUser,
            $accountsCreatedByUser,
            $buyersByReferrer
        ) {
            $uid = (string) $user->id;
            $ledgerRow = $ledgerByUser->get($uid);

            $pendingPayoutCount = (int) ($pendingPayoutCounts[$uid] ?? 0);
            $availableCents = max(0, (int) ($ledgerRow->available_sum ?? 0));
            $pendingCents = max(0, (int) ($ledgerRow->pending_sum ?? 0));
            $lifetimeEarnedCents = max(0, (int) ($ledgerRow->lifetime_earned_sum ?? 0));
            $accountsCreatedCount = (int) ($accountsCreatedByUser[$uid] ?? 0);
            $referredBuyersCount = isset($buyersByReferrer[$uid]) ? count($buyersByReferrer[$uid]) : 0;

            return [
                'user_id' => $user->id,
                'email' => $user->email,
                'display_name' => $user->display_name,
                'learner_code' => $user->learner_code,
                'referral_code' => $user->learner_code,
                'available_cents' => $availableCents,
                'pending_cents' => $pendingCents,
                'lifetime_earned_cents' => $lifetimeEarnedCents,
                'pending_payout_count' => $pendingPayoutCount,
                'accounts_created_count' => $accountsCreatedCount,
                'referred_buyers_count' => $referredBuyersCount,
            ];
        });

        return $this->successResponse([
            'items' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    /**
     * Get read-only chronological ledger history for an affiliate.
     */
    public function ledger(Request $request, string $userId): JsonResponse
    {
        $user = User::findOrFail($userId);

        $perPage = min(50, max(1, (int) $request->query('per_page', 25)));
        $cursor = $request->query('cursor');
        $type = $request->query('type');

        $query = AffiliateLedgerEntry::where('user_id', $user->id)
            ->with(['order', 'payout'])
            ->orderBy('id', 'desc');

        if ($type && $type !== 'all') {
            $query->where('entry_type', $type);
        }

        if ($cursor) {
            $query->where('id', '<', (int) $cursor);
        }

        $entries = $query->limit($perPage + 1)->get();

        $hasNextPage = $entries->count() > $perPage;
        if ($hasNextPage) {
            $entries = $entries->slice(0, $perPage);
        }

        $nextCursor = $hasNextPage ? (string) $entries->last()?->id : null;

        $items = $entries->map(function (AffiliateLedgerEntry $entry) {
            return [
                'id' => $entry->id,
                'entry_type' => $entry->entry_type,
                'amount_cents' => $entry->amount_cents,
                'amount_usd' => round($entry->amount_cents / 100, 2),
                'currency' => $entry->currency,
                'status' => $entry->status,
                'funding_source' => $entry->funding_source,
                'idempotency_key' => $entry->idempotency_key,
                'matures_at' => $entry->matures_at?->toIso8601String(),
                'created_at' => $entry->created_at?->toIso8601String(),
                'order_number' => $entry->order?->order_number,
                'payout_number' => $entry->payout?->payout_number,
            ];
        });

        return $this->successResponse([
            'items' => $items,
            'next_cursor' => $nextCursor,
        ]);
    }

    /**
     * 1-Click Balance Zeroing after manual off-platform payout transfer (Western Union / WhatsApp).
     */
    public function zeroBalance(Request $request, string $userId): JsonResponse
    {
        $affiliate = User::findOrFail($userId);

        $auditContext = \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
            $request,
            \App\Support\AdminCapabilities::SETTLE_AFFILIATE_PAYOUT
        );

        $result = $this->payoutService->zeroAffiliateBalance(
            affiliate: $affiliate,
            admin: $request->user(),
            notes: $request->input('notes'),
            referenceNumber: $request->input('reference_number'),
            auditContext: $auditContext
        );

        return $this->successResponse($result);
    }
}

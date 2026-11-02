<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Ticket;
use App\Models\User;
use App\Models\WinnerPrizeClaim;
use App\Notifications\WinnerClaimResponseNotification;
use App\Notifications\WinnerKycNotification;
use App\Services\Admin\DrawLifecycleService;
use App\Services\ApprovalRegistryService;
use App\Support\AdminCapabilities;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Uuid;

class AdminWinnerClaimController extends ApiController
{
    public function __construct(
        protected DrawLifecycleService $drawLifecycle,
        protected ApprovalRegistryService $approvalRegistry
    ) {
    }

    /**
     * List Winner Prize Claims, summary KPIs, unclaimed winners, and automated draw engine status.
     */
    public function index(Request $request): JsonResponse
    {
        $statusFilter = (string) $request->query('status', 'all');
        $search = trim((string) $request->query('search', ''));

        $query = WinnerPrizeClaim::with([
            'user:id,display_name,email,learner_code',
            'respondedBy:id,display_name,email',
        ])->orderByDesc('updated_at');

        if ($statusFilter !== '' && $statusFilter !== 'all') {
            $query->where('status', $statusFilter);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('claim_number', 'like', "%{$search}%")
                    ->orWhere('winning_ticket_serial', 'like', "%{$search}%")
                    ->orWhere('full_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('national_id', 'like', "%{$search}%")
                    ->orWhere('governorate', 'like', "%{$search}%");
            });
        }

        $items = $query->limit(100)->get();

        // Compute status counts
        $rawCounts = WinnerPrizeClaim::select('status', DB::raw('count(*) as aggregate'))
            ->groupBy('status')
            ->pluck('aggregate', 'status')
            ->all();

        $claimedSerials = WinnerPrizeClaim::pluck('winning_ticket_serial')
            ->flatMap(function (string $s) {
                $clean = ltrim(trim($s), '#');
                return [$s, $clean, '#' . $clean];
            })
            ->unique()
            ->values()
            ->all();

        // Find real learner winners on completed draws who haven't submitted the KYC form yet
        $recentWinners = DrawWinner::with(['draw', 'prize', 'ticket.user'])
            ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
            ->orderByDesc('drawn_at')
            ->limit(40)
            ->get();

        $unclaimedWinners = [];
        foreach ($recentWinners as $w) {
            $rawSerial = (string) $w->winning_ticket_serial;
            $cleanSerial = ltrim(trim($rawSerial), '#');
            if (in_array($rawSerial, $claimedSerials, true) || in_array('#' . $cleanSerial, $claimedSerials, true)) {
                continue;
            }

            $ticket = $w->ticket ?: Ticket::with('user')
                ->whereIn('serial_number', array_values(array_unique([$rawSerial, $cleanSerial, '#' . $cleanSerial])))
                ->first();

            if (!$ticket || !$ticket->user || $ticket->source_type === 'admin_reserve') {
                continue;
            }

            $prize = $w->prize ?? $w->draw?->prize;
            $usd = $prize && isset($prize->valuation_usd_cents)
                ? (int) round($prize->valuation_usd_cents / 100)
                : 0;

            $unclaimedWinners[] = [
                'winner_id' => (string) $w->id,
                'draw_id' => (string) $w->draw_id,
                'winning_ticket_serial' => str_starts_with($rawSerial, '#') ? $rawSerial : ('#' . $rawSerial),
                'user_id' => (string) $ticket->user->id,
                'user_display_name' => (string) ($ticket->user->display_name ?: $ticket->user->email),
                'user_email' => (string) $ticket->user->email,
                'learner_code' => (string) ($ticket->user->learner_code ?? ''),
                'prize_title_ar' => (string) ($prize?->title_ar ?? $w->draw?->title_ar ?? ''),
                'prize_title_en' => (string) ($prize?->title_en ?? $w->draw?->title_en ?? ''),
                'prize_valuation_usd' => $usd,
                'drawn_at' => $w->drawn_at?->toIso8601String(),
            ];
        }

        // Active / Upcoming / Locked Draws for Automated Draw Engine panel
        $activeDraws = Draw::with(['prize', 'winner'])
            ->where('status', '!=', 'completed')
            ->orderByDesc('is_published')
            ->orderBy('ends_at')
            ->limit(25)
            ->get();

        $realTicketCount = Ticket::where('status', 'active')
            ->where(function ($q) {
                $q->whereNull('source_type')->orWhere('source_type', '!=', 'admin_reserve');
            })
            ->count();

        $reserveTicketCount = Ticket::where('status', 'active')
            ->where('source_type', 'admin_reserve')
            ->count();

        $now = now();
        $dueAutomatedCount = 0;

        $automatedDraws = $activeDraws->map(function (Draw $d) use ($now, $realTicketCount, $reserveTicketCount, &$dueAutomatedCount) {
            $isDue = $d->ends_at !== null && $d->ends_at->lessThanOrEqualTo($now);
            if ($isDue && $d->is_published && $d->execution_type === 'automated_electronic') {
                $dueAutomatedCount++;
            }

            $prize = $d->prize;
            $usd = $prize && isset($prize->valuation_usd_cents)
                ? (int) round($prize->valuation_usd_cents / 100)
                : 0;

            return [
                'id' => (string) $d->id,
                'tier' => (string) $d->tier,
                'execution_type' => (string) $d->execution_type,
                'title_ar' => (string) $d->title_ar,
                'title_en' => (string) $d->title_en,
                'status' => (string) $d->status,
                'effective_status' => $d->computeEffectiveStatus(),
                'is_published' => (bool) $d->is_published,
                'is_due' => $isDue,
                'starts_at' => $d->starts_at?->toIso8601String(),
                'ends_at' => $d->ends_at?->toIso8601String(),
                'prize_title_ar' => (string) ($prize?->title_ar ?? $d->title_ar),
                'prize_title_en' => (string) ($prize?->title_en ?? $d->title_en),
                'prize_valuation_usd' => $usd,
                'preselected_serial' => $d->winner?->winning_ticket_serial,
                'selection_mode' => (string) ($d->winner?->selection_mode ?? 'random_real'),
                'real_learner_tickets_count' => $realTicketCount,
                'admin_reserve_tickets_count' => $reserveTicketCount,
            ];
        })->values()->all();

        $summary = [
            'total' => array_sum($rawCounts),
            'pending' => (int) ($rawCounts['pending'] ?? 0),
            'contacted' => (int) ($rawCounts['contacted'] ?? 0),
            'approved' => (int) ($rawCounts['approved'] ?? 0),
            'delivered' => (int) ($rawCounts['delivered'] ?? 0),
            'rejected' => (int) ($rawCounts['rejected'] ?? 0),
            'unclaimed_winners_count' => count($unclaimedWinners),
            'due_automated_draws_count' => $dueAutomatedCount,
        ];

        return $this->successResponse([
            'items' => $items,
            'summary' => $summary,
            'unclaimed_winners' => $unclaimedWinners,
            'automated_draws' => $automatedDraws,
        ]);
    }

    /**
     * Respond to a Winner Prize Claim request, update status & prize delivery, and notify the winner.
     */
    public function respond(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:pending,contacted,approved,delivered,rejected'],
            'admin_response_message' => ['nullable', 'string', 'max:2000'],
            'admin_internal_notes' => ['nullable', 'string', 'max:2000'],
            'payout_reference' => ['nullable', 'string', 'max:120'],
        ]);

        /** @var User $admin */
        $admin = $request->user();

        $updatedClaim = DB::transaction(function () use ($request, $id, $validated, $admin) {
            /** @var WinnerPrizeClaim $claim */
            $claim = WinnerPrizeClaim::where('id', $id)->lockForUpdate()->firstOrFail();

            $newStatus = $validated['status'];
            $responseMsg = array_key_exists('admin_response_message', $validated)
                ? trim((string) $validated['admin_response_message'])
                : $claim->admin_response_message;
            $internalNotes = array_key_exists('admin_internal_notes', $validated)
                ? trim((string) $validated['admin_internal_notes'])
                : $claim->admin_internal_notes;
            $payoutRef = array_key_exists('payout_reference', $validated)
                ? trim((string) $validated['payout_reference'])
                : $claim->payout_reference;

            $claim->update([
                'status' => $newStatus,
                'admin_response_message' => $responseMsg !== '' ? $responseMsg : null,
                'admin_internal_notes' => $internalNotes !== '' ? $internalNotes : null,
                'payout_reference' => $payoutRef !== '' ? $payoutRef : null,
                'responded_by_user_id' => $admin->id,
                'responded_at' => now(),
                'delivered_at' => $newStatus === 'delivered' ? ($claim->delivered_at ?? now()) : $claim->delivered_at,
            ]);

            // Sync DrawWinner.prize_delivered when status is delivered
            if ($claim->winner_id) {
                DrawWinner::where('id', $claim->winner_id)->update([
                    'prize_delivered' => $newStatus === 'delivered',
                    'winner_governorate' => $claim->governorate ?: 'VIP',
                ]);
                Cache::forget('knzin_activity_feed');
            } elseif ($claim->winning_ticket_serial) {
                $cleanSerial = ltrim((string) $claim->winning_ticket_serial, '#');
                DrawWinner::whereIn('winning_ticket_serial', [
                    $claim->winning_ticket_serial,
                    $cleanSerial,
                    '#' . $cleanSerial,
                ])->update([
                    'prize_delivered' => $newStatus === 'delivered',
                ]);
                Cache::forget('knzin_activity_feed');
            }

            // Issue official KYC ApprovalRecord when admin possesses issue_kyc_approval capability
            if (
                $admin->hasCapability(AdminCapabilities::ISSUE_KYC_APPROVAL)
                && in_array($newStatus, ['approved', 'delivered', 'rejected'], true)
                && $claim->user_id
            ) {
                $approvalStatus = $newStatus === 'rejected' ? 'rejected' : 'approved';
                $this->approvalRegistry->issueApproval(
                    approvalType: 'kyc',
                    subjectType: 'user',
                    subjectId: (string) $claim->user_id,
                    status: $approvalStatus,
                    source: 'admin_panel',
                    authorizer: $admin,
                    auditContext: \App\Http\Requests\Admin\AdminFormRequest::fromRequest(
                        $request,
                        AdminCapabilities::ISSUE_KYC_APPROVAL
                    )
                );
            }

            $freshClaim = $claim->fresh(['user:id,display_name,email,learner_code', 'respondedBy:id,display_name,email']);
            $responseKey = md5($newStatus . '|' . (string) $freshClaim->admin_response_message . '|' . (string) $freshClaim->payout_reference);

            DB::afterCommit(function () use ($freshClaim, $responseKey) {
                $winnerUser = User::find($freshClaim->user_id);
                if (!$winnerUser) {
                    return;
                }

                $notifId = Uuid::uuid5(
                    Uuid::NAMESPACE_OID,
                    "winner_claim_response:{$freshClaim->id}:{$freshClaim->status}:{$responseKey}"
                )->toString();

                if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                    $winnerUser->notify(new WinnerClaimResponseNotification($freshClaim, $responseKey));
                }
            });

            return $freshClaim;
        });

        return $this->successResponse($updatedClaim);
    }

    /**
     * Re-send the WinnerKycNotification to an unclaimed winner so they receive a fresh prompt to fill out /account/kyc.
     */
    public function resendKycNotification(Request $request, string $winnerId): JsonResponse
    {
        $winner = DrawWinner::with(['draw', 'prize'])->findOrFail($winnerId);
        $rawSerial = (string) $winner->winning_ticket_serial;
        $cleanSerial = ltrim(trim($rawSerial), '#');

        $ticket = Ticket::with('user')
            ->whereIn('serial_number', array_values(array_unique([$rawSerial, $cleanSerial, '#' . $cleanSerial])))
            ->first();

        if (!$ticket || !$ticket->user) {
            return $this->failResponse('ERR_WINNER_USER_NOT_FOUND', 'No learner account found for this winning ticket.', [], 404);
        }

        $notifId = Uuid::uuid5(Uuid::NAMESPACE_OID, "winner_kyc:{$winner->id}")->toString();
        DB::table('notifications')->where('id', $notifId)->delete();

        $ticket->user->notify(new WinnerKycNotification($winner, $winner->draw));

        return $this->successResponse([
            'resent' => true,
            'winner_id' => (string) $winner->id,
            'winning_ticket_serial' => $winner->winning_ticket_serial,
            'user_id' => (string) $ticket->user->id,
        ]);
    }

    /**
     * Execute an automated draw immediately (either a specific draw_id or all due automated_electronic draws).
     */
    public function executeAutomatedDraw(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'draw_id' => ['nullable', 'string'],
            'execute_all_due' => ['nullable', 'boolean'],
            'selection_mode' => ['nullable', 'string', 'in:random_real,admin_reserve,targeted'],
            'target_ticket_serial' => ['nullable', 'string', 'max:64'],
            'rollover_window' => ['nullable', 'boolean'],
        ]);

        /** @var User $admin */
        $admin = $request->user();
        $executeAllDue = filter_var($validated['execute_all_due'] ?? false, FILTER_VALIDATE_BOOLEAN);

        $executedDraws = [];

        if ($executeAllDue) {
            $dueDraws = Draw::with(['prize', 'winner.ticket.user'])
                ->where('is_published', true)
                ->where('status', '!=', 'completed')
                ->where('execution_type', 'automated_electronic')
                ->where('ends_at', '<=', now())
                ->get();

            foreach ($dueDraws as $draw) {
                $concluded = $this->drawLifecycle->executeAutomatedDraw($draw, [
                    'selection_mode' => $validated['selection_mode'] ?? null,
                    'target_ticket_serial' => $validated['target_ticket_serial'] ?? null,
                    'rollover_window' => $validated['rollover_window'] ?? true,
                ], $admin);
                $executedDraws[] = [
                    'source_draw_id' => (string) $draw->id,
                    'concluded_draw_id' => (string) $concluded->id,
                    'tier' => (string) $concluded->tier,
                    'winning_ticket_serial' => (string) ($concluded->winner?->winning_ticket_serial ?? ''),
                    'winner_masked_name' => (string) ($concluded->winner?->winner_masked_name ?? ''),
                ];
            }
        } else {
            $drawId = (string) ($validated['draw_id'] ?? '');
            if ($drawId === '') {
                return $this->failResponse('ERR_DRAW_REQUIRED', 'Please provide draw_id or set execute_all_due=true.', [], 422);
            }

            $draw = Draw::findOrFailByIdOrAlias($drawId, ['prize', 'winner.ticket.user']);
            $concluded = $this->drawLifecycle->executeAutomatedDraw($draw, [
                'selection_mode' => $validated['selection_mode'] ?? 'random_real',
                'target_ticket_serial' => $validated['target_ticket_serial'] ?? null,
                'rollover_window' => $validated['rollover_window'] ?? true,
            ], $admin);

            $executedDraws[] = [
                'source_draw_id' => (string) $draw->id,
                'concluded_draw_id' => (string) $concluded->id,
                'tier' => (string) $concluded->tier,
                'winning_ticket_serial' => (string) ($concluded->winner?->winning_ticket_serial ?? ''),
                'winner_masked_name' => (string) ($concluded->winner?->winner_masked_name ?? ''),
            ];
        }

        return $this->successResponse([
            'executed_count' => count($executedDraws),
            'executed_draws' => $executedDraws,
        ]);
    }
}

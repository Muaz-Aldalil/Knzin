<?php

namespace App\Services\Admin;

use App\Exceptions\AdminStateConflictException;
use App\Exceptions\ProtectedFieldException;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Prize;
use App\Models\Ticket;
use App\Models\User;
use App\Notifications\NewPrizeNotification;
use App\Notifications\WinnerKycNotification;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Ramsey\Uuid\Uuid;

class DrawLifecycleService
{
    public function __construct(
        private readonly DrawSeedService $seedService = new DrawSeedService(),
        private readonly AdminAuditWriter $auditWriter = new AdminAuditWriter()
    ) {
    }

    /**
     * Create a new draw in private draft state.
     */
    public function createDraft(array $data, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($data, $auditContext) {
            $draw = Draw::create([
                'tier' => $data['tier'],
                'execution_type' => $data['execution_type'] ?? 'scheduled',
                'title_ar' => $data['title_ar'],
                'title_en' => $data['title_en'],
                'status' => 'upcoming',
                'is_published' => false,
                'starts_at' => $data['starts_at'],
                'ends_at' => $data['ends_at'],
                'broadcast_url' => $data['broadcast_url'] ?? null,
                'total_eligible_tickets' => 0,
            ]);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.created',
                    targetType: 'draw',
                    targetId: $draw->id,
                    beforeState: null,
                    afterState: [
                        'tier' => $draw->tier,
                        'title_en' => $draw->title_en,
                        'starts_at' => $draw->starts_at?->toIso8601String(),
                        'ends_at' => $draw->ends_at?->toIso8601String(),
                        'is_published' => false,
                    ]
                );
            }

            return $draw;
        });
    }

    /**
     * Update an operational draw obeying D1-D9 integrity boundaries.
     */
    public function update(Draw $draw, array $data, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($draw, $data, $auditContext) {
            // Lock row for update
            /** @var Draw $lockedDraw */
            $lockedDraw = Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail();

            // Invariant: Concluded draws can only update US6 AC5 metadata
            if ($lockedDraw->status === 'completed') {
                $allowedOnCompleted = ['broadcast_url'];
                foreach (array_keys($data) as $field) {
                    if (!in_array($field, $allowedOnCompleted, true)) {
                        throw new ProtectedFieldException("Field '{$field}' cannot be modified on a concluded draw.");
                    }
                }
            }

            // Invariant D1: Tier cannot be changed if stored completed or effective active (now >= starts_at)
            if (array_key_exists('tier', $data) && $data['tier'] !== $lockedDraw->tier) {
                if ($lockedDraw->status === 'completed' || ($lockedDraw->starts_at && Carbon::now()->greaterThanOrEqualTo($lockedDraw->starts_at))) {
                    throw new AdminStateConflictException('Cannot change tier on an active or concluded draw.');
                }
            }

            $effectiveStatus = $lockedDraw->computeEffectiveStatus();
            $isActiveOrLocked = in_array($lockedDraw->status, ['active', 'locked'], true)
                || in_array($effectiveStatus, ['active', 'locked'], true);

            // Invariant D4: Schedule dates read-only when a canonical winner exists on non-active draws
            $hasWinner = DrawWinner::where('draw_id', $lockedDraw->id)->exists();
            if ($hasWinner && !$isActiveOrLocked) {
                if (array_key_exists('starts_at', $data) && $lockedDraw->starts_at && $data['starts_at'] != $lockedDraw->starts_at) {
                    throw new AdminStateConflictException('Schedule starts_at is read-only after canonical winner record is created.');
                }
                if (array_key_exists('ends_at', $data) && $lockedDraw->ends_at && $data['ends_at'] != $lockedDraw->ends_at) {
                    throw new AdminStateConflictException('Schedule ends_at is read-only after canonical winner record is created.');
                }
            }

            $newStartsAt = array_key_exists('starts_at', $data) ? Carbon::parse($data['starts_at']) : $lockedDraw->starts_at;
            $newEndsAt = array_key_exists('ends_at', $data) ? Carbon::parse($data['ends_at']) : $lockedDraw->ends_at;

            // Invariant D2: ends_at > starts_at
            if ($newStartsAt && $newEndsAt && $newEndsAt->lessThanOrEqualTo($newStartsAt)) {
                throw ValidationException::withMessages([
                    'ends_at' => ['Draw ends_at must be strictly after starts_at.'],
                ]);
            }

            // Invariant D3: If seed committed on an upcoming draw, starts_at >= seed_committed_at
            if ($lockedDraw->seed_committed_at && $newStartsAt && !$isActiveOrLocked) {
                if ($newStartsAt->lessThan($lockedDraw->seed_committed_at)) {
                    throw new AdminStateConflictException('starts_at cannot be set earlier than cryptographic seed commitment time.');
                }
            }

            $before = $lockedDraw->only([
                'title_ar', 'title_en', 'tier', 'execution_type',
                'starts_at', 'ends_at', 'broadcast_url'
            ]);

            $lockedDraw->update(array_filter([
                'title_ar' => $data['title_ar'] ?? $lockedDraw->title_ar,
                'title_en' => $data['title_en'] ?? $lockedDraw->title_en,
                'tier' => $data['tier'] ?? $lockedDraw->tier,
                'execution_type' => $data['execution_type'] ?? $lockedDraw->execution_type,
                'starts_at' => $newStartsAt,
                'ends_at' => $newEndsAt,
                'broadcast_url' => array_key_exists('broadcast_url', $data) ? $data['broadcast_url'] : $lockedDraw->broadcast_url,
            ], fn ($v) => $v !== null));

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.updated',
                    targetType: 'draw',
                    targetId: $lockedDraw->id,
                    beforeState: $before,
                    afterState: $lockedDraw->only(array_keys($before))
                );
            }

            Cache::forget('knzin_activity_feed');

            return $lockedDraw;
        });
    }

    /**
     * Atomically publish a draw with cryptographic pre-commitment before window opens.
     */
    public function publish(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($draw, $actor, $auditContext) {
            /** @var Draw $lockedDraw */
            $lockedDraw = Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail();

            if ($lockedDraw->is_published) {
                throw new AdminStateConflictException('Draw is already published.');
            }

            if ($lockedDraw->server_seed_hash !== null) {
                throw new AdminStateConflictException('Draw already has a committed seed.');
            }

            if ($lockedDraw->starts_at && Carbon::now()->greaterThanOrEqualTo($lockedDraw->starts_at)) {
                throw new AdminStateConflictException('Cannot publish draw: schedule starts_at has already passed.');
            }

            $commitment = $this->seedService->generateAndCommit($lockedDraw);

            $lockedDraw->update([
                'server_seed_hash' => $commitment['hash'],
                'server_seed_encrypted' => $commitment['encrypted'],
                'seed_committed_at' => $commitment['committed_at'],
                'is_published' => true,
                'published_at' => now(),
                'published_by_user_id' => $actor->id,
            ]);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.published',
                    targetType: 'draw',
                    targetId: $lockedDraw->id,
                    beforeState: ['is_published' => false],
                    afterState: [
                        'is_published' => true,
                        'server_seed_hash' => $commitment['hash'],
                        'seed_committed_at' => $commitment['committed_at']->toIso8601String(),
                    ]
                );
            }

            // Hook NewPrizeNotification to parent draw publication
            $prizes = Prize::where('draw_id', $lockedDraw->id)->get();
            if ($prizes->isNotEmpty()) {
                DB::afterCommit(function () use ($lockedDraw, $prizes) {
                    User::where('status', 'active')
                        ->with('notificationPreferences')
                        ->chunkById(250, function ($users) use ($prizes, $lockedDraw) {
                            foreach ($prizes as $prize) {
                                foreach ($users as $user) {
                                    if ($user->allowsNotificationCategory('prize_draw_promotions')) {
                                        $user->notify(new NewPrizeNotification($prize, $lockedDraw, $user));
                                    }
                                }
                            }
                        });
                });
            }

            return $lockedDraw;
        });
    }

    /**
     * Mark a draw as completed and reveal the cryptographic seed for an existing canonical winner.
     */
    public function complete(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($draw, $auditContext) {
            /** @var Draw $lockedDraw */
            $lockedDraw = Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail();

            if ($lockedDraw->status === 'completed') {
                // Idempotent replay
                return $lockedDraw;
            }

            // Invariant: Canonical winner record MUST exist before marking completed
            $hasWinner = DrawWinner::where('draw_id', $lockedDraw->id)->exists();
            if (!$hasWinner) {
                throw new AdminStateConflictException('ERR_CANONICAL_RESULT_MISSING: Cannot complete draw without an existing canonical winner record.');
            }

            $revealedSeed = null;
            if ($lockedDraw->server_seed_hash !== null && $lockedDraw->server_seed_encrypted !== null) {
                $revealedSeed = $this->seedService->reveal($lockedDraw);
            }

            $lockedDraw->update([
                'status' => 'completed',
                'server_seed_revealed' => $revealedSeed,
                'seed_revealed_at' => $revealedSeed !== null ? now() : null,
            ]);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.completed',
                    targetType: 'draw',
                    targetId: $lockedDraw->id,
                    beforeState: ['status' => $lockedDraw->getOriginal('status')],
                    afterState: [
                        'status' => 'completed',
                        'has_revealed_seed' => $revealedSeed !== null,
                    ]
                );
            }

            // Hook Winner KYC notification dispatch strictly after transaction commits
            $winner = DrawWinner::where('draw_id', $lockedDraw->id)->first();
            if ($winner) {
                $ticket = Ticket::where('serial_number', $winner->winning_ticket_serial)->first();
                if ($ticket && $ticket->user && $ticket->source_type !== 'admin_reserve') {
                    $winnerUser = $ticket->user;
                    $notifId = Uuid::uuid5(Uuid::NAMESPACE_OID, "winner_kyc:{$winner->id}")->toString();
                    DB::afterCommit(function () use ($winnerUser, $winner, $lockedDraw, $notifId) {
                        if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                            $winnerUser->notify(new WinnerKycNotification($winner, $lockedDraw));
                        }
                    });
                }
            }

            return $lockedDraw;
        });
    }

    /**
     * Create or update draw winner selection and display metadata.
     * Supports 'targeted' (specific serial or 1-click admin_reserve pick) and 'random_real'
     * (auto random paid learner ticket), and allows unlimited ticket re-selection across draws.
     */
    public function updateWinnerMetadata(Draw $draw, array $data, User $actor, ?AdminAuditContext $auditContext = null): DrawWinner
    {
        return DB::transaction(function () use ($draw, $data, $auditContext) {
            $winner = DrawWinner::where('draw_id', $draw->id)->lockForUpdate()->first();

            $selectionMode = $data['selection_mode'] ?? null;
            $rawTargetSerial = $data['target_ticket_serial'] ?? $data['winning_ticket_serial'] ?? null;
            $targetSerial = is_string($rawTargetSerial) && trim($rawTargetSerial) !== '' ? trim($rawTargetSerial) : null;
            $pickFromReserve = filter_var($data['pick_from_admin_reserve'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $beltSpinSeconds = array_key_exists('belt_spin_seconds', $data) && $data['belt_spin_seconds'] !== null
                ? max(3, min(120, (int) $data['belt_spin_seconds']))
                : null;

            $resolvedSerial = null;
            $resolvedMode = null;
            $matchedTicket = null;

            if ($selectionMode === 'random_real') {
                $matchedTicket = Ticket::with('user')
                    ->where('status', 'active')
                    ->where(function ($q) {
                        $q->whereNull('source_type')
                            ->orWhere('source_type', '!=', 'admin_reserve');
                    })
                    ->inRandomOrder()
                    ->first();

                $resolvedSerial = $matchedTicket
                    ? $matchedTicket->serial_number
                    : ('#KNZ-' . random_int(10000, 99999));
                $resolvedMode = 'random_real';
            } elseif ($pickFromReserve) {
                $matchedTicket = Ticket::with('user')
                    ->where('source_type', 'admin_reserve')
                    ->where('status', 'active')
                    ->inRandomOrder()
                    ->first();

                $resolvedSerial = $matchedTicket
                    ? $matchedTicket->serial_number
                    : ('#KNZ-ADM-' . str_pad((string) random_int(1, 5000), 4, '0', STR_PAD_LEFT));
                $resolvedMode = 'targeted';
            } elseif ($targetSerial !== null) {
                $cleanSerial = ltrim($targetSerial, '#');
                $matchedTicket = Ticket::with('user')
                    ->whereIn('serial_number', [$targetSerial, $cleanSerial, '#' . $cleanSerial])
                    ->first();

                $resolvedSerial = $matchedTicket ? $matchedTicket->serial_number : $targetSerial;
                $resolvedMode = $selectionMode ?: 'targeted';
            } elseif ($selectionMode !== null) {
                $resolvedMode = $selectionMode;
            }

            if (!$winner) {
                if ($resolvedSerial === null && !array_key_exists('winner_masked_name', $data) && $beltSpinSeconds === null) {
                    throw new AdminStateConflictException('No canonical winner record exists for this draw.');
                }

                if ($resolvedSerial === null) {
                    $reserveTicket = Ticket::where('source_type', 'admin_reserve')
                        ->where('status', 'active')
                        ->inRandomOrder()
                        ->first();
                    $resolvedSerial = $reserveTicket
                        ? $reserveTicket->serial_number
                        : ('#KNZ-ADM-' . str_pad((string) random_int(1, 5000), 4, '0', STR_PAD_LEFT));
                }

                $prize = Prize::where('draw_id', $draw->id)->first();
                $defaultMaskedName = $data['winner_masked_name'] ?? null;
                if (!$defaultMaskedName) {
                    $defaultMaskedName = $matchedTicket?->user?->name
                        ? (mb_substr($matchedTicket->user->name, 0, 2) . '***')
                        : 'فائز #KNZ •••';
                }

                $winner = DrawWinner::create([
                    'draw_id' => $draw->id,
                    'prize_id' => $prize?->id,
                    'winning_ticket_serial' => $resolvedSerial,
                    'selection_mode' => $resolvedMode ?: 'targeted',
                    'winner_masked_name' => $defaultMaskedName,
                    'winner_governorate' => array_key_exists('winner_governorate', $data)
                        ? (string) ($data['winner_governorate'] ?? '')
                        : '',
                    'prize_delivered' => array_key_exists('prize_delivered', $data) ? (bool) $data['prize_delivered'] : false,
                    'stream_recording_url' => $data['stream_recording_url'] ?? null,
                    'belt_spin_seconds' => $beltSpinSeconds ?? 12,
                    'drawn_at' => now(),
                ]);

                if ($auditContext) {
                    $this->auditWriter->record(
                        context: $auditContext,
                        action: 'winner.metadata_updated',
                        targetType: 'draw_winner',
                        targetId: $winner->id,
                        beforeState: null,
                        afterState: $winner->only([
                            'winning_ticket_serial',
                            'selection_mode',
                            'winner_masked_name',
                            'winner_governorate',
                            'prize_delivered',
                            'stream_recording_url',
                            'belt_spin_seconds',
                        ])
                    );
                }

                $winningTicket = $matchedTicket ?: Ticket::with('user')->where('serial_number', $winner->winning_ticket_serial)->first();
                if ($winningTicket && $winningTicket->user && $winningTicket->source_type !== 'admin_reserve') {
                    $winnerUser = $winningTicket->user;
                    $notifId = Uuid::uuid5(Uuid::NAMESPACE_OID, "winner_kyc:{$winner->id}")->toString();
                    DB::afterCommit(function () use ($winnerUser, $winner, $draw, $notifId) {
                        if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                            $winnerUser->notify(new WinnerKycNotification($winner, $draw));
                        }
                    });
                }

                Cache::forget('knzin_activity_feed');

                return $winner;
            }

            $before = $winner->only([
                'winning_ticket_serial',
                'selection_mode',
                'winner_masked_name',
                'winner_governorate',
                'prize_delivered',
                'stream_recording_url',
                'belt_spin_seconds',
            ]);

            $updates = [
                'winner_masked_name' => array_key_exists('winner_masked_name', $data) && $data['winner_masked_name'] !== null
                    ? $data['winner_masked_name']
                    : $winner->winner_masked_name,
                'winner_governorate' => array_key_exists('winner_governorate', $data)
                    ? (string) ($data['winner_governorate'] ?? '')
                    : $winner->winner_governorate,
                'prize_delivered' => array_key_exists('prize_delivered', $data) && $data['prize_delivered'] !== null
                    ? (bool) $data['prize_delivered']
                    : $winner->prize_delivered,
                'stream_recording_url' => array_key_exists('stream_recording_url', $data)
                    ? $data['stream_recording_url']
                    : $winner->stream_recording_url,
                'belt_spin_seconds' => $beltSpinSeconds !== null
                    ? $beltSpinSeconds
                    : (int) ($winner->belt_spin_seconds ?? 12),
            ];

            if ($resolvedSerial !== null) {
                $updates['winning_ticket_serial'] = $resolvedSerial;
            }
            if ($resolvedMode !== null) {
                $updates['selection_mode'] = $resolvedMode;
            }

            $winner->update($updates);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'winner.metadata_updated',
                    targetType: 'draw_winner',
                    targetId: $winner->id,
                    beforeState: $before,
                    afterState: $winner->only(array_keys($before))
                );
            }

            $serialChanged = $before['winning_ticket_serial'] !== $winner->winning_ticket_serial;
            $notifId = Uuid::uuid5(Uuid::NAMESPACE_OID, "winner_kyc:{$winner->id}")->toString();

            if ($serialChanged) {
                DB::table('notifications')->where('id', $notifId)->delete();
            }

            $winningTicket = $matchedTicket ?: Ticket::with('user')->where('serial_number', $winner->winning_ticket_serial)->first();
            if ($winningTicket && $winningTicket->user && $winningTicket->source_type !== 'admin_reserve') {
                $winnerUser = $winningTicket->user;
                DB::afterCommit(function () use ($winnerUser, $winner, $draw, $notifId) {
                    if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                        $winnerUser->notify(new WinnerKycNotification($winner, $draw));
                    }
                });
            }

            Cache::forget('knzin_activity_feed');

            return $winner;
        });
    }

    /**
     * Resolve a 2-letter ISO country code from a winner governorate/country string.
     */
    public static function resolveCountryCode(?string $governorate): string
    {
        $clean = trim((string) $governorate);
        if ($clean === '') {
            return 'SD';
        }

        if (preg_match('/^[A-Za-z]{2}$/', $clean)) {
            return strtoupper($clean);
        }

        $lower = mb_strtolower($clean, 'UTF-8');

        $mappings = [
            'SD' => ['sudan', 'السودان', 'الخرطوم', 'ام درمان', 'أمدرمان', 'بورتسودان', 'الجزيرة', 'كسلا', 'عطبرة'],
            'SA' => ['saudi', 'السعودية', 'الرياض', 'جدة', 'مكة', 'الدمام', 'المدينة'],
            'EG' => ['egypt', 'مصر', 'القاهرة', 'الإسكندرية', 'الاسكندرية', 'الجيزة'],
            'AE' => ['uae', 'الإمارات', 'الامارات', 'دبي', 'أبوظبي', 'ابوظبي', 'الشارقة'],
            'QA' => ['qatar', 'قطر', 'الدوحة'],
            'KW' => ['kuwait', 'الكويت'],
            'OM' => ['oman', 'عمان', 'مسقط'],
            'BH' => ['bahrain', 'البحرين', 'المنامة'],
            'JO' => ['jordan', 'الأردن', 'الاردن'],
            'IQ' => ['iraq', 'العراق', 'بغداد', 'البصرة', 'أربيل', 'اربيل', 'الموصل', 'النجف', 'كربلاء', 'السليمانية', 'الأنبار', 'الانبار', 'ذي قار', 'كركوك', 'بابل'],
            'YE' => ['yemen', 'اليمن', 'صنعاء', 'عدن'],
            'SY' => ['syria', 'سوريا', 'دمشق', 'حلب'],
            'LB' => ['lebanon', 'لبنان', 'بيروت'],
            'PS' => ['palestine', 'فلسطين', 'غزة', 'القدس', 'رام الله'],
            'LY' => ['libya', 'ليبيا', 'طرابلس', 'بنغازي'],
            'TN' => ['tunisia', 'تونس'],
            'DZ' => ['algeria', 'الجزائر'],
            'MA' => ['morocco', 'المغرب', 'الرباط', 'الدار البيضاء'],
        ];

        foreach ($mappings as $iso => $keywords) {
            foreach ($keywords as $keyword) {
                if (mb_strpos($lower, $keyword) !== false) {
                    return $iso;
                }
            }
        }

        return 'SD';
    }

    /**
     * Build an 84-card Moving Belt pool of 100% unique #KNZ-... ticket serials from the database,
     * placing the pre-configured (or auto-resolved) winning ticket strictly off-screen at $landingIndex (64).
     * Guaranteed side-effect-free (read-only) on GET requests.
     */
    public function buildBeltPool(Draw $draw, int $totalSlots = 84, int $landingIndex = 64, ?User $actor = null): array
    {
        $totalSlots = max(32, min(160, $totalSlots));
        $landingIndex = max(16, min($totalSlots - 12, $landingIndex));

        $draw->loadMissing(['prize', 'winner.ticket.user']);
        $winner = $draw->winner;

        if (!$winner) {
            $matchedTicket = Ticket::with('user')
                ->where('status', 'active')
                ->where(function ($q) {
                    $q->whereNull('source_type')
                        ->orWhere('source_type', '!=', 'admin_reserve');
                })
                ->inRandomOrder()
                ->first()
                ?: Ticket::with('user')->where('status', 'active')->inRandomOrder()->first();

            $serial = $matchedTicket ? $matchedTicket->serial_number : '#KNZ-2026-4819';
            // Construct an in-memory fallback DrawWinner so GET /belt-pool never mutates the database
            $winner = new DrawWinner([
                'draw_id' => $draw->id,
                'prize_id' => $draw->prize?->id,
                'winning_ticket_serial' => $serial,
                'selection_mode' => 'random_real',
                'winner_masked_name' => $matchedTicket?->user?->name
                    ? (mb_substr($matchedTicket->user->name, 0, 2) . '***')
                    : 'فائز #KNZ •••',
                'winner_governorate' => 'SD',
                'prize_delivered' => false,
                'belt_spin_seconds' => 12,
                'drawn_at' => now(),
            ]);
        }

        $rawWinningSerial = trim((string) $winner->winning_ticket_serial);
        $winningSerial = str_starts_with($rawWinningSerial, '#')
            ? $rawWinningSerial
            : ('#' . $rawWinningSerial);

        $dbSerials = Ticket::where('status', 'active')
            ->whereNotIn('serial_number', [$winningSerial, ltrim($winningSerial, '#')])
            ->inRandomOrder()
            ->limit($totalSlots + 30)
            ->pluck('serial_number')
            ->map(function ($s) {
                $clean = trim((string) $s);
                return str_starts_with($clean, '#') ? $clean : ('#' . $clean);
            })
            ->unique()
            ->values()
            ->all();

        $used = [$winningSerial => true];
        $nonWinnerPool = [];

        foreach ($dbSerials as $serial) {
            if (!isset($used[$serial])) {
                $used[$serial] = true;
                $nonWinnerPool[] = $serial;
            }
        }

        $fallbackCounter = 1041;
        while (count($nonWinnerPool) < ($totalSlots - 1)) {
            $candidate = sprintf('#KNZ-2026-%04d', $fallbackCounter);
            $fallbackCounter += 17;
            if (!isset($used[$candidate])) {
                $used[$candidate] = true;
                $nonWinnerPool[] = $candidate;
            }
        }

        $beltTickets = [];
        $poolCursor = 0;

        for ($i = 0; $i < $totalSlots; $i++) {
            if ($i === $landingIndex) {
                $beltTickets[$i] = $winningSerial;
            } else {
                $beltTickets[$i] = $nonWinnerPool[$poolCursor++];
            }
        }

        return [
            'draw_id' => (string) $draw->id,
            'tier' => (string) $draw->tier,
            'total_slots' => $totalSlots,
            'landing_index' => $landingIndex,
            'belt_tickets' => $beltTickets,
            'winner' => [
                'winning_ticket_serial' => $winningSerial,
                'selection_mode' => (string) ($winner->selection_mode ?: 'targeted'),
                'masked_name' => (string) $winner->winner_masked_name,
                'governorate' => (string) $winner->winner_governorate,
                'country_code' => self::resolveCountryCode((string) $winner->winner_governorate),
                'prize_valuation_usd' => (float) ($draw->prize?->valuation_usd ?? 0),
                'prize_title_ar' => (string) ($draw->prize?->title_ar ?? $draw->title_ar),
                'prize_title_en' => (string) ($draw->prize?->title_en ?? $draw->title_en),
                'belt_spin_seconds' => max(3, min(120, (int) ($winner->belt_spin_seconds ?? 12))),
            ],
        ];
    }

    /**
     * Execute a live Moving-Belt draw spin and publish the winner immediately to #1 in the
     * Last 10 Cash Draw Winners table while preserving the active rolling tier draw.
     */
    public function executeLiveDraw(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($draw, $actor, $auditContext) {
            $lockedDraw = Draw::with(['prize', 'winner.ticket.user'])
                ->where('id', $draw->id)
                ->lockForUpdate()
                ->firstOrFail();

            $winner = $lockedDraw->winner;
            if (!$winner) {
                $winner = $this->updateWinnerMetadata($lockedDraw, [
                    'selection_mode' => 'random_real',
                ], $actor, $auditContext);
            } else {
                $winner->update([
                    'drawn_at' => now(),
                ]);
            }

            $now = now();

            // If this draw is already completed, simply refresh its timestamps so it surfaces at #1
            if ($lockedDraw->status === 'completed') {
                $lockedDraw->update([
                    'is_published' => true,
                    'ends_at' => $now,
                ]);

                Cache::forget('knzin_activity_feed');

                return $lockedDraw->fresh(['prize', 'winner.ticket.user']);
            }

            // Otherwise, preserve the active rolling draw (status = 'active') so the Daily/Weekly/Monthly/Hourly
            // card remains live on /api/v1/draws/active, and atomically upsert a completed broadcast draw
            // snapshot so GET /api/v1/draws/concluded immediately places this winner at #1.
            $snapshotDrawId = Uuid::uuid5(Uuid::NAMESPACE_OID, "live_broadcast_concluded:{$lockedDraw->id}")->toString();
            $snapshotDraw = Draw::where('id', $snapshotDrawId)->lockForUpdate()->first();

            if (!$snapshotDraw) {
                $snapshotDraw = new Draw([
                    'tier' => $lockedDraw->tier,
                    'execution_type' => 'live_broadcast',
                    'title_ar' => $lockedDraw->title_ar,
                    'title_en' => $lockedDraw->title_en,
                    'status' => 'completed',
                    'is_published' => true,
                    'published_at' => $now,
                    'published_by_user_id' => $actor->id,
                    'starts_at' => $lockedDraw->starts_at ?? $now->copy()->subDay(),
                    'ends_at' => $now,
                    'broadcast_url' => $lockedDraw->broadcast_url,
                    'total_eligible_tickets' => (int) $lockedDraw->total_eligible_tickets,
                ]);
                $snapshotDraw->id = $snapshotDrawId;
                $snapshotDraw->save();
            } else {
                $snapshotDraw->update([
                    'tier' => $lockedDraw->tier,
                    'title_ar' => $lockedDraw->title_ar,
                    'title_en' => $lockedDraw->title_en,
                    'status' => 'completed',
                    'is_published' => true,
                    'ends_at' => $now,
                    'broadcast_url' => $lockedDraw->broadcast_url,
                ]);
            }

            $sourcePrize = $lockedDraw->prize;
            $snapshotPrize = Prize::where('draw_id', $snapshotDraw->id)->first();

            if ($sourcePrize) {
                if (!$snapshotPrize) {
                    $snapshotPrize = Prize::create([
                        'draw_id' => $snapshotDraw->id,
                        'title_ar' => $sourcePrize->title_ar,
                        'title_en' => $sourcePrize->title_en,
                        'description_ar' => $sourcePrize->description_ar,
                        'description_en' => $sourcePrize->description_en,
                        'category' => $sourcePrize->category,
                        'valuation_usd_cents' => (int) $sourcePrize->valuation_usd_cents,
                        'display_iqd_label' => $sourcePrize->display_iqd_label,
                        'image_url' => $sourcePrize->image_url,
                    ]);
                } else {
                    $snapshotPrize->update([
                        'title_ar' => $sourcePrize->title_ar,
                        'title_en' => $sourcePrize->title_en,
                        'valuation_usd_cents' => (int) $sourcePrize->valuation_usd_cents,
                        'display_iqd_label' => $sourcePrize->display_iqd_label,
                        'image_url' => $sourcePrize->image_url,
                    ]);
                }
            }

            $snapshotWinner = DrawWinner::where('draw_id', $snapshotDraw->id)->lockForUpdate()->first();
            $cleanSerial = str_starts_with((string) $winner->winning_ticket_serial, '#')
                ? (string) $winner->winning_ticket_serial
                : ('#' . $winner->winning_ticket_serial);
            $spinSeconds = max(3, min(120, (int) ($winner->belt_spin_seconds ?? 12)));

            if (!$snapshotWinner) {
                DrawWinner::create([
                    'draw_id' => $snapshotDraw->id,
                    'prize_id' => $snapshotPrize?->id,
                    'winning_ticket_serial' => $cleanSerial,
                    'selection_mode' => (string) ($winner->selection_mode ?: 'targeted'),
                    'winner_masked_name' => (string) $winner->winner_masked_name,
                    'winner_governorate' => (string) ($winner->winner_governorate ?: 'SD'),
                    'prize_delivered' => (bool) $winner->prize_delivered,
                    'stream_recording_url' => $winner->stream_recording_url,
                    'belt_spin_seconds' => $spinSeconds,
                    'drawn_at' => $now,
                ]);
            } else {
                $snapshotWinner->update([
                    'prize_id' => $snapshotPrize?->id,
                    'winning_ticket_serial' => $cleanSerial,
                    'selection_mode' => (string) ($winner->selection_mode ?: 'targeted'),
                    'winner_masked_name' => (string) $winner->winner_masked_name,
                    'winner_governorate' => (string) ($winner->winner_governorate ?: 'SD'),
                    'prize_delivered' => (bool) $winner->prize_delivered,
                    'stream_recording_url' => $winner->stream_recording_url,
                    'belt_spin_seconds' => $spinSeconds,
                    'drawn_at' => $now,
                ]);
            }

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.completed',
                    targetType: 'draw',
                    targetId: $snapshotDraw->id,
                    beforeState: ['source_draw_id' => $lockedDraw->id],
                    afterState: [
                        'status' => 'completed',
                        'winning_ticket_serial' => $cleanSerial,
                    ]
                );
            }

            Cache::forget('knzin_activity_feed');

            return $snapshotDraw->fresh(['prize', 'winner.ticket.user']);
        });
    }
}

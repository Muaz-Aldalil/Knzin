<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\Draw;
use App\Models\Ticket;
use App\Models\User;
use App\Notifications\LiveDrawAlertNotification;
use App\Support\AdminCapabilities;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Uuid;

class EvaluateDrawAlertsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'notifications:evaluate-draw-alerts';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Evaluate draws concluding within 3 hours and dispatch live stream alerts to ticket holders';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $now = Carbon::now();
        $windowEnd = Carbon::now()->addHours(3);

        // Find published draws ending within the [now, now + 3h] window that have not already concluded
        $draws = Draw::query()
            ->where('is_published', true)
            ->whereIn('status', ['upcoming', 'active'])
            ->whereNull('seed_revealed_at')
            ->whereBetween('ends_at', [$now, $windowEnd])
            ->get();

        $dispatchedCount = 0;
        $imminentCutoff = $now->copy()->addSeconds(60);

        foreach ($draws as $draw) {
            $isImminent60s = $draw->ends_at !== null && $draw->ends_at->lessThanOrEqualTo($imminentCutoff);

            // For imminent draws (<= 60s remaining), notify ALL active users in the app;
            // for standard 3-hour pre-draw reminders, notify active ticket holders + admins.
            $userQuery = User::query()
                ->where('status', 'active')
                ->where('email', '!=', 'reserve-pool@knzin.com');

            if (!$isImminent60s) {
                $userQuery->where(function ($outer) use ($draw) {
                    $outer->whereHas('tickets', function ($q) use ($draw) {
                        $q->where('status', 'active')
                            ->where(function ($sub) {
                                $sub->whereNull('source_type')
                                    ->orWhere('source_type', '!=', 'admin_reserve');
                            });
                        if ($draw->ends_at) {
                            $q->where(function ($timeSub) use ($draw) {
                                $timeSub->whereNull('issued_at')
                                    ->orWhere('issued_at', '<=', $draw->ends_at);
                            });
                        }
                    })
                    ->orWhere('email', AdminCapabilities::PROTECTED_OWNER_EMAIL)
                    ->orWhereHas('adminCapabilities', function ($capQuery) {
                        $capQuery->active();
                    });
                });
            }

            $userQuery
                ->with(['notificationPreferences', 'adminCapabilities'])
                ->chunkById(250, function ($users) use ($draw, $isImminent60s, &$dispatchedCount) {
                    $chunkUserIds = $users->pluck('id')->all();
                    $alertWindow = $isImminent60s ? 'imminent_60s' : '3h';
                    $cycleKey = $draw->ends_at?->timestamp ?? 'active';

                    $expectedIds = [];
                    foreach ($users as $u) {
                        $seed = $isImminent60s
                            ? "draw_imminent_60s:{$draw->id}:{$cycleKey}:{$u->id}"
                            : "draw_15m:{$draw->id}:{$u->id}";
                        $expectedIds[$u->id] = Uuid::uuid5(
                            Uuid::NAMESPACE_OID,
                            $seed
                        )->toString();
                    }

                    // 1. Batch-check existing notifications in a single query per chunk
                    $existingNotifIds = array_flip(
                        DB::table('notifications')
                            ->whereIn('id', array_values($expectedIds))
                            ->pluck('id')
                            ->all()
                    );

                    // 2. Batch-load eligible active tickets for users in this chunk
                    $ticketsQuery = Ticket::whereIn('user_id', $chunkUserIds)
                        ->where('status', 'active')
                        ->where(function ($sub) {
                            $sub->whereNull('source_type')
                                ->orWhere('source_type', '!=', 'admin_reserve');
                        });

                    if ($draw->ends_at) {
                        $ticketsQuery->where(function ($timeSub) use ($draw) {
                            $timeSub->whereNull('issued_at')
                                ->orWhere('issued_at', '<=', $draw->ends_at);
                        });
                    }

                    $eligibleTicketsByUser = $ticketsQuery
                        ->orderBy('issued_at', 'desc')
                        ->get(['user_id', 'serial_number'])
                        ->groupBy('user_id');

                    foreach ($users as $user) {
                        $prefs = $user->notificationPreferences;
                        if ($prefs && ($prefs->unsubscribed_at !== null || $prefs->prize_draw_promotions === false)) {
                            continue;
                        }

                        $notificationId = $expectedIds[$user->id];
                        if (isset($existingNotifIds[$notificationId])) {
                            continue;
                        }

                        $userTickets = $eligibleTicketsByUser->get($user->id);
                        $activeCount = $userTickets ? $userTickets->count() : 0;
                        $isAdminRecipient = $user->isProtectedOwner()
                            || $user->adminCapabilities->where('status', 'active')->isNotEmpty();

                        if (!$isImminent60s && $activeCount <= 0 && !$isAdminRecipient) {
                            continue;
                        }

                        $sampleSerials = $userTickets
                            ? $userTickets
                                ->take(5)
                                ->pluck('serial_number')
                                ->values()
                                ->all()
                            : [];

                        $user->notify(new LiveDrawAlertNotification(
                            $draw,
                            $user,
                            $activeCount,
                            $sampleSerials,
                            $alertWindow
                        ));
                        $dispatchedCount++;
                    }
                });
        }

        $this->info("Processed {$dispatchedCount} live draw alert notifications across {$draws->count()} upcoming draws.");

        return Command::SUCCESS;
    }
}

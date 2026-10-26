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

        // Find published draws ending within the [now, now + 3h] window
        $draws = Draw::query()
            ->where('is_published', true)
            ->whereIn('status', ['upcoming', 'active'])
            ->whereBetween('ends_at', [$now, $windowEnd])
            ->get();

        $dispatchedCount = 0;

        foreach ($draws as $draw) {
            // Stream active users holding eligible active non-reserve tickets (regardless of purchase date before starts_at) + active Admins
            User::query()
                ->where('status', 'active')
                ->where(function ($outer) use ($draw) {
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
                })
                ->with(['notificationPreferences', 'adminCapabilities'])
                ->chunkById(250, function ($users) use ($draw, &$dispatchedCount) {
                    $chunkUserIds = $users->pluck('id')->all();

                    $expectedIds = [];
                    foreach ($users as $u) {
                        $expectedIds[$u->id] = Uuid::uuid5(
                            Uuid::NAMESPACE_OID,
                            "draw_15m:{$draw->id}:{$u->id}"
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

                        if ($activeCount <= 0 && !$isAdminRecipient) {
                            continue;
                        }

                        $sampleSerials = $userTickets
                            ? $userTickets
                                ->take(5)
                                ->pluck('serial_number')
                                ->values()
                                ->all()
                            : [];

                        $user->notify(new LiveDrawAlertNotification($draw, $user, $activeCount, $sampleSerials));
                        $dispatchedCount++;
                    }
                });
        }

        $this->info("Processed {$dispatchedCount} live draw alert notifications across {$draws->count()} upcoming draws.");

        return Command::SUCCESS;
    }
}

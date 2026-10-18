<?php

namespace App\Console\Commands;

use App\Models\Draw;
use App\Models\Ticket;
use App\Models\User;
use App\Notifications\LiveDrawAlertNotification;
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
    protected $description = 'Evaluate draws concluding within 15 minutes and dispatch live stream alerts to ticket holders';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $now = Carbon::now();
        $windowEnd = Carbon::now()->addMinutes(15);

        // Find published draws ending within the [now, now + 15m] window
        $draws = Draw::query()
            ->where('is_published', true)
            ->whereIn('status', ['upcoming', 'active'])
            ->whereBetween('ends_at', [$now, $windowEnd])
            ->get();

        $dispatchedCount = 0;

        foreach ($draws as $draw) {
            // Stream active users holding eligible non-expired, non-reserve tickets for this draw
            User::query()
                ->where('status', 'active')
                ->whereHas('tickets', function ($q) use ($draw) {
                    $q->where('status', 'active')
                        ->where(function ($sub) {
                            $sub->whereNull('source_type')
                                ->orWhere('source_type', '!=', 'admin_reserve');
                        });
                    if ($draw->starts_at) {
                        $q->where('issued_at', '>=', $draw->starts_at);
                    }
                    if ($draw->ends_at) {
                        $q->where('issued_at', '<=', $draw->ends_at);
                    }
                })
                ->with('notificationPreferences')
                ->chunkById(250, function ($users) use ($draw, &$dispatchedCount) {
                    foreach ($users as $user) {
                        $prefs = $user->notificationPreferences;
                        if ($prefs && ($prefs->unsubscribed_at !== null || $prefs->prize_draw_promotions === false)) {
                            continue;
                        }

                        $notificationId = Uuid::uuid5(
                            Uuid::NAMESPACE_OID,
                            "draw_15m:{$draw->id}:{$user->id}"
                        )->toString();

                        // Idempotency check: skip if alert was already dispatched to this user for this draw
                        if (DB::table('notifications')->where('id', $notificationId)->exists()) {
                            continue;
                        }

                        $activeTicketsQuery = Ticket::where('user_id', $user->id)
                            ->where('status', 'active')
                            ->where(function ($sub) {
                                $sub->whereNull('source_type')
                                    ->orWhere('source_type', '!=', 'admin_reserve');
                            });

                        if ($draw->starts_at) {
                            $activeTicketsQuery->where('issued_at', '>=', $draw->starts_at);
                        }
                        if ($draw->ends_at) {
                            $activeTicketsQuery->where('issued_at', '<=', $draw->ends_at);
                        }

                        $activeCount = (clone $activeTicketsQuery)->count();
                        $sampleSerials = (clone $activeTicketsQuery)
                            ->orderBy('issued_at', 'desc')
                            ->limit(5)
                            ->pluck('serial_number')
                            ->all();

                        $user->notify(new LiveDrawAlertNotification($draw, $user, $activeCount, $sampleSerials));
                        $dispatchedCount++;
                    }
                });
        }

        $this->info("Processed {$dispatchedCount} live draw alert notifications across {$draws->count()} upcoming draws.");

        return Command::SUCCESS;
    }
}

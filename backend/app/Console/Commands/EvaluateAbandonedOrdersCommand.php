<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Notifications\AbandonedOrderRecoveryNotification;
use Carbon\Carbon;
use Illuminate\Console\Command;

class EvaluateAbandonedOrdersCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'notifications:evaluate-abandoned-orders';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Evaluate pending orders older than 2 hours and dispatch recovery notifications';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $threshold = Carbon::now()->subHours(2);

        $count = 0;

        // Stream pending orders created at least 2 hours ago in memory-safe chunks (YouTube-scale)
        Order::query()
            ->where('status', 'pending')
            ->where('created_at', '<=', $threshold)
            ->whereNull('recovery_notification_sent_at')
            ->with('user')
            ->chunkById(250, function ($orders) use (&$count) {
                $expectedIds = [];
                foreach ($orders as $o) {
                    $expectedIds[$o->id] = \Ramsey\Uuid\Uuid::uuid5(
                        \Ramsey\Uuid\Uuid::NAMESPACE_OID,
                        "order_abandoned:{$o->id}"
                    )->toString();
                }

                $existingNotifIds = array_flip(
                    \Illuminate\Support\Facades\DB::table('notifications')
                        ->whereIn('id', array_values($expectedIds))
                        ->pluck('id')
                        ->all()
                );

                foreach ($orders as $order) {
                    // Atomic row-level update prevents race conditions across overlapping/concurrent command instances
                    $affected = Order::query()
                        ->where('id', $order->id)
                        ->where('status', 'pending')
                        ->whereNull('recovery_notification_sent_at')
                        ->update(['recovery_notification_sent_at' => Carbon::now()]);

                    if ($affected > 0 && $order->user && !isset($existingNotifIds[$expectedIds[$order->id]])) {
                        $order->user->notify(new AbandonedOrderRecoveryNotification($order));
                        $count++;
                    }
                }
            });

        $this->info("Processed {$count} abandoned order recovery notifications.");

        return Command::SUCCESS;
    }
}

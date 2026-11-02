<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\Draw;
use App\Services\Admin\DrawLifecycleService;
use Illuminate\Console\Command;

class ExecuteAutomatedDraws extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'draws:execute-automated';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Automatically execute due automated_electronic draws whose countdown has expired, publish winners to Last 10, and notify winners to submit KYC claims.';

    public function handle(DrawLifecycleService $drawLifecycle): int
    {
        $dueDraws = Draw::with(['prize', 'winner.ticket.user'])
            ->where('is_published', true)
            ->where('status', '!=', 'completed')
            ->whereNull('seed_revealed_at')
            ->where(function ($q) {
                $q->where('execution_type', 'automated_electronic')
                  ->orWhereHas('winner');
            })
            ->where('ends_at', '<=', now())
            ->get();

        $executedCount = 0;

        foreach ($dueDraws as $draw) {
            $drawLifecycle->executeAutomatedDraw($draw, [
                'rollover_window' => false,
            ]);
            $executedCount++;
        }

        $this->info("Executed {$executedCount} due automated draw(s).");

        return self::SUCCESS;
    }
}

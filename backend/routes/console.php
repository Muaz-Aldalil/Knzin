<?php

declare(strict_types=1);

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote')->hourly();

// Phase 7: Scheduled hourly run for 48h order TTL expiration
Schedule::command('orders:expire-pending')->hourly()->withoutOverlapping(30);

// Feature 005: Scheduled reconciliation for asynchronous ticket generation
Schedule::command('knzin:reconcile-ticket-generation')->everyFiveMinutes()->withoutOverlapping(10);

// Feature 006: Scheduled hourly maturation & reconciliation for affiliate sales commissions
Schedule::command('knzin:mature-commissions')->hourly()->withoutOverlapping(30);
Schedule::command('knzin:reconcile-commissions')->hourly()->withoutOverlapping(30);

// Feature 007: Scheduled reconciliation for dropped payment transactions
Schedule::command('payments:reconcile')->everyFiveMinutes()->withoutOverlapping(10);

// Feature 009: Scheduled evaluator for abandoned pending orders (every 10 minutes)
Schedule::command('notifications:evaluate-abandoned-orders')->everyTenMinutes()->withoutOverlapping(10);

// Feature 009: Scheduled evaluator for live draw stream alerts (every 5 minutes)
Schedule::command('notifications:evaluate-draw-alerts')->everyFiveMinutes()->withoutOverlapping(5);

// Feature 009: Scheduled evaluator for course mission inactivity reminders (hourly)
Schedule::command('notifications:evaluate-mission-reminders')->hourly()->withoutOverlapping(30);

// Feature 009: Scheduled daily retention cleanup for read notifications (> 60 days)
Schedule::command('notifications:prune-read')->dailyAt('03:00')->withoutOverlapping(60);

// Feature 031: Scheduled automated electronic draw execution & winner KYC notification dispatch
Schedule::command('draws:execute-automated')->everyMinute()->withoutOverlapping(5);

// Hostinger Cloud/Business hPanel Cron Mode:
// When QUEUE_WORK_VIA_SCHEDULER=true (no Supervisor daemon available), `schedule:run`
// drains queued jobs every minute safely without overlapping.
if (filter_var(config('queue.work_via_scheduler', false), FILTER_VALIDATE_BOOLEAN)) {
    Schedule::command('queue:work --stop-when-empty --max-time=50 --tries=3')
        ->everyMinute()
        ->withoutOverlapping(2);
}




<?php

declare(strict_types=1);

namespace App\Providers;

use App\Http\Controllers\Admin\AdminAnalyticsController;
use App\Http\Controllers\DrawController;
use App\Models\AffiliateLedgerEntry;
use App\Models\AffiliatePayout;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Order;
use App\Models\Prize;
use App\Models\User;
use App\Services\ApprovalRegistryService;
use App\Services\ApprovalRegistryServiceInterface;
use App\Services\CoPrizeApprovalProviderInterface;
use App\Services\DatabaseCoPrizeApprovalProvider;
use App\Support\AdminCapabilities;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(
            CoPrizeApprovalProviderInterface::class,
            DatabaseCoPrizeApprovalProvider::class
        );

        $this->app->bind(
            ApprovalRegistryServiceInterface::class,
            ApprovalRegistryService::class
        );

        $this->app->bind(
            \App\Services\AffiliateCoPrizeServiceInterface::class,
            \App\Services\AffiliateCoPrizeService::class
        );

        $this->app->singleton(
            \Illuminate\Notifications\Channels\DatabaseChannel::class,
            \App\Channels\DatabaseChannel::class
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Define persistent Admin authorization gates for all six approved capabilities under least privilege model
        foreach (AdminCapabilities::ALL as $capability) {
            Gate::define($capability, function (?User $user) use ($capability) {
                return $user !== null && $user->hasCapability($capability);
            });
        }

        RateLimiter::for('admin', function ($request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });

        // Shared 5-attempts-per-15-minute brute-force budget across Stripe key rotation & gateway pause/resume
        RateLimiter::for('stripe-vault-mutation', function ($request) {
            $ownerKey = $request->user()?->id ?: $request->ip();

            return Limit::perMinutes(15, 5)->by('stripe_vault:' . $ownerKey);
        });

        \Laravel\Sanctum\Sanctum::authenticateAccessTokensUsing(function ($accessToken, bool $isValid): bool {
            if (!$isValid) {
                return false;
            }

            return !in_array($accessToken->name, ['admin_challenge_token', 'learner_remember_token'], true);
        });

        if ($this->app->environment('production')) {
            \Illuminate\Support\Facades\URL::forceScheme('https');
        }

        // Automatically populate indexed `notifications.category` column on every DatabaseNotification save
        DatabaseNotification::saving(static function (DatabaseNotification $notification): void {
            static $hasCategoryCol = null;
            if ($hasCategoryCol !== true) {
                try {
                    $exists = Schema::hasColumn('notifications', 'category');
                    if ($exists) {
                        $hasCategoryCol = true;
                    } else {
                        return;
                    }
                } catch (\Throwable) {
                    return;
                }
            }

            if ($notification->getAttribute('category') === null && is_array($notification->data)) {
                $cat = $notification->data['category'] ?? null;
                if (is_string($cat) && trim($cat) !== '') {
                    $notification->setAttribute('category', substr(trim($cat), 0, 64));
                }
            }
        });

        // Automatically invalidate short-TTL public draw & admin analytics caches on model mutations
        $flushDrawsAndAnalytics = static function (): void {
            DrawController::flushPublicDrawCaches();
            AdminAnalyticsController::flushAnalyticsCache();
        };

        Draw::saved($flushDrawsAndAnalytics);
        Draw::deleted($flushDrawsAndAnalytics);
        Prize::saved($flushDrawsAndAnalytics);
        Prize::deleted($flushDrawsAndAnalytics);
        DrawWinner::saved($flushDrawsAndAnalytics);
        DrawWinner::deleted($flushDrawsAndAnalytics);

        $flushAnalyticsOnly = static function (): void {
            AdminAnalyticsController::flushAnalyticsCache();
        };

        Order::saved($flushAnalyticsOnly);
        Order::deleted($flushAnalyticsOnly);
        AffiliateLedgerEntry::saved($flushAnalyticsOnly);
        AffiliatePayout::saved($flushAnalyticsOnly);
        AffiliatePayout::deleted($flushAnalyticsOnly);
    }
}

<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use App\Http\Requests\Admin\AdminFormRequest;
use App\Models\AdminBroadcast;
use App\Models\User;
use App\Notifications\AdminBroadcastNotification;
use App\Services\Admin\AdminAuditWriter;
use App\Support\AdminCapabilities;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminBroadcastController extends ApiController
{
    public const CACHE_KEY_SEGMENT_COUNTS = 'admin_broadcast_segment_counts_v1';

    public const CANONICAL_SEGMENTS = [
        'all_learners',
        'course_buyers',
        'ticket_holders',
        'active_draw_ticket_holders',
        'affiliates',
    ];

    public function __construct(
        private readonly AdminAuditWriter $auditWriter = new AdminAuditWriter()
    ) {
    }

    /**
     * Apply one of the 5 canonical audience segment filters to a User query in-place.
     * Includes all active signed-up users and administrators (excluding only internal
     * synthetic system seeds, merged legacy rows, and unverified temporary guest previews).
     */
    private function applySegmentFilter(Builder $query, string $segment): void
    {
        $excludedEmails = app()->environment('testing')
            ? ['admin@knzin.com', 'reserve-pool@knzin.com', 'demo@knzin.com', 'student@knzin.com', 'alifaraj_affiliate@knzin.com']
            : AdminBroadcastNotification::SYNTHETIC_SYSTEM_EMAILS;

        $query->where('status', 'active')
            ->whereNull('merged_into_user_id')
            ->whereNotIn('email', $excludedEmails)
            ->whereNotIn('learner_code', ['LRN-ADMPOOL', 'LRN-5QQD1G'])
            ->where('email', 'not like', '%.test')
            ->where(function (Builder $q) {
                $q->where('auth_provider', '!=', 'guest')
                    ->orWhereNotNull('email_verified_at')
                    ->orWhere('email', AdminCapabilities::PROTECTED_OWNER_EMAIL)
                    ->orWhereHas('adminCapabilities', function (Builder $cap) {
                        $cap->where('status', 'active');
                    })
                    ->orWhereHas('orders', function (Builder $ord) {
                        $ord->where('status', 'completed');
                    })
                    ->orWhereHas('courseEntitlements', function (Builder $ent) {
                        $ent->where('status', 'active');
                    });
            });

        if (config('mail.default') === 'smtp' || !app()->environment('testing')) {
            foreach (AdminBroadcastNotification::NON_ROUTABLE_EMAIL_SUFFIXES as $suffix) {
                $query->where('email', 'not like', '%' . $suffix);
            }
            foreach (AdminBroadcastNotification::NON_ROUTABLE_KNZIN_PATTERNS as $pattern) {
                $query->where('email', 'not like', $pattern);
            }
        }

        match ($segment) {
            'course_buyers' => $query->where(function (Builder $q) {
                $q->whereHas('orders', function (Builder $ord) {
                    $ord->where('status', 'completed');
                })->orWhereHas('courseEntitlements', function (Builder $ent) {
                    $ent->where('status', 'active');
                });
            }),
            'ticket_holders' => $query->whereHas('tickets', function (Builder $q) {
                $q->where(function (Builder $sub) {
                    $sub->whereNull('source_type')
                        ->orWhere('source_type', '!=', 'admin_reserve');
                });
            }),
            'active_draw_ticket_holders' => $query->whereHas('tickets', function (Builder $q) {
                $q->where('status', 'active')
                    ->where(function (Builder $sub) {
                        $sub->whereNull('source_type')
                            ->orWhere('source_type', '!=', 'admin_reserve');
                    });
            }),
            'affiliates' => $query->where(function (Builder $q) {
                $q->whereHas('referredUsers')
                    ->orWhereHas('referralAttributions')
                    ->orWhereHas('affiliateLedgerEntries')
                    ->orWhereHas('affiliateProfile');
            }),
            default => null,
        };
    }

    /**
     * Apply optional search filter on email, display_name, or learner_code in-place.
     */
    private function applySearchFilter(Builder $query, ?string $search): void
    {
        $term = trim((string) ($search ?? ''));
        if ($term === '') {
            return;
        }

        $query->where(function (Builder $q) use ($term) {
            $q->where('email', 'like', "%{$term}%")
                ->orWhere('display_name', 'like', "%{$term}%")
                ->orWhere('learner_code', 'like', "%{$term}%");
        });
    }

    /**
     * Build subscriber aggregate subqueries (counts and USD total spent) in-place.
     */
    private function withSubscriberAggregates(Builder $query): void
    {
        $query
            ->with('notificationPreferences')
            ->withCount([
                'tickets as active_tickets_count' => function (Builder $q) {
                    $q->where('status', 'active')
                        ->where(function (Builder $sub) {
                            $sub->whereNull('source_type')
                                ->orWhere('source_type', '!=', 'admin_reserve');
                        });
                },
                'tickets as total_tickets_count' => function (Builder $q) {
                    $q->where(function (Builder $sub) {
                        $sub->whereNull('source_type')
                            ->orWhere('source_type', '!=', 'admin_reserve');
                    });
                },
                'orders as completed_orders_count' => function (Builder $q) {
                    $q->where('status', 'completed');
                },
                'referredUsers as referred_users_count',
                'referralAttributions as referral_attributions_count',
                'affiliateLedgerEntries as affiliate_ledger_entries_count',
            ])
            ->withSum([
                'orders as total_spent_cents' => function (Builder $q) {
                    $q->where('status', 'completed');
                },
            ], 'total_amount_cents');
    }

    /**
     * Count audience size for a single canonical segment.
     */
    private function countSegmentAudience(string $segment): int
    {
        $query = User::query();
        $this->applySegmentFilter($query, $segment);

        return $query->count();
    }

    /**
     * Determine whether at least one selected broadcast channel is permitted for this recipient.
     *
     * @param array<int, string> $channels
     */
    private function recipientAllowsSelectedChannels(User $recipient, array $channels): bool
    {
        if (in_array('in_app', $channels, true) && $recipient->allowsNotificationCategory('admin_broadcasts', false, 'database')) {
            return true;
        }

        if (in_array('email', $channels, true)) {
            $email = strtolower(trim((string) $recipient->email));
            $canSendSmtp = config('mail.default') !== 'smtp'
                || ($email !== '' && !AdminBroadcastNotification::isNonRoutableSyntheticEmail($email));

            if ($canSendSmtp && $recipient->allowsNotificationCategory('admin_broadcasts', false, 'mail')) {
                return true;
            }
        }

        return false;
    }

    /**
     * Sanitize CSV cell against OWASP spreadsheet formula injection.
     */
    public static function sanitizeCsvCell(?string $value): string
    {
        $clean = (string) ($value ?? '');
        if ($clean !== '' && in_array($clean[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'" . $clean;
        }

        return $clean;
    }

    /**
     * List paginated broadcast campaign history.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 20)));
        $paginator = AdminBroadcast::query()
            ->with('adminUser:id,email,display_name')
            ->orderByDesc('created_at')
            ->paginate($perPage);

        $items = collect($paginator->items())->map(function (AdminBroadcast $broadcast) {
            return [
                'id' => (string) $broadcast->id,
                'title_ar' => $broadcast->title_ar,
                'title_en' => $broadcast->title_en,
                'body_ar' => $broadcast->body_ar,
                'body_en' => $broadcast->body_en,
                'target_segment' => $broadcast->target_segment ?: 'all_learners',
                'channels' => (array) ($broadcast->channels ?? ['in_app', 'email']),
                'sent_count' => (int) $broadcast->sent_count,
                'admin_email' => $broadcast->adminUser?->email,
                'created_at' => $broadcast->created_at?->toIso8601String(),
            ];
        })->values();

        return response()->json([
            'status' => 'success',
            'data' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    /**
     * Dispatch a segmented administrative announcement broadcast.
     */
    public function store(Request $request): JsonResponse
    {
        if (function_exists('set_time_limit')) {
            @set_time_limit(180);
        }

        $validated = $request->validate([
            'title_ar' => 'required|string|max:255',
            'title_en' => 'required|string|max:255',
            'body_ar' => 'required|string',
            'body_en' => 'required|string',
            'target_segment' => 'nullable|string|in:' . implode(',', self::CANONICAL_SEGMENTS),
            'channels' => 'required|array|min:1',
            'channels.*' => 'required|string|in:in_app,email',
        ]);

        $admin = $request->user();
        $segment = $validated['target_segment'] ?? 'all_learners';
        $titleAr = trim(strip_tags($validated['title_ar']));
        $titleEn = trim(strip_tags($validated['title_en']));
        $bodyAr = trim(strip_tags($validated['body_ar']));
        $bodyEn = trim(strip_tags($validated['body_en']));
        $channels = array_values(array_unique($validated['channels']));

        $broadcast = DB::transaction(function () use ($admin, $titleAr, $titleEn, $bodyAr, $bodyEn, $segment, $channels) {
            return AdminBroadcast::create([
                'id' => (string) Str::uuid(),
                'admin_user_id' => $admin->id,
                'title_ar' => $titleAr,
                'title_en' => $titleEn,
                'body_ar' => $bodyAr,
                'body_en' => $bodyEn,
                'target_segment' => $segment,
                'channels' => $channels,
                'sent_count' => 0,
            ]);
        });

        $sentCount = 0;
        $deferSyncMail = config('queue.default') === 'sync'
            && !app()->runningUnitTests()
            && !(\Illuminate\Support\Facades\Notification::getFacadeRoot() instanceof \Illuminate\Support\Testing\Fakes\NotificationFake);
        /** @var array<int, User> $deferredMailRecipients */
        $deferredMailRecipients = [];

        $recipientQuery = User::query();
        $this->applySegmentFilter($recipientQuery, $segment);

        $recipientQuery
            ->with('notificationPreferences')
            ->chunkById(250, function ($recipients) use (
                $broadcast,
                $channels,
                $deferSyncMail,
                &$deferredMailRecipients,
                &$sentCount
            ) {
                $expectedIds = [];
                foreach ($recipients as $r) {
                    $expectedIds[$r->id] = \Ramsey\Uuid\Uuid::uuid5(
                        \Ramsey\Uuid\Uuid::NAMESPACE_OID,
                        "broadcast:{$broadcast->id}:{$r->id}"
                    )->toString();
                }

                $existingIds = array_flip(
                    DB::table('notifications')
                        ->whereIn('id', array_values($expectedIds))
                        ->pluck('id')
                        ->all()
                );

                foreach ($recipients as $recipient) {
                    if (!$this->recipientAllowsSelectedChannels($recipient, $channels)) {
                        continue;
                    }

                    if (isset($existingIds[$expectedIds[$recipient->id]])) {
                        continue;
                    }

                    if ($deferSyncMail) {
                        $dispatchedAnyChannel = false;

                        if (
                            in_array('in_app', $channels, true)
                            && $recipient->allowsNotificationCategory('admin_broadcasts', false, 'database')
                        ) {
                            try {
                                $recipient->notifyNow(new AdminBroadcastNotification($broadcast, $recipient), ['database']);
                                $dispatchedAnyChannel = true;
                            } catch (\Throwable) {
                                // Ignore duplicate database notification error
                            }
                        }

                        if (in_array('email', $channels, true)) {
                            $email = strtolower(trim((string) $recipient->email));
                            $canSendSmtp = config('mail.default') !== 'smtp'
                                || ($email !== '' && !AdminBroadcastNotification::isNonRoutableSyntheticEmail($email));

                            if ($canSendSmtp && $recipient->allowsNotificationCategory('admin_broadcasts', false, 'mail')) {
                                $deferredMailRecipients[] = $recipient;
                                $dispatchedAnyChannel = true;
                            }
                        }

                        if ($dispatchedAnyChannel) {
                            $sentCount++;
                        }

                        continue;
                    }

                    try {
                        $recipient->notify(new AdminBroadcastNotification($broadcast, $recipient));
                        $sentCount++;
                    } catch (\Throwable $e) {
                        \Illuminate\Support\Facades\Log::warning('Admin broadcast mail delivery fallback for recipient', [
                            'recipient_id' => $recipient->id,
                            'broadcast_id' => $broadcast->id,
                            'error' => $e->getMessage(),
                        ]);
                        if (in_array('in_app', $channels, true) && $recipient->allowsNotificationCategory('admin_broadcasts', false, 'database')) {
                            try {
                                $recipient->notifyNow(new AdminBroadcastNotification($broadcast, $recipient), ['database']);
                                $sentCount++;
                            } catch (\Throwable) {
                                // Ignore duplicate database notification error
                            }
                        }
                    }
                }
            });

        if ($deferredMailRecipients !== []) {
            app()->terminating(static function () use ($broadcast, $deferredMailRecipients): void {
                if (function_exists('fastcgi_finish_request')) {
                    @fastcgi_finish_request();
                }

                foreach ($deferredMailRecipients as $mailRecipient) {
                    try {
                        $mailRecipient->notifyNow(new AdminBroadcastNotification($broadcast, $mailRecipient), ['mail']);
                    } catch (\Throwable $firstError) {
                        usleep(300_000);
                        try {
                            $mailRecipient->notifyNow(new AdminBroadcastNotification($broadcast, $mailRecipient), ['mail']);
                        } catch (\Throwable $retryError) {
                            \Illuminate\Support\Facades\Log::warning('Admin broadcast deferred mail delivery failed after retry', [
                                'recipient_id' => $mailRecipient->id,
                                'broadcast_id' => $broadcast->id,
                                'first_error' => $firstError->getMessage(),
                                'retry_error' => $retryError->getMessage(),
                            ]);
                        }
                    }
                }
            });
        }

        $broadcast->update(['sent_count' => $sentCount]);

        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);
        $this->auditWriter->record(
            context: $auditContext,
            action: 'notification.broadcast_sent',
            targetType: 'admin_broadcast',
            targetId: (string) $broadcast->id,
            outcome: 'success',
            beforeState: null,
            afterState: [
                'target_segment' => $segment,
                'channels' => $channels,
                'sent_count' => $sentCount,
            ],
            requireTransaction: false
        );

        return response()->json([
            'status' => 'success',
            'data' => [
                'broadcast_id' => (string) $broadcast->id,
                'sent_count' => $sentCount,
                'target_segment' => $segment,
                'channels' => $channels,
            ],
        ], 201);
    }

    /**
     * List paginated email subscribers with 5-segment KPI counts.
     */
    public function subscribers(Request $request): JsonResponse
    {
        $request->validate([
            'segment' => 'nullable|string|in:' . implode(',', self::CANONICAL_SEGMENTS),
            'search' => 'nullable|string|max:255',
            'per_page' => 'nullable|integer|min:1|max:100',
            'page' => 'nullable|integer|min:1',
        ]);

        $segment = (string) $request->query('segment', 'all_learners');
        $search = $request->query('search');
        $perPage = min(100, max(1, (int) $request->query('per_page', 20)));

        $mailMode = (string) config('mail.default', 'log');
        $cacheKey = $mailMode === 'log'
            ? self::CACHE_KEY_SEGMENT_COUNTS
            : self::CACHE_KEY_SEGMENT_COUNTS . '_' . $mailMode;

        $segmentCounts = Cache::remember($cacheKey, 60, function (): array {
            return [
                'all_learners' => $this->countSegmentAudience('all_learners'),
                'course_buyers' => $this->countSegmentAudience('course_buyers'),
                'ticket_holders' => $this->countSegmentAudience('ticket_holders'),
                'active_draw_ticket_holders' => $this->countSegmentAudience('active_draw_ticket_holders'),
                'affiliates' => $this->countSegmentAudience('affiliates'),
            ];
        });

        $query = User::query();
        $this->applySegmentFilter($query, $segment);
        $this->applySearchFilter($query, is_string($search) ? $search : null);
        $this->withSubscriberAggregates($query);
        $query->orderByDesc('created_at');

        $paginator = $query->paginate($perPage);

        $subscribers = collect($paginator->items())->map(function (User $user) {
            $marketingSubscribed = $user->allowsNotificationCategory('admin_broadcasts');
            $spentCents = (int) ($user->total_spent_cents ?? 0);
            $isAffiliate = ((int) ($user->referred_users_count ?? 0) > 0)
                || ((int) ($user->referral_attributions_count ?? 0) > 0)
                || ((int) ($user->affiliate_ledger_entries_count ?? 0) > 0);

            return [
                'id' => (string) $user->id,
                'learner_code' => $user->learner_code,
                'email' => $user->email,
                'display_name' => $user->display_name,
                'status' => $user->status,
                'marketing_subscribed' => $marketingSubscribed,
                'active_tickets_count' => (int) ($user->active_tickets_count ?? 0),
                'total_tickets_count' => (int) ($user->total_tickets_count ?? 0),
                'completed_orders_count' => (int) ($user->completed_orders_count ?? 0),
                'total_spent_cents' => $spentCents,
                'total_spent_usd' => number_format($spentCents / 100, 2, '.', ''),
                'is_affiliate' => $isAffiliate,
                'created_at' => $user->created_at?->toIso8601String(),
            ];
        })->values();

        return response()->json([
            'status' => 'success',
            'data' => [
                'subscribers' => $subscribers,
                'segment_counts' => $segmentCounts,
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'segment' => $segment,
                ],
            ],
        ]);
    }

    /**
     * Stream a UTF-8 BOM CSV export of the selected subscriber segment with OWASP formula sanitization.
     */
    public function exportSubscribersCsv(Request $request): StreamedResponse
    {
        $request->validate([
            'segment' => 'nullable|string|in:' . implode(',', self::CANONICAL_SEGMENTS),
            'search' => 'nullable|string|max:255',
        ]);

        $segment = (string) $request->query('segment', 'all_learners');
        $search = $request->query('search');
        $dateSlug = \App\Support\KsaTime::now()->format('Y-m-d');
        $filename = "knzin-subscribers-{$segment}-{$dateSlug}.csv";

        $auditContext = AdminFormRequest::fromRequest($request, AdminCapabilities::MANAGE_PLATFORM_SETTINGS);
        $this->auditWriter->record(
            context: $auditContext,
            action: 'notification.subscribers_exported',
            targetType: 'subscriber_segment',
            targetId: $segment,
            outcome: 'success',
            beforeState: null,
            afterState: [
                'segment' => $segment,
                'search' => $search,
            ],
            requireTransaction: false
        );

        $query = User::query();
        $this->applySegmentFilter($query, $segment);
        $this->applySearchFilter($query, is_string($search) ? $search : null);
        $this->withSubscriberAggregates($query);

        return response()->streamDownload(function () use ($query) {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            // Write 3-byte UTF-8 BOM for Excel Arabic compatibility
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'learner_code',
                'email',
                'display_name',
                'status',
                'marketing_subscribed',
                'active_tickets_count',
                'completed_orders_count',
                'total_spent_usd',
                'registered_at',
            ]);

            $query->chunkById(500, function ($users) use ($handle) {
                foreach ($users as $user) {
                    $marketingSubscribed = $user->allowsNotificationCategory('admin_broadcasts');
                    $spentCents = (int) ($user->total_spent_cents ?? 0);

                    fputcsv($handle, [
                        self::sanitizeCsvCell($user->learner_code),
                        self::sanitizeCsvCell($user->email),
                        self::sanitizeCsvCell($user->display_name),
                        self::sanitizeCsvCell($user->status),
                        $marketingSubscribed ? 'yes' : 'no',
                        (int) ($user->active_tickets_count ?? 0),
                        (int) ($user->completed_orders_count ?? 0),
                        '$' . number_format($spentCents / 100, 2, '.', ''),
                        $user->created_at?->toIso8601String() ?? '',
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }
}

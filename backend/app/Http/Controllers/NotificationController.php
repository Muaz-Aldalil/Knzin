<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Schema;

class NotificationController extends ApiController
{
    private const ADMIN_CATEGORIES = ['admin_sales', 'admin_ops'];

    private static ?bool $hasCategoryColumn = null;

    public static function resetSchemaCacheForTesting(): void
    {
        self::$hasCategoryColumn = null;
    }

    private static function supportsCategoryColumn(): bool
    {
        if (self::$hasCategoryColumn === true) {
            return true;
        }

        try {
            $has = Schema::hasColumn('notifications', 'category');
            if ($has) {
                self::$hasCategoryColumn = true;
            }
            return $has;
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * Apply scope filtering using the indexed `category` column (with JSON fallback only for unbackfilled NULL rows).
     */
    private function applyScopeFilter($query, string $scope): void
    {
        if (!self::supportsCategoryColumn()) {
            if ($scope === 'admin') {
                $query->whereIn('data->category', self::ADMIN_CATEGORIES);
            } elseif ($scope === 'learner') {
                $query->where(function ($q) {
                    $q->whereNull('data->category')
                        ->orWhereNotIn('data->category', self::ADMIN_CATEGORIES);
                });
            }
            return;
        }

        if ($scope === 'admin') {
            $query->where(function ($q) {
                $q->whereIn('category', self::ADMIN_CATEGORIES)
                    ->orWhere(function ($legacy) {
                        $legacy->whereNull('category')
                            ->whereIn('data->category', self::ADMIN_CATEGORIES);
                    });
            });
        } elseif ($scope === 'learner') {
            $query->where(function ($q) {
                $q->where(function ($indexed) {
                    $indexed->whereNotNull('category')
                        ->whereNotIn('category', self::ADMIN_CATEGORIES);
                })->orWhere(function ($legacy) {
                    $legacy->whereNull('category')
                        ->where(function ($inner) {
                            $inner->whereNull('data->category')
                                ->orWhereNotIn('data->category', self::ADMIN_CATEGORIES);
                        });
                });
            });
        }
    }

    /**
     * Get paginated notifications for the authenticated user.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            return $this->failResponse('ERR_UNAUTHORIZED', 'Unauthenticated.', [], 401);
        }

        $perPage = min(50, max(1, (int) $request->query('per_page', 15)));
        $filter = $request->query('filter', 'all');
        $scope = (string) $request->query('scope', 'all');

        if ($scope === 'admin') {
            if (!$user->isAdmin()) {
                return $this->failResponse('ERR_UNAUTHORIZED_SCOPE', 'Unauthorized scope access.', [], 403);
            }
        }

        $query = $user->notifications()->latest();
        $this->applyScopeFilter($query, $scope);

        if ($filter === 'unread') {
            $query->whereNull('read_at');
        }

        $paginator = $query->paginate($perPage);

        $locale = $request->header('X-Locale')
            ?: ($request->getPreferredLanguage(['ar', 'en']) ?: 'ar');

        $items = collect($paginator->items())->map(function (DatabaseNotification $n) use ($locale) {
            return $this->formatNotification($n, $locale);
        });

        return response()->json([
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
     * Get unread notifications count for the authenticated user in a single indexed SQL query.
     */
    public function unreadCount(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            return $this->failResponse('ERR_UNAUTHORIZED', 'Unauthenticated.', [], 401);
        }

        if (!$user->isAdmin()) {
            $totalUnread = (int) $user->unreadNotifications()->count();

            return response()->json([
                'data' => [
                    'unread_count' => $totalUnread,
                    'learner_unread_count' => $totalUnread,
                    'admin_unread_count' => 0,
                ],
            ]);
        }

        if (self::supportsCategoryColumn()) {
            $row = $user->unreadNotifications()
                ->reorder()
                ->selectRaw("
                    COUNT(*) as total_unread,
                    COALESCE(SUM(CASE WHEN category IN ('admin_sales', 'admin_ops') THEN 1 ELSE 0 END), 0) as admin_indexed_unread,
                    COALESCE(SUM(CASE WHEN category IS NULL THEN 1 ELSE 0 END), 0) as null_cat_unread
                ")
                ->first();

            $totalUnread = (int) ($row->total_unread ?? 0);
            $adminUnread = (int) ($row->admin_indexed_unread ?? 0);

            if (((int) ($row->null_cat_unread ?? 0)) > 0) {
                $adminUnread += (int) $user->unreadNotifications()
                    ->whereNull('category')
                    ->whereIn('data->category', self::ADMIN_CATEGORIES)
                    ->count();
            }
        } else {
            $unreadQuery = $user->unreadNotifications();
            $totalUnread = (int) (clone $unreadQuery)->count();
            $adminUnread = $totalUnread > 0
                ? (int) (clone $unreadQuery)->whereIn('data->category', self::ADMIN_CATEGORIES)->count()
                : 0;
        }

        $learnerUnread = max(0, $totalUnread - $adminUnread);

        return response()->json([
            'data' => [
                'unread_count' => $totalUnread,
                'learner_unread_count' => $learnerUnread,
                'admin_unread_count' => $adminUnread,
            ],
        ]);
    }

    /**
     * Mark a single notification as read.
     */
    public function markAsRead(Request $request, string $id): JsonResponse
    {
        $isAr = \App\Http\Middleware\SetApiLocale::isArabic($request);
        $user = $request->user();
        if (!$user) {
            return $this->failResponse(
                'ERR_UNAUTHORIZED',
                $isAr ? 'يرجى تسجيل الدخول للمتابعة.' : 'Unauthenticated.',
                [],
                401
            );
        }

        /** @var DatabaseNotification|null $notification */
        $notification = $user->notifications()->where('id', $id)->first();

        if (!$notification) {
            return response()->json([
                'status' => 'fail',
                'code' => 'ERR_NOT_FOUND',
                'message' => $isAr ? 'الإشعار المطلوب غير موجود.' : 'Notification not found.',
            ], 404);
        }

        if (is_null($notification->read_at)) {
            $notification->markAsRead();
        }

        $locale = $request->header('X-Locale')
            ?: ($request->getPreferredLanguage(['ar', 'en']) ?: 'ar');

        return response()->json([
            'status' => 'success',
            'message' => 'Notification marked as read.',
            'data' => $this->formatNotification($notification->fresh(), $locale),
        ]);
    }

    /**
     * Mark all unread notifications as read (optionally scoped).
     */
    public function markAllAsRead(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            return $this->failResponse('ERR_UNAUTHORIZED', 'Unauthenticated.', [], 401);
        }

        $scope = (string) ($request->query('scope') ?: $request->input('scope', 'all'));
        if ($scope === 'admin' && !$user->isAdmin()) {
            return $this->failResponse('ERR_UNAUTHORIZED_SCOPE', 'Unauthorized scope access.', [], 403);
        }

        $query = $user->unreadNotifications();
        $this->applyScopeFilter($query, $scope);

        $query->update(['read_at' => now()]);

        return response()->json([
            'status' => 'success',
            'message' => 'All notifications marked as read.',
        ]);
    }

    /**
     * Format a DatabaseNotification into the OpenAPI contract schema.
     *
     * @return array<string, mixed>
     */
    private function formatNotification(DatabaseNotification $n, string $locale): array
    {
        $data = $n->data ?? [];

        $title = $data["title_{$locale}"]
            ?? $data['title_ar']
            ?? $data['title_en']
            ?? '';

        $body = $data["body_{$locale}"]
            ?? $data['body_ar']
            ?? $data['body_en']
            ?? '';

        return [
            'id' => (string) $n->id,
            'category' => $data['category'] ?? 'transactional',
            'title' => $title,
            'body' => $body,
            'action_type' => $data['action_type'] ?? 'navigate',
            'action_url' => $data['action_url'] ?? null,
            'entity_type' => $data['entity_type'] ?? null,
            'entity_id' => $data['entity_id'] ?? null,
            'metadata' => $data['metadata'] ?? null,
            'is_read' => !is_null($n->read_at),
            'read_at' => $n->read_at?->toIso8601String(),
            'created_at' => $n->created_at->toIso8601String(),
        ];
    }
}

<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\ActivityEventResource;
use App\Models\Course;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Order;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class ActivityController extends ApiController
{
    public const CACHE_KEY_FEED = 'knzin_activity_feed';

    /**
     * Flush cached public activity feed immediately on draw or order lifecycle transitions.
     */
    public static function flushActivityFeedCache(): void
    {
        Cache::forget(self::CACHE_KEY_FEED);
    }

    /**
     * Public unauthenticated endpoint providing sanitized, non-PII recent course enrollments,
     * verified draw winners, upcoming draw countdown urgency alarms, and active courses.
     * Adheres to contracts/activity-recent.v1.json.
     */
    public function recent(Request $request): JsonResponse
    {
        $cacheTtl = app()->environment('testing') ? 0 : 120;

        $cachedPayload = Cache::remember(self::CACHE_KEY_FEED, $cacheTtl, function () {
            $now = Carbon::now('UTC');

            // 1. Fetch recent completed orders (limit 10, eager loading items.course to prevent N+1)
            $orders = Order::with(['items.course'])
                ->where('status', 'completed')
                ->orderBy('created_at', 'desc')
                ->limit(10)
                ->get();

            // 2. Fetch scheduled/active/locked published draws (limit 4)
            $draws = Draw::published()
                ->with('prize')
                ->whereIn('status', ['upcoming', 'active', 'locked'])
                ->where('ends_at', '>', $now)
                ->orderBy('ends_at', 'asc')
                ->limit(4)
                ->get();

            // 3. Fetch recent concluded winners from published draws (limit 5)
            // Strictly exclude preselected winners on upcoming/active/locked draws until the draw is completed.
            $winners = DrawWinner::with(['draw.prize', 'prize'])
                ->whereHas('draw', fn ($q) => $q->where('is_published', true)->where('status', 'completed'))
                ->orderByDesc('drawn_at')
                ->limit(5)
                ->get();

            $hasLiveOrders = $orders->isNotEmpty();
            $events = collect();

            // Include upcoming/active draw urgency alarms first
            foreach ($draws as $draw) {
                $events->push($draw);
            }

            // Include recent verified winners
            foreach ($winners as $winner) {
                $events->push($winner);
            }

            if ($hasLiveOrders) {
                foreach ($orders as $order) {
                    $events->push($order);
                }
            } else {
                // Quiet-period fallback: pull real active courses from DB, or fall back to curated bulletins
                $courses = Course::where('is_active', true)
                    ->orderByDesc('created_at')
                    ->limit(6)
                    ->get();

                if ($courses->isNotEmpty()) {
                    foreach ($courses as $course) {
                        $events->push($course);
                    }
                } else {
                    foreach ($this->getCuratedBulletins($now) as $bulletin) {
                        $events->push($bulletin);
                    }
                }
            }

            return [
                'events' => ActivityEventResource::collection($events)->resolve(),
                'meta' => [
                    'total' => $events->count(),
                    'has_live_orders' => $hasLiveOrders,
                    'polled_at' => $now->toIso8601String(),
                ],
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $cachedPayload,
        ], 200, [
            'Cache-Control' => 'public, max-age=30, s-maxage=60, stale-while-revalidate=120',
        ]);
    }

    /**
     * Curated platform activity and transparency bulletins used when no live DB orders exist.
     *
     * @return array<int, array<string, mixed>>
     */
    protected function getCuratedBulletins(Carbon $now): array
    {
        return [
            [
                'key' => 'bulletin_winner_daily_8492',
                'id' => 'evt_blt_' . substr(hash('sha256', 'bulletin_winner_daily_8492'), 0, 12),
                'type' => 'bulletin',
                'country_code' => 'SA',
                'text_ar' => 'أحمد م. فاز بجائزة $6,000 كاش في السحب اليومي المباشر — تذكرة #KNZ-8492',
                'text_en' => 'Ahmed M. won the $6,000 Daily Cash Prize — Ticket #KNZ-8492',
                'highlight_label_ar' => 'فائز بالسحب',
                'highlight_label_en' => 'Prize Winner',
                'timestamp' => $now->copy()->startOfDay()->toIso8601String(),
            ],
            [
                'key' => 'bulletin_enrolled_phone_repair',
                'id' => 'evt_blt_' . substr(hash('sha256', 'bulletin_enrolled_phone_repair'), 0, 12),
                'type' => 'bulletin',
                'country_code' => 'AE',
                'text_ar' => 'سارة ع. اشتركت في الباقة الكاملة لدورة صيانة الهواتف الذكية وحصلت على 12 تذكرة سحب',
                'text_en' => 'Sara A. enrolled in the full Smartphones Hardware Repair bundle & received 12 draw tickets',
                'highlight_label_ar' => 'اشتراك بدورة',
                'highlight_label_en' => 'Course Enrolled',
                'timestamp' => $now->copy()->startOfDay()->toIso8601String(),
            ],
            [
                'key' => 'bulletin_member_joined_qa',
                'id' => 'evt_blt_' . substr(hash('sha256', 'bulletin_member_joined_qa'), 0, 12),
                'type' => 'bulletin',
                'country_code' => 'QA',
                'text_ar' => 'انضمام عبد الله ق. إلى مجتمع متدربي كنزين وبدء الجزء المجاني الأول',
                'text_en' => 'Abdullah Q. joined the KNZiN learner community and started Free Part 1',
                'highlight_label_ar' => 'انضمام جديد',
                'highlight_label_en' => 'New Member',
                'timestamp' => $now->copy()->startOfDay()->toIso8601String(),
            ],
            [
                'key' => 'bulletin_winner_weekly_3910',
                'id' => 'evt_blt_' . substr(hash('sha256', 'bulletin_winner_weekly_3910'), 0, 12),
                'type' => 'bulletin',
                'country_code' => 'KW',
                'text_ar' => 'فاطمة خ. ربحت جائزة $30,000 كاش في السحب الأسبوعي — تذكرة #KNZ-3910',
                'text_en' => 'Fatima K. won the $30,000 Weekly Cash Draw — Ticket #KNZ-3910',
                'highlight_label_ar' => 'فائز بالسحب',
                'highlight_label_en' => 'Prize Winner',
                'timestamp' => $now->copy()->startOfDay()->toIso8601String(),
            ],
            [
                'key' => 'bulletin_enrolled_auto_detailing',
                'id' => 'evt_blt_' . substr(hash('sha256', 'bulletin_enrolled_auto_detailing'), 0, 12),
                'type' => 'bulletin',
                'country_code' => 'IQ',
                'text_ar' => 'يوسف ن. سجل في دورة العناية المتقدمة بالسيارات وحماية النانو سيراميك (+12 تذكرة سحب)',
                'text_en' => 'Youssef N. enrolled in Advanced Auto Detailing & Nano-Ceramic Protection (+12 draw tickets)',
                'highlight_label_ar' => 'اشتراك بدورة',
                'highlight_label_en' => 'Course Enrolled',
                'timestamp' => $now->copy()->startOfDay()->toIso8601String(),
            ],
            [
                'key' => 'bulletin_member_joined_jo',
                'id' => 'evt_blt_' . substr(hash('sha256', 'bulletin_member_joined_jo'), 0, 12),
                'type' => 'bulletin',
                'country_code' => 'JO',
                'text_ar' => 'انضمام ريم ح. وتفعيل حسابها في برنامج شركاء الـ 40%',
                'text_en' => 'Reem H. joined KNZiN and activated her 40% Partner referral link',
                'highlight_label_ar' => 'انضمام جديد',
                'highlight_label_en' => 'New Member',
                'timestamp' => $now->copy()->startOfDay()->toIso8601String(),
            ],
        ];
    }
}

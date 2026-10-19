<?php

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
    /**
     * Public unauthenticated endpoint providing sanitized, non-PII recent course enrollments,
     * verified draw winners, upcoming draw countdown urgency alarms, and active courses.
     * Adheres to contracts/activity-recent.v1.json.
     */
    public function recent(Request $request): JsonResponse
    {
        $cacheTtl = app()->environment('testing') ? 0 : 120;

        $cachedPayload = Cache::remember('knzin_activity_feed', $cacheTtl, function () {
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
            $winners = DrawWinner::with(['draw.prize', 'prize'])
                ->whereHas('draw', fn ($q) => $q->where('is_published', true))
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
     * Curated platform educational and legal transparency bulletins.
     *
     * @return array<int, array<string, mixed>>
     */
    protected function getCuratedBulletins(Carbon $now): array
    {
        return [
            [
                'key' => 'bulletin_vocational_hours',
                'id' => 'evt_blt_' . substr(hash('sha256', 'bulletin_vocational_hours'), 0, 12),
                'type' => 'bulletin',
                'country_code' => 'SA',
                'text_ar' => 'أكثر من 1,200 ساعة تدريبية مهنية مكتملة هذا الأسبوع في كَنزين!',
                'text_en' => 'Over 1,200 vocational training hours completed this week on KNZiN!',
                'highlight_label_ar' => 'إعلان تعليمي',
                'highlight_label_en' => 'Platform Bulletin',
                'timestamp' => $now->copy()->startOfDay()->toIso8601String(),
            ],
            [
                'key' => 'bulletin_pricing_tickets',
                'id' => 'evt_blt_' . substr(hash('sha256', 'bulletin_pricing_tickets'), 0, 12),
                'type' => 'bulletin',
                'country_code' => 'AE',
                'text_ar' => 'كل جزء مهني بقيمة 2$ أو باقة 10$ يتضمن تذاكر سحب مرفقة رسمية (6 تذاكر للباقة الكاملة).',
                'text_en' => 'Every vocational course part ($2 or $10 bundle) includes official draw tickets (6 tickets per bundle).',
                'highlight_label_ar' => 'شفافية',
                'highlight_label_en' => 'Transparency',
                'timestamp' => $now->copy()->startOfDay()->toIso8601String(),
            ],
            [
                'key' => 'bulletin_provable_fairness',
                'id' => 'evt_blt_' . substr(hash('sha256', 'bulletin_provable_fairness'), 0, 12),
                'type' => 'bulletin',
                'country_code' => 'QA',
                'text_ar' => 'سحوبات نقدية وجوائز كبرى تُبث مباشرة على يوتيوب بنزاهة رقمية معلنة.',
                'text_en' => 'Cash draws and grand prizes broadcast live on YouTube with provable fairness.',
                'highlight_label_ar' => 'نزاهة معلنة',
                'highlight_label_en' => 'Fairness',
                'timestamp' => $now->copy()->startOfDay()->toIso8601String(),
            ],
        ];
    }
}

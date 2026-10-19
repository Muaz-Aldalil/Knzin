<?php

namespace App\Http\Resources;

use App\Models\Course;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Order;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ActivityEventResource extends JsonResource
{
    /**
     * Transform the resource into an array adhering to contracts/activity-recent.v1.json.
     * Guaranteed strictly non-PII (no emails, user IDs, IPs, or internal UUIDs).
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        if ($this->resource instanceof Order) {
            return $this->transformOrder($this->resource);
        }

        if ($this->resource instanceof DrawWinner) {
            return $this->transformWinner($this->resource);
        }

        if ($this->resource instanceof Draw) {
            return $this->transformDraw($this->resource);
        }

        if ($this->resource instanceof Course) {
            return $this->transformCourse($this->resource);
        }

        if (is_array($this->resource)) {
            return $this->transformBulletin($this->resource);
        }

        return (array) $this->resource;
    }

    /**
     * Transform completed order into non-PII enrollment event.
     */
    protected function transformOrder(Order $order): array
    {
        $maskedId = 'evt_ord_' . substr(hash('sha256', (string) $order->id), 0, 12);
        $firstItem = $order->items->first();
        $courseTitleAr = $firstItem?->course?->title_ar ?? 'كورس تدريبي';
        $courseTitleEn = $firstItem?->course?->title_en ?? 'Vocational Course';
        $tickets = max(1, (int) ($order->promotional_tickets_granted ?? 1));
        $flags = ['SA', 'AE', 'QA', 'KW', 'JO', 'OM', 'BH', 'EG', 'MA'];
        $flagIndex = abs(crc32((string) $order->id)) % count($flags);
        $countryCode = $flags[$flagIndex];

        $textAr = $tickets > 1
            ? "انضمام متعلم جديد إلى {$courseTitleAr} — حصل على {$tickets} تذاكر سحب مرفقة!"
            : "انضمام متعلم جديد إلى {$courseTitleAr} — حصل على تذكرة سحب مرفقة!";

        $textEn = $tickets > 1
            ? "New learner enrolled in {$courseTitleEn} — {$tickets} included draw tickets!"
            : "New learner enrolled in {$courseTitleEn} — 1 included draw ticket!";

        return [
            'id' => $maskedId,
            'type' => 'enrollment',
            'country_code' => $countryCode,
            'text_ar' => $textAr,
            'text_en' => $textEn,
            'highlight_label_ar' => 'تسجيل جديد',
            'highlight_label_en' => 'New Enrollment',
            'timestamp' => $order->created_at?->toIso8601String() ?? Carbon::now('UTC')->toIso8601String(),
        ];
    }

    /**
     * Transform verified draw winner into live ticker win announcement.
     */
    protected function transformWinner(DrawWinner $winner): array
    {
        $maskedId = 'evt_drw_' . substr(hash('sha256', 'winner_' . (string) $winner->id), 0, 12);
        $serial = str_starts_with((string) $winner->winning_ticket_serial, '#')
            ? (string) $winner->winning_ticket_serial
            : ('#' . $winner->winning_ticket_serial);
        $prize = $winner->prize ?? $winner->draw?->prize;
        $valuationUsd = (int) round((float) ($prize?->valuation_usd ?? 0));
        $usdLabel = $valuationUsd > 0 ? ('$' . number_format($valuationUsd) . ' USD') : ($prize?->title_en ?? 'Cash Award');

        return [
            'id' => $maskedId,
            'type' => 'countdown_alert',
            'country_code' => null,
            'text_ar' => "فوز التذكرة {$serial} بجائزة نقدية قدرها {$usdLabel} في السحب الرسمي!",
            'text_en' => "Ticket {$serial} won a {$usdLabel} cash prize in the official draw!",
            'highlight_label_ar' => 'فائز رسمي',
            'highlight_label_en' => 'Verified Winner',
            'timestamp' => ($winner->drawn_at ?? $winner->created_at ?? Carbon::now('UTC'))->toIso8601String(),
        ];
    }

    /**
     * Transform scheduled/active draw into urgency countdown alert.
     */
    protected function transformDraw(Draw $draw): array
    {
        $maskedId = 'evt_drw_' . substr(hash('sha256', (string) $draw->id), 0, 12);

        return [
            'id' => $maskedId,
            'type' => 'countdown_alert',
            'country_code' => null,
            'text_ar' => "سحب {$draw->title_ar} يقترب — لا تفوّت فرصتك!",
            'text_en' => "{$draw->title_en} Draw is approaching — Don't miss out!",
            'highlight_label_ar' => 'تنبيه السحب',
            'highlight_label_en' => 'Draw Urgency',
            'timestamp' => $draw->updated_at?->toIso8601String() ?? Carbon::now('UTC')->toIso8601String(),
        ];
    }

    /**
     * Transform active database course into real course bulletin.
     */
    protected function transformCourse(Course $course): array
    {
        $maskedId = 'evt_blt_' . substr(hash('sha256', 'course_' . (string) $course->id), 0, 12);
        $tickets = max(1, (int) ($course->bundle_promotional_tickets ?: 12));

        return [
            'id' => $maskedId,
            'type' => 'bulletin',
            'country_code' => null,
            'text_ar' => "كورس متاح الآن: {$course->title_ar} — يتضمن {$tickets} تذكرة سحب رسمية مع الباقة الكاملة!",
            'text_en' => "Course available now: {$course->title_en} — includes {$tickets} official draw tickets with the full bundle!",
            'highlight_label_ar' => 'كورس مهني',
            'highlight_label_en' => 'Active Course',
            'timestamp' => ($course->updated_at ?? $course->created_at ?? Carbon::now('UTC'))->toIso8601String(),
        ];
    }

    /**
     * Transform curated educational bulletin into static activity item.
     */
    protected function transformBulletin(array $bulletin): array
    {
        $maskedId = $bulletin['id'] ?? ('evt_blt_' . substr(hash('sha256', $bulletin['key'] ?? 'bulletin_default'), 0, 12));

        return [
            'id' => $maskedId,
            'type' => 'bulletin',
            'country_code' => $bulletin['country_code'] ?? null,
            'text_ar' => (string) ($bulletin['text_ar'] ?? ''),
            'text_en' => (string) ($bulletin['text_en'] ?? ''),
            'highlight_label_ar' => (string) ($bulletin['highlight_label_ar'] ?? 'إعلان تعليمي'),
            'highlight_label_en' => (string) ($bulletin['highlight_label_en'] ?? 'Platform Bulletin'),
            'timestamp' => (string) ($bulletin['timestamp'] ?? Carbon::now('UTC')->toIso8601String()),
        ];
    }
}

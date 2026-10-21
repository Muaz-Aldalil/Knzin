<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     * Sanitizes customer IP, quiz answers, and sensitive user PII from public responses (DEF-02B, DEF-06B).
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var \App\Models\User|null $authUser */
        $authUser = $request->user('sanctum') ?? $request->user();
        $isOwnerOrAdmin = $authUser && ($authUser->id === $this->user_id || $authUser->isAdmin());
        $isAdmin = $authUser && $authUser->isAdmin();

        $payload = [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'total_amount_cents' => (int) $this->total_amount_cents,
            'currency' => $this->currency,
            'exchange_rate' => (string) $this->exchange_rate,
            'paid_amount_gateway' => (int) $this->paid_amount_gateway,
            'display_price_label' => $this->display_price_label,
            'promotional_tickets_granted' => (int) $this->promotional_tickets_granted,
            'status' => $this->status,
            'legal_terms_agreed' => (bool) $this->legal_terms_agreed,
            'expires_at' => $this->expires_at instanceof \Carbon\CarbonInterface
                ? $this->expires_at->toIso8601String()
                : (string) $this->expires_at,
            'created_at' => $this->created_at instanceof \Carbon\CarbonInterface
                ? $this->created_at->toIso8601String()
                : (string) $this->created_at,
            'items' => $this->whenLoaded('items', function () {
                return $this->items->map(function ($item) {
                    return [
                        'id' => $item->id,
                        'order_id' => $item->order_id,
                        'course_id' => $item->course_id,
                        'course_part_id' => $item->course_part_id,
                        'item_type' => $item->item_type,
                        'price_cents' => (int) $item->price_cents,
                        'promotional_tickets_granted' => (int) $item->promotional_tickets_granted,
                        'course' => $item->relationLoaded('course') && $item->course ? [
                            'id' => $item->course->id,
                            'title_ar' => $item->course->title_ar,
                            'title_en' => $item->course->title_en,
                            'slug' => $item->course->slug,
                        ] : null,
                        'part' => $item->relationLoaded('part') && $item->part ? [
                            'id' => $item->part->id,
                            'part_number' => $item->part->part_number,
                            'title_ar' => $item->part->title_ar,
                            'title_en' => $item->part->title_en,
                        ] : null,
                    ];
                });
            }),
        ];

        if ($isOwnerOrAdmin) {
            $payload['tickets_status'] = $this->tickets_status ?? 'pending';
            if ($this->relationLoaded('user') && $this->user) {
                $payload['buyer'] = [
                    'id' => $this->user->id,
                    'display_name' => $this->user->display_name,
                    'email' => $this->user->email,
                    'learner_code' => $this->user->learner_code,
                    'phone' => $isAdmin ? $this->user->phone : null,
                ];
            }

            if ($this->relationLoaded('tickets')) {
                $payload['tickets'] = $this->tickets->map(function ($ticket) {
                    return [
                        'id' => $ticket->id,
                        'serial_number' => $ticket->serial_number,
                        'status' => $ticket->status ?? 'active',
                        'issued_at' => $ticket->issued_at instanceof \Carbon\CarbonInterface
                            ? $ticket->issued_at->toIso8601String()
                            : (string) $ticket->issued_at,
                    ];
                })->values()->all();
            }

            if ($this->relationLoaded('latestPaymentTransaction') && $this->latestPaymentTransaction) {
                $txn = $this->latestPaymentTransaction;
                $payload['latest_transaction'] = [
                    'gateway' => $txn->gateway,
                    'gateway_transaction_id' => $txn->gateway_transaction_id,
                    'status' => $txn->status,
                    'paid_at' => $txn->paid_at instanceof \Carbon\CarbonInterface
                        ? $txn->paid_at->toIso8601String()
                        : (string) $txn->paid_at,
                ];
            }
        }

        if ($isAdmin && $this->relationLoaded('referralAttribution') && $this->referralAttribution) {
            $attr = $this->referralAttribution;
            $commissionEntry = $this->relationLoaded('affiliateLedgerEntries')
                ? $this->affiliateLedgerEntries->firstWhere('entry_type', 'sales_commission')
                : null;

            $payload['referral_summary'] = [
                'referral_code' => $attr->referral_code,
                'referrer_name' => $attr->referrer?->display_name,
                'referrer_email' => $attr->referrer?->email,
                'commission_cents' => $commissionEntry ? (int) $commissionEntry->amount_cents : null,
            ];
        }

        return $payload;
    }
}

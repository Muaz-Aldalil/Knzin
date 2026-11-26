<?php

declare(strict_types=1);

namespace App\Services;

use App\Exceptions\AlreadyEntitledException;
use App\Exceptions\IdempotencyConflictException;
use App\Jobs\GenerateTicketsJob;
use App\Models\Course;
use App\Models\CourseEntitlement;
use App\Models\CoursePart;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use App\Notifications\CoursePurchasedAdminNotification;
use App\Notifications\OrderConfirmationNotification;
use App\Support\AdminCapabilities;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderService
{
    public const FROZEN_EXCHANGE_RATE = '1.3100';

    /**
     * Create or retrieve an existing pending order with strict idempotency and dual-currency calculation.
     */
    public function createOrder(array $data, ?string $clientIp = '127.0.0.1', ?string $userAgent = null): array
    {
        return DB::transaction(function () use ($data, $clientIp, $userAgent) {
            // 1. Strict Idempotency Check with Row Lock inside transaction (DEF-01E / PENT-01)
            $existingOrder = Order::with(['items', 'user'])
                ->where('idempotency_key', $data['idempotency_key'])
                ->lockForUpdate()
                ->first();

            if ($existingOrder) {
                // Authoritative ownership verification: prevent cross-account order replay & disclosure
                $requestedEmail = strtolower(trim($data['email'] ?? ''));
                $existingEmail = strtolower(trim($existingOrder->user?->email ?? ''));

                if ($existingEmail !== '' && $requestedEmail !== '' && $existingEmail !== $requestedEmail) {
                    throw new IdempotencyConflictException('Idempotency key belongs to another customer order.');
                }

                return [
                    'order' => $existingOrder,
                    'is_duplicate' => true,
                ];
            }

            // 2. Resolve User with Lock to prevent OAuth merge concurrency race (DEF-03B)
            $email = strtolower(trim($data['email']));
            $user = User::where('email', $email)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if (!$user) {
                $user = User::create([
                    'email' => $email,
                    'display_name' => 'ضيف',
                    'auth_provider' => 'guest',
                    'status' => 'active',
                ]);
            }

            User::where('id', $user->id)->lockForUpdate()->first();

            // 3. Resolve Course and Pricing
            $course = Course::findOrFail($data['course_id']);
            $itemType = $data['item_type'];
            $coursePart = null;

            if ($itemType === 'part') {
                $coursePart = CoursePart::where('course_id', $course->id)
                    ->where('id', $data['course_part_id'])
                    ->firstOrFail();

                $totalAmountCents = $coursePart->part_price_cents;
                $promotionalTickets = $coursePart->part_promotional_tickets;
                $displayPriceLabel = $coursePart->display_price_label;
            } else {
                $totalAmountCents = $course->bundle_price_cents;
                $promotionalTickets = $course->bundle_promotional_tickets;
                $displayPriceLabel = $course->display_price_label;
            }

            // 3b. Pre-Purchase Entitlement Guard (Block buying owned course bundle or part)
            if ($itemType === 'bundle') {
                $alreadyOwnsBundle = CourseEntitlement::effective($user->id, $course->id, null)->exists();
                if ($alreadyOwnsBundle) {
                    throw new AlreadyEntitledException(
                        'أنت تمتلك هذه الدورة الكاملة بالفعل ولا داعي لإعادة الشراء.',
                        'You already own this full course bundle.'
                    );
                }
            } elseif ($itemType === 'part' && $coursePart) {
                $alreadyOwnsPart = CourseEntitlement::effective($user->id, $course->id, $coursePart->id)->exists();
                if ($alreadyOwnsPart) {
                    throw new AlreadyEntitledException(
                        'أنت تمتلك هذا الجزء أو الدورة الكاملة بالفعل ولا داعي لإعادة الشراء.',
                        'You already own this lesson part or the full course bundle.'
                    );
                }
            }

            // 3c. Resolve authoritative First-Click Permanent Referral Code before deduplicating pending orders (DEC-030):
            // Layer 1 (Highest Priority): Permanent account-level $user->referred_by_user_id (never overridden by later links/cookies)
            // Layer 2 (Unreferred buyers): Explicit $data['referral_code'] -> 'knzin_ref' browser cookie -> 'X-Referral-Code' header
            $attributionService = app(AffiliateAttributionService::class);
            $effectiveReferralCode = null;

            $lockedReferrer = $attributionService->resolveLockedReferrerForBuyer($user);
            if ($lockedReferrer !== null && !empty($lockedReferrer->learner_code)) {
                $effectiveReferralCode = $lockedReferrer->learner_code;
            } else {
                $candidateCodes = [];
                if (!empty($data['referral_code']) && is_string($data['referral_code'])) {
                    $candidateCodes[] = trim($data['referral_code']);
                }
                if (function_exists('request') && request()) {
                    $cookieRef = request()->cookie('knzin_ref');
                    if (is_string($cookieRef) && trim($cookieRef) !== '') {
                        $candidateCodes[] = trim($cookieRef);
                    }
                    $headerRef = request()->header('X-Referral-Code');
                    if (is_string($headerRef) && trim($headerRef) !== '') {
                        $candidateCodes[] = trim($headerRef);
                    }
                }

                foreach ($candidateCodes as $candidate) {
                    $resolvedCandidate = $attributionService->resolveReferralCode($candidate);
                    if (
                        $resolvedCandidate !== null
                        && !$attributionService->isSelfReferral($resolvedCandidate['referrer_id'], $user->id, $user->email)
                    ) {
                        $effectiveReferralCode = $resolvedCandidate['referral_code'];
                        break;
                    }
                }
            }

            // 3d. Deduplicate active non-expired pending Order for same (user_id, course_id, item_type, course_part_id)
            $requestedRefCode = $effectiveReferralCode !== null
                ? strtoupper(trim($effectiveReferralCode))
                : null;

            $existingPendingOrder = Order::with(['items', 'user', 'referralAttribution'])
                ->where('user_id', $user->id)
                ->where('status', 'pending')
                ->where(function ($q) {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
                })
                ->whereHas('items', function ($q) use ($course, $itemType, $coursePart) {
                    $q->where('course_id', $course->id)
                        ->where('item_type', $itemType);
                    if ($coursePart) {
                        $q->where('course_part_id', $coursePart->id);
                    } else {
                        $q->whereNull('course_part_id');
                    }
                })
                ->whereDoesntHave('paymentTransactions', function ($q) {
                    $q->where('status', 'completed');
                })
                ->lockForUpdate()
                ->latest()
                ->first();

            if ($existingPendingOrder) {
                $existingRefCode = $existingPendingOrder->referralAttribution?->referral_code
                    ? strtoupper(trim($existingPendingOrder->referralAttribution->referral_code))
                    : null;

                if ($requestedRefCode === $existingRefCode) {
                    $updates = [];
                    if (!empty($data['idempotency_key'])) {
                        $updates['idempotency_key'] = $data['idempotency_key'];
                    }
                    if (!empty($data['quiz_answers'])) {
                        $updates['quiz_answers'] = $data['quiz_answers'];
                        $updates['quiz_completed_at'] = $existingPendingOrder->quiz_completed_at ?? now();
                    }
                    if (!empty($updates)) {
                        $existingPendingOrder->update($updates);
                    }

                    return [
                        'order' => $existingPendingOrder->fresh(['items', 'user']),
                        'is_duplicate' => true,
                    ];
                }
            }

            // Standard commercial market Iraqi Dinar rounding (Decision D-2) or dynamic rate for custom pricing
            $defaultPaidAmount = ($itemType === 'part')
                ? (int) config('payments.amounts.part', 2600)
                : (int) config('payments.amounts.bundle', 13000);

            if (($itemType === 'part' && $totalAmountCents !== 200) || ($itemType === 'bundle' && $totalAmountCents !== 1000)) {
                $rate = (float) self::FROZEN_EXCHANGE_RATE;
                $paidAmountGateway = (int) round(($totalAmountCents / 100) * ($rate * 1000));
            } else {
                $paidAmountGateway = $defaultPaidAmount;
            }

            // 4. Create Order and OrderItem
            $orderNumber = 'KNZ-ORD-' . date('Y') . '-' . strtoupper(Str::random(6));

            $order = Order::create([
                'order_number' => $orderNumber,
                'user_id' => $user->id,
                'total_amount_cents' => $totalAmountCents,
                'currency' => 'USD',
                'exchange_rate' => self::FROZEN_EXCHANGE_RATE,
                'paid_amount_gateway' => $paidAmountGateway,
                'display_price_label' => $displayPriceLabel,
                'promotional_tickets_granted' => $promotionalTickets,
                'status' => 'pending',
                'tickets_status' => 'pending',
                'idempotency_key' => $data['idempotency_key'],
                'legal_terms_agreed' => true,
                'terms_agreed_ip' => $clientIp ?: '127.0.0.1',
                'terms_agreed_at' => now(),
                'quiz_answers' => $data['quiz_answers'] ?? null,
                'quiz_completed_at' => !empty($data['quiz_answers']) ? now() : null,
                'expires_at' => now()->addHours(24),
            ]);

            OrderItem::create([
                'order_id' => $order->id,
                'course_id' => $course->id,
                'course_part_id' => $coursePart ? $coursePart->id : null,
                'item_type' => $itemType,
                'price_cents' => $totalAmountCents,
                'promotional_tickets_granted' => $promotionalTickets,
            ]);

            // 5. Record server-side referral attribution using resolved First-Click Permanent Referral Chain (DEC-030)
            if (!empty($effectiveReferralCode)) {
                $attribution = $attributionService->recordAttribution(
                    $order,
                    $effectiveReferralCode,
                    $data['campaign_tag'] ?? null,
                    $clientIp,
                    $userAgent
                );

                // Permanently bind referred_by_user_id and locked_commission_rate_bps on buyer account if not yet set and caller is verified owner or guest account
                $authUserId = auth('sanctum')->id() ?? auth()->id();
                $canBindImmediately = $user->auth_provider === 'guest' || ($authUserId !== null && (string) $authUserId === (string) $user->id);
                if (
                    $canBindImmediately
                    && $attribution
                    && empty($user->referred_by_user_id)
                    && !empty($attribution->referrer_user_id)
                    && $attribution->referrer_user_id !== $user->id
                ) {
                    $attributionService->lockReferralOnUser(
                        $user,
                        $attribution->referrer_user_id,
                        (int) $attribution->commission_rate_bps
                    );
                }
            }

            return [
                'order' => $order->load(['items', 'user']),
                'is_duplicate' => false,
            ];
        });
    }

    /**
     * Fulfill a completed order: creates course entitlements and dispatches asynchronous ticket generation.
     */
    public function fulfillOrder(Order $order): Order
    {
        return DB::transaction(function () use ($order) {
            $lockedOrder = Order::with(['user', 'referralAttribution'])->where('id', $order->id)->lockForUpdate()->firstOrFail();

            if ($lockedOrder->status !== 'completed') {
                $lockedOrder->update([
                    'status' => 'completed',
                    'tickets_status' => 'pending',
                ]);
            }

            if (
                $lockedOrder->user
                && $lockedOrder->referralAttribution
                && !empty($lockedOrder->referralAttribution->referrer_user_id)
                && $lockedOrder->referralAttribution->referrer_user_id !== $lockedOrder->user->id
            ) {
                app(AffiliateAttributionService::class)->lockReferralOnUser(
                    $lockedOrder->user,
                    $lockedOrder->referralAttribution->referrer_user_id,
                    (int) $lockedOrder->referralAttribution->commission_rate_bps
                );
            }

            // 1. Synchronously create verified course entitlements
            app(EntitlementService::class)->grantAfterFulfillment($lockedOrder);

            // 2. Synchronously credit affiliate sales commission (Feature 006 - US2)
            app(AffiliateCommissionService::class)->creditSalesCommission($lockedOrder);

            // 2b. Evaluate 1-free-draw-ticket-per-3-referred-course-buyers bonus for the referrer
            $referrerUserId = $lockedOrder->referralAttribution?->referrer_user_id
                ?? $lockedOrder->user?->referred_by_user_id;
            if (!empty($referrerUserId) && (string) $referrerUserId !== (string) $lockedOrder->user_id) {
                $referrerUser = User::find($referrerUserId);
                if ($referrerUser) {
                    app(TicketMintingService::class)->mintReferralSignupBonusTickets($referrerUser);
                }
            }

            // 3. Asynchronously dispatch ticket minting strictly after transaction commit
            GenerateTicketsJob::dispatch($lockedOrder->id)->afterCommit();

            // 3b. Bust public activity feed & catalog purchase-count cache so new learner enrollment surfaces immediately
            \Illuminate\Support\Facades\Cache::forget('knzin_activity_feed');
            \App\Http\Controllers\CatalogController::flushCatalogCache();

            // 4. Dispatch order confirmation notification strictly after transaction commit
            DB::afterCommit(function () use ($lockedOrder) {
                if ($lockedOrder->user) {
                    $notificationId = \Ramsey\Uuid\Uuid::uuid5(
                        \Ramsey\Uuid\Uuid::NAMESPACE_OID,
                        "order_confirmed:{$lockedOrder->id}:{$lockedOrder->user_id}"
                    )->toString();

                    if (!DB::table('notifications')->where('id', $notificationId)->exists()) {
                        try {
                            $lockedOrder->user->notify(new OrderConfirmationNotification($lockedOrder));
                        } catch (\Throwable $e) {
                            \Illuminate\Support\Facades\Log::warning("OrderConfirmationNotification mail transport warning for order {$lockedOrder->order_number}: " . $e->getMessage());
                            if (config('queue.default') === 'sync' && config('mail.default') === 'smtp') {
                                config(['mail.default' => 'log']);
                            }
                        }
                    }
                }

                // Feature 010: Commercial sales notifications to authorized admins (manage_platform_settings OR settle_affiliate_payout)
                $adminRecipients = User::query()
                    ->where('status', 'active')
                    ->whereHas('capabilities', function ($query) {
                        $query->where('status', 'active')
                            ->whereIn('capability', [
                                AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
                                AdminCapabilities::SETTLE_AFFILIATE_PAYOUT,
                            ]);
                    })
                    ->get();

                foreach ($adminRecipients as $admin) {
                    $adminNotifId = \Ramsey\Uuid\Uuid::uuid5(
                        \Ramsey\Uuid\Uuid::NAMESPACE_OID,
                        "admin_sale:{$lockedOrder->id}:{$admin->id}"
                    )->toString();

                    if (!DB::table('notifications')->where('id', $adminNotifId)->exists()) {
                        try {
                            $admin->notify(new CoursePurchasedAdminNotification($lockedOrder, $admin));
                        } catch (\Throwable $e) {
                            \Illuminate\Support\Facades\Log::warning("CoursePurchasedAdminNotification mail transport warning for order {$lockedOrder->order_number}: " . $e->getMessage());
                            if (config('queue.default') === 'sync' && config('mail.default') === 'smtp') {
                                config(['mail.default' => 'log']);
                            }
                        }
                    }
                }
            });

            return $lockedOrder->fresh(['items', 'user', 'courseEntitlements']);
        });
    }

    /**
     * Find order by public order number or UUID with full relations for verification and receipt rendering.
     */
    public function getOrderByNumber(string $orderNumber): ?Order
    {
        return Order::with([
            'items.course',
            'items.part',
            'user',
            'tickets',
            'latestPaymentTransaction',
            'referralAttribution.referrer',
            'affiliateLedgerEntries',
        ])
            ->where('order_number', $orderNumber)
            ->orWhere('id', $orderNumber)
            ->first();
    }
}

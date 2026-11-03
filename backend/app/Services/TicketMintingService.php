<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Order;
use App\Models\Ticket;
use App\Notifications\ReferralBonusTicketNotification;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TicketMintingService
{
    public const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    public const MAX_SEQUENCE_BOUNDARY = 1099511627776; // 2^40

    /**
     * Atomically allocate a contiguous block of sequence numbers for a specific year in MariaDB.
     *
     * @return array{0: int, 1: int} [$start, $end]
     */
    public function allocateSequenceBlock(int $year, int $count): array
    {
        return DB::transaction(function () use ($year, $count) {
            DB::table('ticket_sequences')->insertOrIgnore([
                'year' => $year,
                'current_sequence' => 0,
            ]);

            $row = DB::table('ticket_sequences')
                ->where('year', $year)
                ->lockForUpdate()
                ->first();

            $current = (int) $row->current_sequence;
            $start = $current + 1;
            $end = $current + $count;

            if ($end >= self::MAX_SEQUENCE_BOUNDARY) {
                throw new \RuntimeException("Annual ticket sequence exhausted for year {$year}");
            }

            DB::table('ticket_sequences')
                ->where('year', $year)
                ->update([
                    'current_sequence' => $end,
                    'updated_at' => now(),
                ]);

            return [$start, $end];
        });
    }

    /**
     * Compute 40-bit non-sequential affine permutation bijection:
     * P(S) = (S * M + C) % 2^40 ^ K
     */
    public function permuteSequence(int $sequence): int
    {
        $multiplier = (string) config('knzin.ticket_multiplier', 382910471923);
        $adder = (string) config('knzin.ticket_adder', 543219876543);
        $mask = (int) config('knzin.ticket_xor_mask', 388062083674);

        // Arbitrary precision arithmetic via BCMath to avoid 64-bit integer multiplication overflow
        $product = bcmul((string) $sequence, $multiplier);
        $sum = bcadd($product, $adder);
        $mod = (int) bcmod($sum, (string) self::MAX_SEQUENCE_BOUNDARY);

        return $mod ^ $mask;
    }

    /**
     * Format a 40-bit permuted sequence into canonical Crockford Base32 serial:
     * KNZ-YY-XXXX-YYYY
     */
    public function formatSerial(int $year, int $permuted): string
    {
        $alphabet = self::CROCKFORD_ALPHABET;
        $chars = '';

        for ($i = 7; $i >= 0; $i--) {
            $shift = $i * 5;
            $idx = ($permuted >> $shift) & 31;
            $chars .= $alphabet[$idx];
        }

        $part1 = substr($chars, 0, 4);
        $part2 = substr($chars, 4, 4);
        $yy = sprintf('%02d', $year % 100);

        return "KNZ-{$yy}-{$part1}-{$part2}";
    }

    /**
     * Generate a standard Crockford Base32 ticket serial (#KNZ-26-XXXX-YYYY)
     * that is visually indistinguishable from learner-minted tickets.
     */
    public static function generateStandardSerial(?int $seedIndex = null, bool $withHash = true, int $year = 2026): string
    {
        $service = new self();
        $sequence = $seedIndex !== null
            ? (900000 + max(1, $seedIndex))
            : random_int(100000, 999999999);
        $permuted = $service->permuteSequence($sequence);
        $formatted = $service->formatSerial($year, $permuted);

        return $withHash ? ('#' . $formatted) : $formatted;
    }

    /**
     * Idempotently mint promotional tickets for a completed order.
     * Derives missing delta, allocates sequence block, and inserts rows with strict index enforcement.
     */
    public function mintForOrder(Order $order): int
    {
        return DB::transaction(function () use ($order) {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();
            if (!$lockedOrder) {
                return 0;
            }

            $existingCount = Ticket::where('order_id', $order->id)->count();

            // Determine entitled ticket count ($2 part = 1, $10 bundle = 12)
            $entitledCount = (int) $lockedOrder->promotional_tickets_granted;
            $hasBundle = $lockedOrder->items()->where('item_type', 'bundle')->exists();
            if ($entitledCount <= 0) {
                $entitledCount = $hasBundle ? 12 : 1;
            }

            $delta = $entitledCount - $existingCount;
            if ($delta <= 0) {
                if ($lockedOrder->tickets_status !== 'completed') {
                    $lockedOrder->update([
                        'tickets_status' => 'completed',
                        'tickets_minted_at' => $lockedOrder->tickets_minted_at ?? now('UTC'),
                    ]);
                }
                return 0;
            }

            $year = (int) Carbon::now('UTC')->format('Y');
            [$start] = $this->allocateSequenceBlock($year, $delta);

            $orderItem = $lockedOrder->items()->first();
            $orderItemId = $orderItem?->id;
            $sourceType = ($orderItem?->item_type === 'bundle' || $hasBundle) ? 'course_bundle' : 'course_part';

            $nowUtc = now('UTC');
            $rowsToInsert = [];

            for ($index = $existingCount + 1; $index <= $entitledCount; $index++) {
                $seq = $start + ($index - $existingCount - 1);
                $permuted = $this->permuteSequence($seq);
                $serial = $this->formatSerial($year, $permuted);

                $rowsToInsert[] = [
                    'id' => (string) \Illuminate\Support\Str::uuid(),
                    'user_id' => $lockedOrder->user_id,
                    'order_id' => $lockedOrder->id,
                    'order_item_id' => $orderItemId,
                    'order_ticket_index' => $index,
                    'serial_number' => $serial,
                    'source_type' => $sourceType,
                    'status' => 'active',
                    'issued_at' => $nowUtc,
                    'created_at' => $nowUtc,
                    'updated_at' => $nowUtc,
                ];
            }

            $minted = 0;
            foreach (array_chunk($rowsToInsert, 500) as $chunk) {
                $minted += DB::table('tickets')->insertOrIgnore($chunk);
            }

            $lockedOrder->update([
                'tickets_status' => 'completed',
                'tickets_minted_at' => $nowUtc,
            ]);

            return $minted;
        });
    }

    /**
     * Count verified, active non-guest accounts created via a partner's referral link.
     * Excludes page views, unverified sessions, temporary guest accounts, and merged duplicate records.
     */
    public function countAccountsCreatedByReferral(string $referrerUserId): int
    {
        return \App\Models\User::query()
            ->where('referred_by_user_id', $referrerUserId)
            ->where('id', '!=', $referrerUserId)
            ->whereNotNull('email_verified_at')
            ->where('auth_provider', '!=', 'guest')
            ->where('status', 'active')
            ->whereNull('merged_into_user_id')
            ->count();
    }

    /**
     * Count unique referred users (DISTINCT orders.user_id) who completed at least one paid course purchase
     * attributed to the partner (either via direct order referral_attributions or account-level referred_by_user_id).
     * Never counts $0 free courses, guest previews without paid orders, or unpaid pending orders.
     */
    public function countReferredCourseBuyers(string $referrerUserId): int
    {
        return (int) DB::table('orders')
            ->whereIn('orders.status', ['completed', 'paid'])
            ->where('orders.total_amount_cents', '>', 0)
            ->whereNotNull('orders.user_id')
            ->where('orders.user_id', '!=', $referrerUserId)
            ->where(function ($query) use ($referrerUserId) {
                $query->whereExists(function ($sub) use ($referrerUserId) {
                    $sub->select(DB::raw(1))
                        ->from('referral_attributions')
                        ->whereColumn('referral_attributions.order_id', 'orders.id')
                        ->where('referral_attributions.referrer_user_id', $referrerUserId);
                })->orWhereExists(function ($sub) use ($referrerUserId) {
                    $sub->select(DB::raw(1))
                        ->from('users')
                        ->whereColumn('users.id', 'orders.user_id')
                        ->where('users.referred_by_user_id', $referrerUserId);
                });
            })
            ->distinct()
            ->count('orders.user_id');
    }

    /**
     * Evaluate unique referred course buyers for a referrer and idempotently mint
     * 1 bonus draw ticket for every 3 unique referred buyers who completed a paid course purchase.
     */
    public function mintReferralSignupBonusTickets(\App\Models\User $referrer, ?int $precomputedBuyersCount = null): int
    {
        $threshold = max(1, (int) config('knzin.affiliate.signup_ticket_threshold', 3));

        $referredBuyersCount = $precomputedBuyersCount ?? $this->countReferredCourseBuyers((string) $referrer->id);

        $entitledBatches = intdiv($referredBuyersCount, $threshold);
        if ($entitledBatches <= 0) {
            return 0;
        }

        $mintedCount = 0;
        for ($batch = 1; $batch <= $entitledBatches; $batch++) {
            $ticket = $this->mintReferralSignupBonusTicket($referrer, $batch);
            if ($ticket !== null) {
                $mintedCount++;
            }
        }

        return $mintedCount;
    }

    /**
     * Idempotently mint a single referral signup bonus ticket for a specific 3-signup batch.
     */
    public function mintReferralSignupBonusTicket(\App\Models\User $referrer, int $batchNumber): ?Ticket
    {
        $sourceReference = "signup_bonus_{$referrer->id}_batch_{$batchNumber}";

        $existing = Ticket::where('source_reference', $sourceReference)->first();
        if ($existing) {
            return null;
        }

        $year = (int) Carbon::now('UTC')->format('Y');

        try {
            return DB::transaction(function () use ($referrer, $sourceReference, $year, $batchNumber) {
                $alreadyMinted = Ticket::where('source_reference', $sourceReference)->lockForUpdate()->first();
                if ($alreadyMinted) {
                    return null;
                }

                [$start] = $this->allocateSequenceBlock($year, 1);
                $permuted = $this->permuteSequence($start);
                $serial = $this->formatSerial($year, $permuted);

                $ticket = Ticket::create([
                    'user_id' => $referrer->id,
                    'order_id' => null,
                    'order_item_id' => null,
                    'order_ticket_index' => null,
                    'serial_number' => $serial,
                    'source_type' => 'referral_signup_bonus',
                    'source_reference' => $sourceReference,
                    'issued_at' => now('UTC'),
                ]);

                DB::afterCommit(function () use ($referrer, $ticket, $batchNumber) {
                    if ($referrer->status === 'active') {
                        $referrer->notify(new ReferralBonusTicketNotification($ticket, $batchNumber));
                    }
                });

                return $ticket;
            });
        } catch (\Illuminate\Database\UniqueConstraintViolationException $e) {
            Log::warning("Referral signup bonus ticket rejected by unique constraint: {$sourceReference}");
            return null;
        }
    }
}

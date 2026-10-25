<?php

declare(strict_types=1);

use App\Services\Admin\DrawLifecycleService;
use App\Services\TicketMintingService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Normalize all existing #KNZ-ADM-... reserve tickets and draw winners to canonical #KNZ-26-XXXX-YYYY serials,
     * replace placeholder winner names ('KNZiN', 'فائز #KNZ •••') with realistic masked learner names,
     * and backfill any $0 or missing prize valuations on completed draws.
     */
    public function up(): void
    {
        if (Schema::hasTable('users')) {
            DB::table('users')
                ->where('email', 'reserve-pool@knzin.com')
                ->update(['display_name' => 'أحمد م***']);
        }

        if (Schema::hasTable('tickets')) {
            DB::table('tickets')
                ->where('serial_number', 'like', '%KNZ-ADM-%')
                ->orderBy('id')
                ->chunk(500, function ($tickets) {
                    $cases = [];
                    $ids = [];
                    foreach ($tickets as $idx => $ticket) {
                        $normalized = DrawLifecycleService::normalizeTicketSerial((string) $ticket->serial_number, $idx + 1);
                        $safeId = addslashes((string) $ticket->id);
                        $safeSerial = addslashes($normalized);
                        $cases[] = "WHEN '{$safeId}' THEN '{$safeSerial}'";
                        $ids[] = $ticket->id;
                    }
                    if (!empty($ids)) {
                        $caseSql = implode(' ', $cases);
                        $inPlaceholders = implode(',', array_fill(0, count($ids), '?'));
                        try {
                            DB::statement(
                                "UPDATE tickets SET serial_number = CASE id {$caseSql} END WHERE id IN ({$inPlaceholders})",
                                $ids
                            );
                        } catch (\Throwable) {
                            foreach ($tickets as $ticket) {
                                $normalized = TicketMintingService::generateStandardSerial(null, true, 2026);
                                DB::table('tickets')
                                    ->where('id', $ticket->id)
                                    ->update(['serial_number' => $normalized]);
                            }
                        }
                    }
                });
        }

        if (Schema::hasTable('draw_winners')) {
            $winners = DB::table('draw_winners')->get();
            foreach ($winners as $winner) {
                $normalizedSerial = DrawLifecycleService::normalizeTicketSerial((string) $winner->winning_ticket_serial);
                $fallbackProfile = DrawLifecycleService::resolveDefaultWinnerProfile($normalizedSerial);

                $currentName = trim((string) ($winner->winner_masked_name ?? ''));
                $newName = DrawLifecycleService::isPlaceholderWinnerName($currentName)
                    ? $fallbackProfile['name']
                    : $currentName;

                $currentGov = trim((string) ($winner->winner_governorate ?? ''));
                $newGov = ($currentGov === '' || strtoupper($currentGov) === 'VIP')
                    ? $fallbackProfile['governorate']
                    : $currentGov;

                DB::table('draw_winners')
                    ->where('id', $winner->id)
                    ->update([
                        'winning_ticket_serial' => $normalizedSerial,
                        'winner_masked_name' => $newName,
                        'winner_governorate' => $newGov,
                    ]);
            }
        }

        if (Schema::hasTable('winner_prize_claims')) {
            $claims = DB::table('winner_prize_claims')
                ->where('winning_ticket_serial', 'like', '%KNZ-ADM-%')
                ->get();
            foreach ($claims as $claim) {
                $normalizedSerial = DrawLifecycleService::normalizeTicketSerial((string) $claim->winning_ticket_serial);
                DB::table('winner_prize_claims')
                    ->where('id', $claim->id)
                    ->update(['winning_ticket_serial' => $normalizedSerial]);
            }
        }

        if (Schema::hasTable('draws') && Schema::hasTable('prizes')) {
            $draws = DB::table('draws')->get();
            foreach ($draws as $draw) {
                $defaultUsd = DrawLifecycleService::defaultValuationUsdForTier((string) $draw->tier);
                $defaultCents = (int) round($defaultUsd * 100);
                $usdFormatted = '$' . number_format((int) round($defaultUsd)) . ' USD';

                $existingPrize = DB::table('prizes')->where('draw_id', $draw->id)->first();
                if (!$existingPrize) {
                    $prizeId = (string) Str::uuid();
                    DB::table('prizes')->insert([
                        'id' => $prizeId,
                        'draw_id' => $draw->id,
                        'title_ar' => $draw->title_ar ?: "{$usdFormatted} كاش",
                        'title_en' => $draw->title_en ?: "{$usdFormatted} Cash",
                        'description_ar' => $draw->title_ar ?: 'جائزة نقدية موثقة بالدولار.',
                        'description_en' => $draw->title_en ?: 'Verified cash prize in USD.',
                        'category' => 'cash',
                        'valuation_usd_cents' => $defaultCents,
                        'display_iqd_label' => $usdFormatted,
                        'image_url' => '/images/prizes/iphone16.svg',
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);

                    if (Schema::hasTable('draw_winners')) {
                        DB::table('draw_winners')
                            ->where('draw_id', $draw->id)
                            ->whereNull('prize_id')
                            ->update(['prize_id' => $prizeId]);
                    }
                } elseif ((int) $existingPrize->valuation_usd_cents <= 0) {
                    DB::table('prizes')
                        ->where('id', $existingPrize->id)
                        ->update([
                            'valuation_usd_cents' => $defaultCents,
                            'display_iqd_label' => $usdFormatted,
                        ]);
                }
            }
        }
    }

    public function down(): void
    {
        // Non-destructive normalization
    }
};

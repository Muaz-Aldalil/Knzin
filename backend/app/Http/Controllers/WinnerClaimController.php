<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\DrawWinner;
use App\Models\Ticket;
use App\Models\User;
use App\Models\WinnerPrizeClaim;
use App\Notifications\WinnerClaimSubmittedAdminNotification;
use App\Support\AdminCapabilities;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Uuid;

class WinnerClaimController extends ApiController
{
    /**
     * List the authenticated learner's submitted prize claims and any winning ticket records.
     */
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (($user->auth_provider === 'guest' && $user->email_verified_at === null) || in_array($user->currentAccessToken()?->name, ['guest_session_token', 'learner_remember_token'], true)) {
            return $this->failResponse(
                'ERR_FORBIDDEN',
                'يرجى تسجيل الدخول الكامل للوصول إلى بيانات استلام الجوائز.',
                [],
                403
            );
        }

        $claims = WinnerPrizeClaim::where('user_id', $user->id)
            ->orderByDesc('updated_at')
            ->get();

        $userSerials = Ticket::where('user_id', $user->id)
            ->pluck('serial_number')
            ->flatMap(function (string $s) {
                $clean = ltrim(trim($s), '#');
                return [$s, $clean, '#' . $clean];
            })
            ->unique()
            ->values()
            ->all();

        $winningRecords = [];
        if (!empty($userSerials)) {
            $winners = DrawWinner::with(['draw', 'prize'])
                ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
                ->whereIn('winning_ticket_serial', $userSerials)
                ->orderByDesc('drawn_at')
                ->limit(10)
                ->get();

            $winningRecords = $winners->map(function (DrawWinner $w) {
                $prize = $w->prize ?? $w->draw?->prize;
                $usd = $prize && isset($prize->valuation_usd_cents)
                    ? (int) round($prize->valuation_usd_cents / 100)
                    : 0;

                return [
                    'winner_id' => (string) $w->id,
                    'draw_id' => (string) $w->draw_id,
                    'winning_ticket_serial' => (string) $w->winning_ticket_serial,
                    'prize_title_ar' => (string) ($prize?->title_ar ?? $w->draw?->title_ar ?? ''),
                    'prize_title_en' => (string) ($prize?->title_en ?? $w->draw?->title_en ?? ''),
                    'prize_valuation_usd' => $usd,
                    'prize_delivered' => (bool) $w->prize_delivered,
                    'drawn_at' => $w->drawn_at?->toIso8601String(),
                ];
            })->values()->all();
        }

        return $this->successResponse([
            'items' => $claims,
            'winning_records' => $winningRecords,
        ]);
    }

    /**
     * Submit or update a Winner KYC & Prize Claim request and notify administrators.
     */
    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (($user->auth_provider === 'guest' && $user->email_verified_at === null) || in_array($user->currentAccessToken()?->name, ['guest_session_token', 'learner_remember_token'], true)) {
            return $this->failResponse(
                'ERR_FORBIDDEN',
                'يرجى تسجيل الدخول الكامل لتقديم طلب استلام الجائزة.',
                [],
                403
            );
        }

        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:180'],
            'national_id' => ['required', 'string', 'max:100'],
            'governorate' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:40', 'regex:/^\+?[0-9]+$/'],
            'learner_notes' => ['nullable', 'string', 'max:1000'],
            'winning_ticket_serial' => ['nullable', 'string', 'max:64'],
            'prize_title_ar' => ['nullable', 'string', 'max:255'],
            'prize_title_en' => ['nullable', 'string', 'max:255'],
            'prize_valuation_usd' => ['nullable', 'integer', 'min:0'],
        ]);

        $userSerials = Ticket::where('user_id', $user->id)
            ->pluck('serial_number')
            ->flatMap(function (string $s): array {
                $clean = ltrim(trim($s), '#');
                return [$s, $clean, '#' . $clean];
            })
            ->unique()
            ->values()
            ->all();

        $rawSerial = trim((string) ($validated['winning_ticket_serial'] ?? ''));
        if ($rawSerial !== '') {
            $cleanRaw = ltrim($rawSerial, '#');
            $ownsSerial = in_array($rawSerial, $userSerials, true)
                || in_array($cleanRaw, $userSerials, true)
                || in_array('#' . $cleanRaw, $userSerials, true);

            if (!$ownsSerial) {
                return $this->failResponse(
                    'ERR_TICKET_NOT_OWNED',
                    'لا يمكنك تقديم طلب استلام جائزة لتذكرة لا تنتمي إلى حسابك.',
                    [],
                    403
                );
            }
            $candidateSerials = [$rawSerial, $cleanRaw, '#' . $cleanRaw];
        } else {
            $candidateSerials = $userSerials;
        }

        $matchedWinner = !empty($candidateSerials)
            ? DrawWinner::with(['draw', 'prize'])
                ->whereHas('draw', fn ($q) => $q->where('status', 'completed'))
                ->whereIn('winning_ticket_serial', $candidateSerials)
                ->orderByDesc('drawn_at')
                ->first()
            : null;

        $normalizedUserEmail = strtolower(trim((string) $user->email));
        $isDemoLearner = !app()->isProduction()
            && in_array($normalizedUserEmail, ['mock_student@example.com', 'demo@knzin.com'], true)
            && (app()->environment('local', 'testing') || (bool) config('knzin.auth.expose_dev_otp', false));

        if (!$matchedWinner && !($isDemoLearner && $rawSerial === '')) {
            return $this->failResponse(
                'ERR_NOT_A_WINNER',
                'هذه التذكرة ليست مسجلة كتذكرة فائزة في السحوبات المنتهية.',
                [],
                422
            );
        }

        $claim = DB::transaction(function () use ($user, $validated, $matchedWinner) {
            $canonicalSerial = $matchedWinner
                ? (str_starts_with((string) $matchedWinner->winning_ticket_serial, '#')
                    ? (string) $matchedWinner->winning_ticket_serial
                    : ('#' . $matchedWinner->winning_ticket_serial))
                : ('#KNZ-CLM-' . strtoupper(substr(md5((string) $user->id), 0, 6)));

            $prize = $matchedWinner?->prize ?? $matchedWinner?->draw?->prize;
            $resolvedUsd = $prize && isset($prize->valuation_usd_cents)
                ? (int) round($prize->valuation_usd_cents / 100)
                : (int) ($validated['prize_valuation_usd'] ?? 0);

            $resolvedTitleAr = $prize?->title_ar
                ?? $matchedWinner?->draw?->title_ar
                ?? ($validated['prize_title_ar'] ?? null);
            $resolvedTitleEn = $prize?->title_en
                ?? $matchedWinner?->draw?->title_en
                ?? ($validated['prize_title_en'] ?? null);

            $existing = WinnerPrizeClaim::where('user_id', $user->id)
                ->where('winning_ticket_serial', $canonicalSerial)
                ->lockForUpdate()
                ->first();

            if ($existing) {
                $existing->update([
                    'draw_id' => $matchedWinner?->draw_id ?? $existing->draw_id,
                    'winner_id' => $matchedWinner?->id ?? $existing->winner_id,
                    'prize_title_ar' => $resolvedTitleAr ?? $existing->prize_title_ar,
                    'prize_title_en' => $resolvedTitleEn ?? $existing->prize_title_en,
                    'prize_valuation_usd' => $resolvedUsd > 0 ? $resolvedUsd : $existing->prize_valuation_usd,
                    'full_name' => trim($validated['full_name']),
                    'national_id' => trim($validated['national_id']),
                    'governorate' => trim($validated['governorate']),
                    'phone' => trim($validated['phone']),
                    'learner_notes' => isset($validated['learner_notes']) ? trim((string) $validated['learner_notes']) : $existing->learner_notes,
                    'status' => $existing->status === 'rejected' ? 'pending' : $existing->status,
                ]);
                $claim = $existing->fresh();
            } else {
                $claim = WinnerPrizeClaim::create([
                    'user_id' => $user->id,
                    'draw_id' => $matchedWinner?->draw_id,
                    'winner_id' => $matchedWinner?->id,
                    'winning_ticket_serial' => $canonicalSerial,
                    'prize_title_ar' => $resolvedTitleAr,
                    'prize_title_en' => $resolvedTitleEn,
                    'prize_valuation_usd' => $resolvedUsd,
                    'full_name' => trim($validated['full_name']),
                    'national_id' => trim($validated['national_id']),
                    'governorate' => trim($validated['governorate']),
                    'phone' => trim($validated['phone']),
                    'learner_notes' => isset($validated['learner_notes']) ? trim((string) $validated['learner_notes']) : null,
                    'status' => 'pending',
                ]);
            }

            if ($matchedWinner && (empty($matchedWinner->winner_governorate) || $matchedWinner->winner_governorate === 'SD')) {
                $matchedWinner->update([
                    'winner_governorate' => trim($validated['governorate']),
                ]);
            }

            $versionKey = (string) ($claim->updated_at?->timestamp ?? time());

            DB::afterCommit(function () use ($claim, $versionKey) {
                $adminRecipients = User::query()
                    ->where('status', 'active')
                    ->whereHas('capabilities', function ($query) {
                        $query->where('status', 'active')
                            ->whereIn('capability', [
                                AdminCapabilities::MANAGE_PLATFORM_SETTINGS,
                                AdminCapabilities::ISSUE_KYC_APPROVAL,
                            ]);
                    })
                    ->get();

                $expectedIds = [];
                foreach ($adminRecipients as $admin) {
                    $expectedIds[$admin->id] = Uuid::uuid5(
                        Uuid::NAMESPACE_OID,
                        "winner_claim_admin:{$claim->id}:{$versionKey}:{$admin->id}"
                    )->toString();
                }

                $existingIds = !empty($expectedIds)
                    ? array_flip(
                        DB::table('notifications')
                            ->whereIn('id', array_values($expectedIds))
                            ->pluck('id')
                            ->all()
                    )
                    : [];

                foreach ($adminRecipients as $admin) {
                    $notifId = $expectedIds[$admin->id];
                    if (!isset($existingIds[$notifId])) {
                        $notification = new WinnerClaimSubmittedAdminNotification($claim, $admin, $versionKey);
                        try {
                            $admin->notify($notification);
                        } catch (\Throwable $e) {
                            \Illuminate\Support\Facades\Log::warning('WinnerClaimSubmittedAdminNotification mail delivery failed; persisting in-app notification', [
                                'claim_id' => $claim->id,
                                'admin_id' => $admin->id,
                                'error' => $e->getMessage(),
                            ]);
                            try {
                                $admin->notifyNow($notification, ['database']);
                            } catch (\Throwable $inner) {
                                // Ignore secondary failure so learner KYC submission succeeds
                            }
                        }
                    }
                }
            });

            return $claim;
        });

        return $this->successResponse($claim, 201);
    }
}

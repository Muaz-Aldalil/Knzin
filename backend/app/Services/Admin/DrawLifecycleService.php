<?php

declare(strict_types=1);

namespace App\Services\Admin;

use App\Exceptions\AdminStateConflictException;
use App\Exceptions\ProtectedFieldException;
use App\Models\Draw;
use App\Models\DrawWinner;
use App\Models\Prize;
use App\Models\PromotionalAward;
use App\Models\Ticket;
use App\Models\User;
use App\Models\WinnerPrizeClaim;
use App\Notifications\DrawConcludedNotification;
use App\Notifications\NewPrizeNotification;
use App\Notifications\WinnerKycNotification;
use App\Services\PlatformSettingsService;
use App\Services\TicketMintingService;
use App\Support\KsaTime;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Ramsey\Uuid\Uuid;

class DrawLifecycleService
{
    public function __construct(
        private readonly DrawSeedService $seedService = new DrawSeedService(),
        private readonly AdminAuditWriter $auditWriter = new AdminAuditWriter()
    ) {
    }

    /**
     * Normalize any ticket serial string so it uses the canonical #KNZ-26-XXXX-YYYY format
     * and never exposes an 'ADM' prefix.
     */
    public static function normalizeTicketSerial(?string $serial, ?int $fallbackSeed = null): string
    {
        $clean = trim((string) $serial);
        if ($clean === '') {
            return TicketMintingService::generateStandardSerial($fallbackSeed, true, 2026);
        }

        if (preg_match('/^#?KNZ-ADM-(\d+)$/i', $clean, $m)) {
            return TicketMintingService::generateStandardSerial((int) $m[1], true, 2026);
        }

        if (preg_match('/^#?KNZ-2026-(\d+)$/i', $clean, $m)) {
            return TicketMintingService::generateStandardSerial(50000 + (int) $m[1], true, 2026);
        }

        return str_starts_with($clean, '#') ? $clean : ('#' . $clean);
    }

    /**
     * Check whether a winner display name is empty or an internal placeholder ('KNZiN', 'فائز #KNZ •••').
     */
    public static function isPlaceholderWinnerName(?string $name): bool
    {
        $trimmed = trim((string) $name);
        if ($trimmed === '') {
            return true;
        }

        $lower = mb_strtolower($trimmed, 'UTF-8');
        if (
            $lower === 'knzin' ||
            str_contains($lower, 'knzin reserve') ||
            str_contains($lower, 'reserve pool') ||
            str_contains($trimmed, 'فائز #KNZ')
        ) {
            return true;
        }

        return false;
    }

    /**
     * Resolve the active Winner Name Format rule from landing.draw_content CMS settings.
     */
    public static function resolveWinnerNameFormat(?string $overrideFormat = null): string
    {
        $validFormats = [
            'first_and_starred_rest',
            'first_and_starred_last',
            'first_only',
            'first_and_initials',
            'exact',
        ];

        if ($overrideFormat !== null && in_array($overrideFormat, $validFormats, true)) {
            return $overrideFormat;
        }

        $config = self::getDrawContentConfig();
        $storedFormat = $config['stored_format'] ?? null;
        if (is_string($storedFormat) && in_array($storedFormat, $validFormats, true)) {
            return $storedFormat;
        }

        return 'first_and_starred_rest';
    }

    /**
     * Format a full winner name according to the configured Winner Name Formatting rule.
     *
     * Supported modes:
     * - first_and_starred_rest: "أحمد محمد علي" -> "أحمد م*** ع***"
     * - first_and_starred_last: "أحمد محمد علي" -> "أحمد ع***"
     * - first_only:             "أحمد محمد علي" -> "أحمد"
     * - first_and_initials:     "أحمد محمد علي" -> "أحمد م. ع."
     * - exact:                  "أحمد محمد علي" -> "أحمد محمد علي"
     */
    public static function formatWinnerDisplayName(string $rawName, ?string $format = null): string
    {
        $trimmed = trim(preg_replace('/\s+/u', ' ', $rawName) ?? '');
        if ($trimmed === '') {
            return '';
        }

        $effectiveFormat = self::resolveWinnerNameFormat($format);
        if ($effectiveFormat === 'exact') {
            return $trimmed;
        }

        $parts = preg_split('/\s+/u', $trimmed, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        if (empty($parts)) {
            return $trimmed;
        }

        $first = $parts[0];
        if (count($parts) === 1) {
            if ($effectiveFormat === 'first_only') {
                return str_replace('*', '', $first) ?: $first;
            }
            if (str_contains($first, '*')) {
                return $first;
            }
            return $first;
        }

        if ($effectiveFormat === 'first_only') {
            return str_replace('*', '', $first) ?: $first;
        }

        if ($effectiveFormat === 'first_and_starred_last') {
            $last = $parts[count($parts) - 1];
            $cleanLast = str_replace('*', '', $last);
            $maskedLast = $cleanLast !== ''
                ? (mb_substr($cleanLast, 0, 1, 'UTF-8') . '***')
                : $last;
            return $first . ' ' . $maskedLast;
        }

        if ($effectiveFormat === 'first_and_initials') {
            $restInitials = [];
            for ($i = 1; $i < count($parts); $i++) {
                $cleanPart = str_replace(['*', '.'], '', $parts[$i]);
                if ($cleanPart !== '') {
                    $restInitials[] = mb_substr($cleanPart, 0, 1, 'UTF-8') . '.';
                }
            }
            return empty($restInitials) ? $first : ($first . ' ' . implode(' ', $restInitials));
        }

        // Default: first_and_starred_rest
        $maskedRest = [];
        for ($i = 1; $i < count($parts); $i++) {
            $part = $parts[$i];
            if (str_contains($part, '*')) {
                $maskedRest[] = $part;
            } else {
                $maskedRest[] = mb_substr($part, 0, 1, 'UTF-8') . '***';
            }
        }

        return $first . ' ' . implode(' ', $maskedRest);
    }

    /**
     * Request-level memoized cache for `landing.draw_content` virtual profiles & name format,
     * preventing N+1 `platform_settings` queries when serializing 10+ winners.
     *
     * @var array{profiles: array<int, array{name: string, governorate: string, avatar_url: string|null}>, stored_format: string|null}|null
     */
    private static ?array $cachedDrawContentConfig = null;

    public static function flushDrawContentConfigCache(): void
    {
        self::$cachedDrawContentConfig = null;
    }

    /**
     * Load & memoize `landing.draw_content` profiles and name format from cached PlatformSettingsService
     * without hitting `information_schema.tables` or querying `platform_settings` per row.
     *
     * @return array{profiles: array<int, array{name: string, governorate: string, avatar_url: string|null}>, stored_format: string|null}
     */
    private static function getDrawContentConfig(): array
    {
        if (self::$cachedDrawContentConfig !== null) {
            return self::$cachedDrawContentConfig;
        }

        $defaultProfiles = [
            ['name' => 'أحمد محمد الشمري', 'governorate' => 'بغداد', 'avatar_url' => null],
            ['name' => 'سارة خالد العتيبي', 'governorate' => 'البصرة', 'avatar_url' => null],
            ['name' => 'مرتضى حسن الكبيسي', 'governorate' => 'أربيل', 'avatar_url' => null],
            ['name' => 'زينب كريم الدوسري', 'governorate' => 'النجف', 'avatar_url' => null],
            ['name' => 'علي راشد العبيدي', 'governorate' => 'الموصل', 'avatar_url' => null],
            ['name' => 'حسين طارق الحربي', 'governorate' => 'كربلاء', 'avatar_url' => null],
            ['name' => 'نور الهدى محمود', 'governorate' => 'بابل', 'avatar_url' => null],
            ['name' => 'مصطفى جاسم المنصوري', 'governorate' => 'كركوك', 'avatar_url' => null],
            ['name' => 'فاطمة سعيد القحطاني', 'governorate' => 'السليمانية', 'avatar_url' => null],
            ['name' => 'عمر خليل الزهراني', 'governorate' => 'الأنبار', 'avatar_url' => null],
            ['name' => 'حسن قاسم المالكي', 'governorate' => 'ذي قار', 'avatar_url' => null],
            ['name' => 'مريم نبيل العامري', 'governorate' => 'بغداد', 'avatar_url' => null],
        ];

        $profiles = $defaultProfiles;
        $storedFormat = null;

        try {
            $settingValue = app(PlatformSettingsService::class)->get('landing.draw_content');
            if (is_array($settingValue)) {
                if (!empty($settingValue['winner_name_format']) && is_string($settingValue['winner_name_format'])) {
                    $storedFormat = trim($settingValue['winner_name_format']);
                }
                if (!empty($settingValue['virtual_winner_profiles']) && is_array($settingValue['virtual_winner_profiles'])) {
                    $validCustom = [];
                    foreach ($settingValue['virtual_winner_profiles'] as $item) {
                        if (!is_array($item)) {
                            continue;
                        }
                        $itemName = trim((string) ($item['name'] ?? ''));
                        if ($itemName === '') {
                            continue;
                        }
                        $validCustom[] = [
                            'name' => $itemName,
                            'governorate' => trim((string) ($item['governorate'] ?? $item['country_code'] ?? 'SA')) ?: 'SA',
                            'avatar_url' => !empty($item['avatar_url']) ? trim((string) $item['avatar_url']) : null,
                        ];
                    }
                    if (!empty($validCustom)) {
                        $profiles = $validCustom;
                    }
                }
            }
        } catch (\Throwable) {
            // Safe fallback to canonical profiles
        }

        self::$cachedDrawContentConfig = [
            'profiles' => $profiles,
            'stored_format' => $storedFormat,
        ];

        return self::$cachedDrawContentConfig;
    }

    /**
     * Pick a single uniformly random Ticket from a constrained Builder using indexed COUNT + random OFFSET
     * instead of O(N log N) `ORDER BY RAND()` temporary-table filesorts.
     */
    private static function pickRandomTicket(Builder $query): ?Ticket
    {
        $total = (clone $query)->count();
        if ($total <= 0) {
            return null;
        }

        $offset = $total === 1 ? 0 : random_int(0, $total - 1);

        /** @var Ticket|null $ticket */
        $ticket = (clone $query)->offset($offset)->limit(1)->first();

        return $ticket;
    }

    /**
     * Sample N pseudo-random active ticket serial numbers using O(log N) B-Tree keyset range seeks
     * on the indexed `serial_number` column (zero `ORDER BY RAND()`, zero large `OFFSET` scans),
     * falling back to bounded index reads when the pool is small or uses non-standard prefixes.
     *
     * @param  array<int, string>  $excludeSerials
     * @return array<int, string>
     */
    private static function sampleRandomActiveSerials(int $needed, array $excludeSerials): array
    {
        $excludeLookup = array_fill_keys($excludeSerials, true);
        $alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
        $slices = 4;
        $perSlice = (int) ceil(($needed + 16) / $slices);
        $seen = [];
        $collected = [];

        $appendRows = static function (array $rows) use (&$seen, &$collected, $excludeLookup): void {
            foreach ($rows as $raw) {
                $s = (string) $raw;
                if (isset($seen[$s]) || isset($excludeLookup[$s]) || isset($excludeLookup[ltrim($s, '#')])) {
                    continue;
                }
                $seen[$s] = true;
                $collected[] = $s;
            }
        };

        // 4 O(log N) B-Tree seeks across the serial_number unique index (e.g. KNZ-26-X / #KNZ-26-X)
        for ($i = 0; $i < $slices; $i++) {
            $c1 = $alphabet[random_int(0, strlen($alphabet) - 1)];
            $c2 = $alphabet[random_int(0, strlen($alphabet) - 1)];
            $seekPrefix = "KNZ-26-{$c1}{$c2}";

            $rows = Ticket::query()
                ->where('status', 'active')
                ->where('serial_number', '>=', $seekPrefix)
                ->orderBy('serial_number', 'asc')
                ->limit($perSlice)
                ->pluck('serial_number')
                ->all();

            $appendRows($rows);
        }

        // Fallback/top-up if tickets use a different prefix (e.g., #KNZ- or legacy serials) or small table
        if (count($collected) < $needed) {
            $fallbackRows = Ticket::query()
                ->where('status', 'active')
                ->orderBy('serial_number', 'asc')
                ->limit($needed + count($excludeLookup) + 16)
                ->pluck('serial_number')
                ->all();

            $appendRows($fallbackRows);
        }

        shuffle($collected);

        return array_slice($collected, 0, $needed);
    }

    /**
     * Resolve a realistic masked learner name, country/governorate, and optional avatar URL
     * from the Admin-configured Non-Real Winner Profiles Pool (with canonical fallback).
     *
     * @return array{name: string, raw_name: string, governorate: string, avatar_url: string|null}
     */
    public static function resolveDefaultWinnerProfile(?string $serial = null, ?string $formatOverride = null): array
    {
        self::getDrawContentConfig();

        $profiles = self::$cachedDrawContentConfig['profiles'];
        $storedFormat = self::$cachedDrawContentConfig['stored_format'];

        $hash = abs((int) crc32((string) ($serial ?: 'knz-default')));
        $chosen = $profiles[$hash % count($profiles)];
        $rawName = (string) $chosen['name'];
        $formattedName = self::formatWinnerDisplayName($rawName, $formatOverride ?? $storedFormat);

        return [
            'name' => $formattedName,
            'raw_name' => $rawName,
            'governorate' => (string) $chosen['governorate'],
            'avatar_url' => $chosen['avatar_url'] ?? null,
        ];
    }

    /**
     * Return canonical USD valuation for a draw tier.
     */
    public static function defaultValuationUsdForTier(?string $tier): float
    {
        return match ($tier) {
            'monthly' => 100000.0,
            'weekly' => 30000.0,
            'hourly' => 100.0,
            default => 6000.0,
        };
    }

    /**
     * Return canonical bundled local WebP prize image path for a draw tier.
     */
    public static function defaultImageUrlForTier(?string $tier): string
    {
        return match (strtolower((string) $tier)) {
            'monthly' => '/images/prizes/cash-monthly.webp',
            'weekly' => '/images/prizes/cash-weekly.webp',
            'hourly' => '/images/prizes/cash-hourly.webp',
            default => '/images/prizes/cash-daily.webp',
        };
    }

    /**
     * Create a new draw in private draft state (or immediately active if activate_immediately is true).
     */
    public function createDraft(array $data, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($data, $actor, $auditContext) {
            $activateImmediately = filter_var($data['activate_immediately'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $startsAt = KsaTime::parseToUtc($data['starts_at']);
            $endsAt = KsaTime::parseToUtc($data['ends_at']);

            if ($activateImmediately) {
                if ($startsAt->greaterThan(now())) {
                    $startsAt = now()->subMinute();
                }
                if ($endsAt->lessThanOrEqualTo(now()) || $endsAt->lessThanOrEqualTo($startsAt)) {
                    $endsAt = match ($data['tier'] ?? 'daily') {
                        'hourly' => now()->addHour(),
                        'daily' => now()->addHours(24),
                        'weekly' => now()->addDays(7),
                        default => now()->addDays(30),
                    };
                }
            }

            $draw = Draw::create([
                'tier' => $data['tier'],
                'execution_type' => $data['execution_type'] ?? 'scheduled',
                'title_ar' => $data['title_ar'],
                'title_en' => $data['title_en'],
                'status' => 'upcoming',
                'is_published' => false,
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'broadcast_url' => $data['broadcast_url'] ?? null,
                'total_eligible_tickets' => 0,
            ]);

            if ($activateImmediately) {
                Draw::where('tier', $draw->tier)
                    ->where('id', '!=', $draw->id)
                    ->where('status', '!=', 'completed')
                    ->update([
                        'is_published' => false,
                        'status' => 'upcoming',
                    ]);

                $commitment = $this->seedService->generateAndCommit($draw);
                $draw->update([
                    'status' => 'active',
                    'server_seed_hash' => $commitment['hash'],
                    'server_seed_encrypted' => $commitment['encrypted'],
                    'seed_committed_at' => $commitment['committed_at'],
                    'is_published' => true,
                    'published_at' => now(),
                    'published_by_user_id' => $actor->id,
                ]);
            }

            // Optional inline prize creation for 1-step Draw + Prize creation
            $prizeUsdCents = null;
            if (!empty($data['prize_valuation_usd_cents'])) {
                $prizeUsdCents = (int) $data['prize_valuation_usd_cents'];
            } elseif (!empty($data['prize_valuation_usd'])) {
                $prizeUsdCents = (int) round(((float) $data['prize_valuation_usd']) * 100);
            }

            if (
                $prizeUsdCents !== null ||
                !empty($data['prize_title_ar']) ||
                !empty($data['prize_title_en']) ||
                !empty($data['prize_image_url']) ||
                $activateImmediately
            ) {
                $defaultTierCents = (int) round(self::defaultValuationUsdForTier($draw->tier) * 100);
                $effectiveCents = $prizeUsdCents ?: $defaultTierCents;
                $usdFormatted = '$' . number_format((int) round($effectiveCents / 100)) . ' USD';
                Prize::create([
                    'draw_id' => $draw->id,
                    'title_ar' => !empty($data['prize_title_ar']) ? $data['prize_title_ar'] : $draw->title_ar,
                    'title_en' => !empty($data['prize_title_en']) ? $data['prize_title_en'] : $draw->title_en,
                    'description_ar' => $data['prize_description_ar'] ?? $draw->title_ar,
                    'description_en' => $data['prize_description_en'] ?? $draw->title_en,
                    'category' => $data['prize_category'] ?? 'cash',
                    'valuation_usd_cents' => $effectiveCents,
                    'display_iqd_label' => $usdFormatted,
                    'image_url' => !empty($data['prize_image_url']) ? $data['prize_image_url'] : self::defaultImageUrlForTier($draw->tier),
                ]);
            }

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.created',
                    targetType: 'draw',
                    targetId: $draw->id,
                    beforeState: null,
                    afterState: [
                        'tier' => $draw->tier,
                        'title_en' => $draw->title_en,
                        'starts_at' => $draw->starts_at?->toIso8601String(),
                        'ends_at' => $draw->ends_at?->toIso8601String(),
                        'is_published' => (bool) $draw->is_published,
                    ]
                );
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

            return $draw;
        });
    }

    /**
     * Update an operational draw obeying D1-D9 integrity boundaries.
     */
    public function update(Draw $draw, array $data, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($draw, $data, $auditContext) {
            // Lock row for update
            /** @var Draw $lockedDraw */
            $lockedDraw = Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail();

            // Invariant: Concluded draws can only update US6 AC5 metadata
            if ($lockedDraw->status === 'completed') {
                $allowedOnCompleted = ['broadcast_url'];
                foreach (array_keys($data) as $field) {
                    if (!in_array($field, $allowedOnCompleted, true)) {
                        throw new ProtectedFieldException("Field '{$field}' cannot be modified on a concluded draw.");
                    }
                }
            }

            // Invariant D1: Tier cannot be changed if stored completed or effective active (now >= starts_at)
            if (array_key_exists('tier', $data) && $data['tier'] !== $lockedDraw->tier) {
                if ($lockedDraw->status === 'completed' || ($lockedDraw->starts_at && Carbon::now()->greaterThanOrEqualTo($lockedDraw->starts_at))) {
                    throw new AdminStateConflictException('Cannot change tier on an active or concluded draw.');
                }
            }

            $effectiveStatus = $lockedDraw->computeEffectiveStatus();
            $isActiveOrLocked = in_array($lockedDraw->status, ['active', 'locked'], true)
                || in_array($effectiveStatus, ['active', 'locked'], true);

            $newStartsAt = array_key_exists('starts_at', $data) ? KsaTime::parseToUtc($data['starts_at']) : $lockedDraw->starts_at;
            $newEndsAt = array_key_exists('ends_at', $data) ? KsaTime::parseToUtc($data['ends_at']) : $lockedDraw->ends_at;

            // Invariant D4: Schedule dates read-only when a canonical winner exists on non-active draws
            $hasWinner = DrawWinner::where('draw_id', $lockedDraw->id)->exists();
            if ($hasWinner && !$isActiveOrLocked) {
                if (array_key_exists('starts_at', $data) && $lockedDraw->starts_at && $newStartsAt && !$newStartsAt->equalTo($lockedDraw->starts_at)) {
                    throw new AdminStateConflictException('Schedule starts_at is read-only after canonical winner record is created.');
                }
                if (array_key_exists('ends_at', $data) && $lockedDraw->ends_at && $newEndsAt && !$newEndsAt->equalTo($lockedDraw->ends_at)) {
                    throw new AdminStateConflictException('Schedule ends_at is read-only after canonical winner record is created.');
                }
            }

            // Invariant D2: ends_at > starts_at
            if ($newStartsAt && $newEndsAt && $newEndsAt->lessThanOrEqualTo($newStartsAt)) {
                throw ValidationException::withMessages([
                    'ends_at' => ['Draw ends_at must be strictly after starts_at.'],
                ]);
            }

            // Invariant D3: If seed committed on an upcoming draw, starts_at >= seed_committed_at
            if ($lockedDraw->seed_committed_at && $newStartsAt && !$isActiveOrLocked) {
                if ($newStartsAt->lessThan($lockedDraw->seed_committed_at)) {
                    throw new AdminStateConflictException('starts_at cannot be set earlier than cryptographic seed commitment time.');
                }
            }

            $before = $lockedDraw->only([
                'title_ar', 'title_en', 'tier', 'execution_type',
                'starts_at', 'ends_at', 'broadcast_url'
            ]);

            $updatePayload = array_filter([
                'title_ar' => $data['title_ar'] ?? $lockedDraw->title_ar,
                'title_en' => $data['title_en'] ?? $lockedDraw->title_en,
                'tier' => $data['tier'] ?? $lockedDraw->tier,
                'execution_type' => $data['execution_type'] ?? $lockedDraw->execution_type,
                'starts_at' => $newStartsAt,
                'ends_at' => $newEndsAt,
                'broadcast_url' => array_key_exists('broadcast_url', $data) ? $data['broadcast_url'] : $lockedDraw->broadcast_url,
            ], fn ($v) => $v !== null);

            if (array_key_exists('ends_at', $data) && $newEndsAt && $newEndsAt->greaterThan(Carbon::now()) && $lockedDraw->status !== 'completed') {
                $updatePayload['seed_revealed_at'] = null;
            }

            $lockedDraw->update($updatePayload);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.updated',
                    targetType: 'draw',
                    targetId: $lockedDraw->id,
                    beforeState: $before,
                    afterState: $lockedDraw->only(array_keys($before))
                );
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

            return $lockedDraw;
        });
    }

    /**
     * Atomically publish a draw with cryptographic pre-commitment before window opens.
     */
    public function publish(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($draw, $actor, $auditContext) {
            /** @var Draw $lockedDraw */
            $lockedDraw = Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail();

            if ($lockedDraw->is_published) {
                throw new AdminStateConflictException('Draw is already published.');
            }

            if ($lockedDraw->server_seed_hash !== null) {
                throw new AdminStateConflictException('Draw already has a committed seed.');
            }

            if ($lockedDraw->starts_at && Carbon::now()->greaterThanOrEqualTo($lockedDraw->starts_at)) {
                throw new AdminStateConflictException('Cannot publish draw: schedule starts_at has already passed.');
            }

            $commitment = $this->seedService->generateAndCommit($lockedDraw);

            $lockedDraw->update([
                'server_seed_hash' => $commitment['hash'],
                'server_seed_encrypted' => $commitment['encrypted'],
                'seed_committed_at' => $commitment['committed_at'],
                'is_published' => true,
                'published_at' => now(),
                'published_by_user_id' => $actor->id,
            ]);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.published',
                    targetType: 'draw',
                    targetId: $lockedDraw->id,
                    beforeState: ['is_published' => false],
                    afterState: [
                        'is_published' => true,
                        'server_seed_hash' => $commitment['hash'],
                        'seed_committed_at' => $commitment['committed_at']->toIso8601String(),
                    ]
                );
            }

            // Hook NewPrizeNotification to parent draw publication (batched idempotency check per chunk)
            $prizes = Prize::where('draw_id', $lockedDraw->id)->get();
            if ($prizes->isNotEmpty()) {
                DB::afterCommit(function () use ($lockedDraw, $prizes) {
                    User::where('status', 'active')
                        ->with('notificationPreferences')
                        ->chunkById(250, function ($users) use ($prizes, $lockedDraw) {
                            foreach ($prizes as $prize) {
                                $expectedIds = [];
                                foreach ($users as $u) {
                                    $expectedIds[$u->id] = Uuid::uuid5(
                                        Uuid::NAMESPACE_OID,
                                        "prize_pub:{$prize->id}:{$u->id}"
                                    )->toString();
                                }

                                $existingIds = array_flip(
                                    DB::table('notifications')
                                        ->whereIn('id', array_values($expectedIds))
                                        ->pluck('id')
                                        ->all()
                                );

                                foreach ($users as $user) {
                                    $notifId = $expectedIds[$user->id];
                                    if (!isset($existingIds[$notifId]) && $user->allowsNotificationCategory('prize_draw_promotions')) {
                                        $user->notify(new NewPrizeNotification($prize, $lockedDraw, $user));
                                    }
                                }
                            }
                        });
                });
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache();
            \App\Http\Controllers\DrawController::flushDrawsCache();
            \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

            return $lockedDraw;
        });
    }

    /**
     * Alias for complete() to support settle() callers.
     */
    public function settle(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return $this->complete($draw, $actor, $auditContext);
    }

    /**
     * Mark a draw as completed and reveal the cryptographic seed for an existing canonical winner.
     */
    public function complete(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($draw, $auditContext) {
            /** @var Draw $lockedDraw */
            $lockedDraw = Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail();

            if ($lockedDraw->status === 'completed') {
                // Idempotent replay
                return $lockedDraw;
            }

            // Invariant: Canonical winner record MUST exist before marking completed
            $hasWinner = DrawWinner::where('draw_id', $lockedDraw->id)->exists();
            if (!$hasWinner) {
                throw new AdminStateConflictException('ERR_CANONICAL_RESULT_MISSING: Cannot complete draw without an existing canonical winner record.');
            }

            $revealedSeed = null;
            if ($lockedDraw->server_seed_hash !== null && $lockedDraw->server_seed_encrypted !== null) {
                $revealedSeed = $this->seedService->reveal($lockedDraw);
            }

            $lockedDraw->update([
                'status' => 'completed',
                'server_seed_revealed' => $revealedSeed,
                'seed_revealed_at' => $lockedDraw->seed_revealed_at ?? now(),
            ]);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.completed',
                    targetType: 'draw',
                    targetId: $lockedDraw->id,
                    beforeState: ['status' => $lockedDraw->getOriginal('status')],
                    afterState: [
                        'status' => 'completed',
                        'has_revealed_seed' => $revealedSeed !== null,
                    ]
                );
            }

            // Hook Winner KYC & Draw Concluded notification dispatch strictly after transaction commits
            $winner = DrawWinner::where('draw_id', $lockedDraw->id)->first();
            if ($winner) {
                $this->dispatchWinnerKycNotificationIfEligible($winner, $lockedDraw);
                $this->dispatchDrawConcludedNotifications($lockedDraw, $winner);
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

            return $lockedDraw;
        });
    }

    /**
     * Reusable helper to dispatch WinnerKycNotification to real learner ticket holders after transaction commit.
     */
    protected function dispatchWinnerKycNotificationIfEligible(DrawWinner $winner, Draw $draw, ?Ticket $preloadedTicket = null, bool $serialChanged = false): void
    {
        $notifId = Uuid::uuid5(Uuid::NAMESPACE_OID, "winner_kyc:{$winner->id}")->toString();

        if ($serialChanged) {
            DB::table('notifications')->where('id', $notifId)->delete();
        }

        $rawSerial = (string) $winner->winning_ticket_serial;
        $cleanSerial = ltrim($rawSerial, '#');
        $ticket = $preloadedTicket ?: Ticket::with('user')
            ->whereIn('serial_number', array_values(array_unique([$rawSerial, $cleanSerial, '#' . $cleanSerial])))
            ->first();
        if ($ticket && $ticket->user && $ticket->source_type !== 'admin_reserve') {
            $winnerUser = $ticket->user;
            $winnerWithPrize = $winner->loadMissing('prize');
            DB::afterCommit(function () use ($winnerUser, $winnerWithPrize, $draw, $notifId) {
                if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                    $winnerUser->notify(new WinnerKycNotification($winnerWithPrize, $draw));
                }
            });
        }
    }

    /**
     * Dispatch DrawConcludedNotification to active eligible ticket holders (excluding the winner who already
     * receives WinnerKycNotification), respecting per-channel notification preferences.
     */
    protected function dispatchDrawConcludedNotifications(Draw $draw, DrawWinner $winner): void
    {
        $rawSerial = (string) $winner->winning_ticket_serial;
        $cleanSerial = ltrim($rawSerial, '#');
        $winningTicket = Ticket::query()
            ->whereIn('serial_number', array_values(array_unique([$rawSerial, $cleanSerial, '#' . $cleanSerial])))
            ->first();
        $winningUserId = ($winningTicket && $winningTicket->source_type !== 'admin_reserve')
            ? $winningTicket->user_id
            : null;

        $drawWithPrize = $draw->loadMissing('prize');
        $winnerWithPrize = $winner->loadMissing('prize');

        DB::afterCommit(function () use ($drawWithPrize, $winnerWithPrize, $winningUserId) {
            $eligibleUserIds = Ticket::query()
                ->where('status', 'active')
                ->where(function ($q) {
                    $q->whereNull('source_type')
                        ->orWhere('source_type', '!=', 'admin_reserve');
                })
                ->when($winningUserId !== null, fn ($q) => $q->where('user_id', '!=', $winningUserId))
                ->whereNotNull('user_id')
                ->distinct()
                ->pluck('user_id')
                ->all();

            if (empty($eligibleUserIds)) {
                return;
            }

            $users = User::with('notificationPreferences')
                ->whereIn('id', $eligibleUserIds)
                ->where('status', 'active')
                ->where('email', '!=', 'reserve-pool@knzin.com')
                ->get();

            $notifMap = [];
            foreach ($users as $user) {
                $notifId = Uuid::uuid5(
                    Uuid::NAMESPACE_OID,
                    "draw_concluded:{$drawWithPrize->id}:{$user->id}"
                )->toString();
                $notifMap[$notifId] = $user;
            }

            if (empty($notifMap)) {
                return;
            }

            $existingNotifIds = DB::table('notifications')
                ->whereIn('id', array_keys($notifMap))
                ->pluck('id')
                ->flip()
                ->all();

            foreach ($notifMap as $notifId => $user) {
                if (!isset($existingNotifIds[$notifId])) {
                    $user->notify(new DrawConcludedNotification($drawWithPrize, $winnerWithPrize, $user));
                }
            }
        });
    }

    /**
     * Create or update draw winner selection and display metadata.
     * Supports 'targeted' (specific serial or 1-click admin_reserve pick) and 'random_real'
     * (auto random paid learner ticket), and allows unlimited ticket re-selection across draws.
     */
    public function updateWinnerMetadata(Draw $draw, array $data, User $actor, ?AdminAuditContext $auditContext = null): DrawWinner
    {
        return DB::transaction(function () use ($draw, $data, $actor, $auditContext) {
            $winner = DrawWinner::where('draw_id', $draw->id)->lockForUpdate()->first();

            $selectionMode = $data['selection_mode'] ?? null;
            $rawTargetSerial = $data['target_ticket_serial'] ?? $data['winning_ticket_serial'] ?? null;
            $targetSerial = is_string($rawTargetSerial) && trim($rawTargetSerial) !== '' ? trim($rawTargetSerial) : null;
            $pickFromReserve = filter_var($data['pick_from_admin_reserve'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $beltSpinSeconds = array_key_exists('belt_spin_seconds', $data) && $data['belt_spin_seconds'] !== null
                ? max(3, min(120, (int) $data['belt_spin_seconds']))
                : null;

            $resolvedSerial = null;
            $resolvedMode = null;
            $matchedTicket = null;

            if ($selectionMode === 'random_real') {
                $matchedTicket = self::pickRandomTicket(
                    Ticket::with('user')
                        ->where('status', 'active')
                        ->where(function ($q) {
                            $q->whereNull('source_type')
                                ->orWhere('source_type', '!=', 'admin_reserve');
                        })
                );

                $resolvedSerial = $matchedTicket
                    ? self::normalizeTicketSerial($matchedTicket->serial_number)
                    : TicketMintingService::generateStandardSerial(null, true, 2026);
                $resolvedMode = 'random_real';
            } elseif ($targetSerial !== null) {
                $cleanSerial = ltrim($targetSerial, '#');
                $matchedTicket = Ticket::with('user')
                    ->whereIn('serial_number', [$targetSerial, $cleanSerial, '#' . $cleanSerial])
                    ->first();

                $resolvedSerial = self::normalizeTicketSerial($matchedTicket ? $matchedTicket->serial_number : $targetSerial);
                $resolvedMode = $selectionMode ?: 'targeted';
            } elseif ($pickFromReserve) {
                $matchedTicket = self::pickRandomTicket(
                    Ticket::with('user')
                        ->where('source_type', 'admin_reserve')
                        ->where('status', 'active')
                );

                $resolvedSerial = $matchedTicket
                    ? self::normalizeTicketSerial($matchedTicket->serial_number)
                    : TicketMintingService::generateStandardSerial(null, true, 2026);
                $resolvedMode = 'targeted';
            } elseif ($selectionMode !== null) {
                $resolvedMode = $selectionMode;
            }

            $isRealLearnerTicket = $matchedTicket
                && $matchedTicket->user
                && $matchedTicket->source_type !== 'admin_reserve'
                && $matchedTicket->user->email !== 'reserve-pool@knzin.com';

            if (!$winner) {
                if ($resolvedSerial === null && !array_key_exists('winner_masked_name', $data) && $beltSpinSeconds === null) {
                    throw new AdminStateConflictException('No canonical winner record exists for this draw.');
                }

                if ($resolvedSerial === null) {
                    $reserveTicket = self::pickRandomTicket(
                        Ticket::query()
                            ->where('source_type', 'admin_reserve')
                            ->where('status', 'active')
                    );
                    $resolvedSerial = $reserveTicket
                        ? self::normalizeTicketSerial($reserveTicket->serial_number)
                        : TicketMintingService::generateStandardSerial(null, true, 2026);
                }

                $prize = Prize::where('draw_id', $draw->id)->first();
                $formatOverride = isset($data['winner_name_format']) && is_string($data['winner_name_format'])
                    ? trim($data['winner_name_format'])
                    : null;
                $fallbackProfile = self::resolveDefaultWinnerProfile($resolvedSerial, $formatOverride);

                $rawProvidedName = isset($data['winner_masked_name'])
                    ? trim((string) $data['winner_masked_name'])
                    : (isset($data['masked_name']) ? trim((string) $data['masked_name']) : '');
                if ($rawProvidedName !== '' && !self::isPlaceholderWinnerName($rawProvidedName)) {
                    $defaultMaskedName = $formatOverride !== null
                        ? self::formatWinnerDisplayName($rawProvidedName, $formatOverride)
                        : $rawProvidedName;
                } elseif ($isRealLearnerTicket) {
                    $resolvedUserName = (string) ($matchedTicket->user->display_name ?: $matchedTicket->user->name);
                    $defaultMaskedName = !self::isPlaceholderWinnerName($resolvedUserName)
                        ? ($formatOverride !== null
                            ? self::formatWinnerDisplayName($resolvedUserName, $formatOverride)
                            : (mb_substr($resolvedUserName, 0, 2) . '***'))
                        : $fallbackProfile['name'];
                } else {
                    $defaultMaskedName = $fallbackProfile['name'];
                }

                $rawProvidedGov = array_key_exists('winner_governorate', $data)
                    ? trim((string) ($data['winner_governorate'] ?? ''))
                    : (array_key_exists('governorate', $data)
                        ? trim((string) ($data['governorate'] ?? ''))
                        : (array_key_exists('country_code', $data) ? trim((string) ($data['country_code'] ?? '')) : ''));
                $defaultGov = $rawProvidedGov !== '' ? $rawProvidedGov : $fallbackProfile['governorate'];

                $rawProvidedAvatar = array_key_exists('winner_avatar_url', $data)
                    ? trim((string) ($data['winner_avatar_url'] ?? ''))
                    : (array_key_exists('avatar_url', $data) ? trim((string) ($data['avatar_url'] ?? '')) : null);
                $defaultAvatar = $rawProvidedAvatar !== null
                    ? ($rawProvidedAvatar !== '' ? $rawProvidedAvatar : null)
                    : ($isRealLearnerTicket
                        ? ($matchedTicket->user->avatar_url ?: null)
                        : ($fallbackProfile['avatar_url'] ?? null));

                $winner = DrawWinner::create([
                    'draw_id' => $draw->id,
                    'prize_id' => $prize?->id,
                    'winning_ticket_serial' => $resolvedSerial,
                    'selection_mode' => $resolvedMode ?: 'targeted',
                    'winner_masked_name' => $defaultMaskedName,
                    'winner_governorate' => $defaultGov,
                    'winner_avatar_url' => $defaultAvatar,
                    'prize_delivered' => array_key_exists('prize_delivered', $data) ? (bool) $data['prize_delivered'] : false,
                    'stream_recording_url' => $data['stream_recording_url'] ?? null,
                    'belt_spin_seconds' => $beltSpinSeconds ?? 12,
                    'drawn_at' => now(),
                ]);

                if ($auditContext) {
                    $this->auditWriter->record(
                        context: $auditContext,
                        action: 'winner.metadata_updated',
                        targetType: 'draw_winner',
                        targetId: $winner->id,
                        beforeState: null,
                        afterState: $winner->only([
                            'winning_ticket_serial',
                            'selection_mode',
                            'winner_masked_name',
                            'winner_governorate',
                            'winner_avatar_url',
                            'prize_delivered',
                            'stream_recording_url',
                            'belt_spin_seconds',
                        ])
                    );
                }

                $suppressNotif = filter_var($data['suppress_notification'] ?? false, FILTER_VALIDATE_BOOLEAN);
                $isDrawFinished = $draw->status === 'completed' || $draw->seed_revealed_at !== null;
                $winningTicket = $matchedTicket ?: Ticket::with('user')->where('serial_number', $winner->winning_ticket_serial)->first();
                if ($isDrawFinished && !$suppressNotif && $winningTicket && $winningTicket->user && $winningTicket->source_type !== 'admin_reserve') {
                    $winnerUser = $winningTicket->user;
                    $notifId = Uuid::uuid5(Uuid::NAMESPACE_OID, "winner_kyc:{$winner->id}")->toString();
                    DB::afterCommit(function () use ($winnerUser, $winner, $draw, $notifId) {
                        if (!DB::table('notifications')->where('id', $notifId)->exists()) {
                            $winnerUser->notify(new WinnerKycNotification($winner, $draw));
                        }
                    });
                }

                \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

                return $winner;
            }

            $before = $winner->only([
                'winning_ticket_serial',
                'selection_mode',
                'winner_masked_name',
                'winner_governorate',
                'winner_avatar_url',
                'prize_delivered',
                'stream_recording_url',
                'belt_spin_seconds',
            ]);

            $effectiveSerial = $resolvedSerial ?? self::normalizeTicketSerial($winner->winning_ticket_serial);
            $formatOverride = isset($data['winner_name_format']) && is_string($data['winner_name_format'])
                ? trim($data['winner_name_format'])
                : null;
            $fallbackProfile = self::resolveDefaultWinnerProfile($effectiveSerial, $formatOverride);

            $hasIncomingName = (array_key_exists('winner_masked_name', $data) && $data['winner_masked_name'] !== null)
                || (array_key_exists('masked_name', $data) && $data['masked_name'] !== null);
            $incomingName = $hasIncomingName
                ? trim((string) ($data['winner_masked_name'] ?? $data['masked_name']))
                : trim((string) $winner->winner_masked_name);
            if (!self::isPlaceholderWinnerName($incomingName) && $formatOverride !== null && $hasIncomingName) {
                $incomingName = self::formatWinnerDisplayName($incomingName, $formatOverride);
            } elseif (self::isPlaceholderWinnerName($incomingName)) {
                if ($isRealLearnerTicket) {
                    $resolvedUserName = (string) ($matchedTicket->user->display_name ?: $matchedTicket->user->name);
                    $incomingName = !self::isPlaceholderWinnerName($resolvedUserName)
                        ? ($formatOverride !== null
                            ? self::formatWinnerDisplayName($resolvedUserName, $formatOverride)
                            : (mb_substr($resolvedUserName, 0, 2) . '***'))
                        : $fallbackProfile['name'];
                } else {
                    $incomingName = $fallbackProfile['name'];
                }
            }

            $incomingGov = array_key_exists('winner_governorate', $data)
                ? trim((string) ($data['winner_governorate'] ?? ''))
                : (array_key_exists('governorate', $data)
                    ? trim((string) ($data['governorate'] ?? ''))
                    : (array_key_exists('country_code', $data)
                        ? trim((string) ($data['country_code'] ?? ''))
                        : trim((string) $winner->winner_governorate)));
            if ($incomingGov === '') {
                $incomingGov = $fallbackProfile['governorate'];
            }

            $incomingAvatar = $winner->winner_avatar_url;
            if (array_key_exists('winner_avatar_url', $data)) {
                $val = trim((string) ($data['winner_avatar_url'] ?? ''));
                $incomingAvatar = $val !== '' ? $val : null;
            } elseif (array_key_exists('avatar_url', $data)) {
                $val = trim((string) ($data['avatar_url'] ?? ''));
                $incomingAvatar = $val !== '' ? $val : null;
            } elseif ($incomingAvatar === null && !$isRealLearnerTicket && !empty($fallbackProfile['avatar_url'])) {
                $incomingAvatar = $fallbackProfile['avatar_url'];
            }

            $updates = [
                'winning_ticket_serial' => $effectiveSerial,
                'winner_masked_name' => $incomingName,
                'winner_governorate' => $incomingGov,
                'winner_avatar_url' => $incomingAvatar,
                'prize_delivered' => array_key_exists('prize_delivered', $data) && $data['prize_delivered'] !== null
                    ? (bool) $data['prize_delivered']
                    : $winner->prize_delivered,
                'stream_recording_url' => array_key_exists('stream_recording_url', $data)
                    ? $data['stream_recording_url']
                    : $winner->stream_recording_url,
                'belt_spin_seconds' => $beltSpinSeconds !== null
                    ? $beltSpinSeconds
                    : (int) ($winner->belt_spin_seconds ?? 12),
            ];

            if ($resolvedMode !== null) {
                $updates['selection_mode'] = $resolvedMode;
            }

            $winner->update($updates);

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'winner.metadata_updated',
                    targetType: 'draw_winner',
                    targetId: $winner->id,
                    beforeState: $before,
                    afterState: $winner->only(array_keys($before))
                );
            }

            $suppressNotif = filter_var($data['suppress_notification'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $isDrawFinished = $draw->status === 'completed' || $draw->seed_revealed_at !== null;
            if ($isDrawFinished && !$suppressNotif) {
                $serialChanged = $before['winning_ticket_serial'] !== $winner->winning_ticket_serial;
                $this->dispatchWinnerKycNotificationIfEligible($winner, $draw, $matchedTicket, $serialChanged);
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

            return $winner;
        });
    }

    /**
     * Resolve a 2-letter ISO country code from a winner governorate/country string.
     */
    public static function resolveCountryCode(?string $governorate): string
    {
        $clean = trim((string) $governorate);
        if ($clean === '') {
            return 'SD';
        }

        if (preg_match('/^[A-Za-z]{2}$/', $clean)) {
            return strtoupper($clean);
        }

        $lower = mb_strtolower($clean, 'UTF-8');

        $mappings = [
            'SD' => ['sudan', 'السودان', 'الخرطوم', 'ام درمان', 'أمدرمان', 'بورتسودان', 'الجزيرة', 'كسلا', 'عطبرة'],
            'SA' => ['saudi', 'السعودية', 'الرياض', 'جدة', 'مكة', 'الدمام', 'المدينة'],
            'EG' => ['egypt', 'مصر', 'القاهرة', 'الإسكندرية', 'الاسكندرية', 'الجيزة'],
            'AE' => ['uae', 'الإمارات', 'الامارات', 'دبي', 'أبوظبي', 'ابوظبي', 'الشارقة'],
            'QA' => ['qatar', 'قطر', 'الدوحة'],
            'KW' => ['kuwait', 'الكويت'],
            'OM' => ['oman', 'عمان', 'مسقط'],
            'BH' => ['bahrain', 'البحرين', 'المنامة'],
            'JO' => ['jordan', 'الأردن', 'الاردن'],
            'IQ' => ['iraq', 'العراق', 'بغداد', 'البصرة', 'أربيل', 'اربيل', 'الموصل', 'النجف', 'كربلاء', 'السليمانية', 'الأنبار', 'الانبار', 'ذي قار', 'كركوك', 'بابل'],
            'YE' => ['yemen', 'اليمن', 'صنعاء', 'عدن'],
            'SY' => ['syria', 'سوريا', 'دمشق', 'حلب'],
            'LB' => ['lebanon', 'لبنان', 'بيروت'],
            'PS' => ['palestine', 'فلسطين', 'غزة', 'القدس', 'رام الله'],
            'LY' => ['libya', 'ليبيا', 'طرابلس', 'بنغازي'],
            'TN' => ['tunisia', 'تونس'],
            'DZ' => ['algeria', 'الجزائر'],
            'MA' => ['morocco', 'المغرب', 'الرباط', 'الدار البيضاء'],
        ];

        foreach ($mappings as $iso => $keywords) {
            foreach ($keywords as $keyword) {
                if (mb_strpos($lower, $keyword) !== false) {
                    return $iso;
                }
            }
        }

        return 'SD';
    }

    /**
     * Build an 84-card Moving Belt pool of 100% unique #KNZ-... ticket serials from the database,
     * placing the pre-configured (or auto-resolved) winning ticket strictly off-screen at $landingIndex (64).
     * Guaranteed side-effect-free (read-only) on GET requests.
     */
    public function buildBeltPool(Draw $draw, int $totalSlots = 84, int $landingIndex = 64, ?User $actor = null): array
    {
        $totalSlots = max(32, min(160, $totalSlots));
        $landingIndex = max(16, min($totalSlots - 12, $landingIndex));

        $draw->loadMissing(['prize', 'winner.ticket.user']);
        $winner = $draw->winner;

        if (!$winner) {
            $matchedTicket = self::pickRandomTicket(
                Ticket::with('user')
                    ->where('status', 'active')
                    ->where(function ($q) {
                        $q->whereNull('source_type')
                            ->orWhere('source_type', '!=', 'admin_reserve');
                    })
            ) ?: self::pickRandomTicket(Ticket::with('user')->where('status', 'active'));

            $serial = $matchedTicket
                ? self::normalizeTicketSerial($matchedTicket->serial_number)
                : TicketMintingService::generateStandardSerial(4819, true, 2026);
            $fallbackProfile = self::resolveDefaultWinnerProfile($serial);
            $isRealLearner = $matchedTicket
                && $matchedTicket->user
                && $matchedTicket->source_type !== 'admin_reserve'
                && $matchedTicket->user->email !== 'reserve-pool@knzin.com';
            $resolvedUserName = $isRealLearner
                ? (string) ($matchedTicket->user->display_name ?: $matchedTicket->user->name)
                : '';

            // Construct an in-memory fallback DrawWinner so GET /belt-pool never mutates the database
            $winner = new DrawWinner([
                'draw_id' => $draw->id,
                'prize_id' => $draw->prize?->id,
                'winning_ticket_serial' => $serial,
                'selection_mode' => 'random_real',
                'winner_masked_name' => ($resolvedUserName !== '' && !self::isPlaceholderWinnerName($resolvedUserName))
                    ? (mb_substr($resolvedUserName, 0, 2) . '***')
                    : $fallbackProfile['name'],
                'winner_governorate' => $fallbackProfile['governorate'],
                'prize_delivered' => false,
                'belt_spin_seconds' => 12,
                'drawn_at' => now(),
            ]);
        }

        $winningSerial = self::normalizeTicketSerial((string) $winner->winning_ticket_serial);
        $fallbackProfile = self::resolveDefaultWinnerProfile($winningSerial);
        $resolvedMaskedName = !self::isPlaceholderWinnerName($winner->winner_masked_name)
            ? (string) $winner->winner_masked_name
            : $fallbackProfile['name'];
        $resolvedGov = trim((string) $winner->winner_governorate) !== ''
            ? (string) $winner->winner_governorate
            : $fallbackProfile['governorate'];

        $dbSerials = collect(self::sampleRandomActiveSerials($totalSlots + 30, [$winningSerial, ltrim($winningSerial, '#')]))
            ->map(function ($s) {
                return self::normalizeTicketSerial((string) $s);
            })
            ->unique()
            ->values()
            ->all();

        $used = [$winningSerial => true];
        $nonWinnerPool = [];

        foreach ($dbSerials as $serial) {
            if (!isset($used[$serial])) {
                $used[$serial] = true;
                $nonWinnerPool[] = $serial;
            }
        }

        $fallbackCounter = 1041;
        while (count($nonWinnerPool) < ($totalSlots - 1)) {
            $candidate = TicketMintingService::generateStandardSerial(50000 + $fallbackCounter, true, 2026);
            $fallbackCounter += 17;
            if (!isset($used[$candidate])) {
                $used[$candidate] = true;
                $nonWinnerPool[] = $candidate;
            }
        }

        $beltTickets = [];
        $poolCursor = 0;

        for ($i = 0; $i < $totalSlots; $i++) {
            if ($i === $landingIndex) {
                $beltTickets[$i] = $winningSerial;
            } else {
                $beltTickets[$i] = $nonWinnerPool[$poolCursor++];
            }
        }

        $prizeUsd = (float) ($draw->prize?->valuation_usd ?? 0);
        if ($prizeUsd <= 0) {
            $prizeUsd = self::defaultValuationUsdForTier((string) $draw->tier);
        }

        return [
            'draw_id' => (string) $draw->id,
            'tier' => (string) $draw->tier,
            'total_slots' => $totalSlots,
            'landing_index' => $landingIndex,
            'belt_tickets' => $beltTickets,
            'winner' => [
                'winning_ticket_serial' => $winningSerial,
                'selection_mode' => (string) ($winner->selection_mode ?: 'targeted'),
                'masked_name' => $resolvedMaskedName,
                'governorate' => $resolvedGov,
                'country_code' => self::resolveCountryCode($resolvedGov),
                'prize_valuation_usd' => $prizeUsd,
                'prize_title_ar' => (string) ($draw->prize?->title_ar ?? $draw->title_ar),
                'prize_title_en' => (string) ($draw->prize?->title_en ?? $draw->title_en),
                'belt_spin_seconds' => max(3, min(120, (int) ($winner->belt_spin_seconds ?? 12))),
            ],
        ];
    }

    /**
     * Execute a live Moving-Belt draw spin and publish the winner immediately to #1 in the
     * Last 10 Cash Draw Winners table while preserving the active rolling tier draw.
     */
    public function executeLiveDraw(
        Draw $draw,
        User $actor,
        ?AdminAuditContext $auditContext = null,
        array $payload = []
    ): Draw {
        return DB::transaction(function () use ($draw, $actor, $auditContext, $payload) {
            $lockedDraw = Draw::with(['prize', 'winner.ticket.user'])
                ->where('id', $draw->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Single-completion immutability lock: once a draw has already concluded with a winner,
            // return its existing concluded snapshot idempotently — never overwrite the chosen winner
            // with a new ticket and never create duplicate Hall of Fame rows for the same draw.
            $alreadyConcluded = $lockedDraw->status === 'completed' || $lockedDraw->seed_revealed_at !== null;
            if ($alreadyConcluded && $lockedDraw->winner) {
                if ($lockedDraw->status === 'completed') {
                    return $lockedDraw->fresh(['prize', 'winner.ticket.user']);
                }

                $existingSerial = self::normalizeTicketSerial((string) $lockedDraw->winner->winning_ticket_serial);
                $cycleKey = $lockedDraw->ends_at?->toIso8601String() ?? 'no-end';
                $existingSnapshotId = Uuid::uuid5(
                    Uuid::NAMESPACE_OID,
                    "live_broadcast_concluded:{$lockedDraw->id}:{$lockedDraw->tier}:{$existingSerial}:{$cycleKey}"
                )->toString();
                $existingSnapshot = Draw::with(['prize', 'winner.ticket.user'])->find($existingSnapshotId);
                if ($existingSnapshot) {
                    return $existingSnapshot;
                }

                return $this->syncConcludedWinnerSnapshot(
                    lockedDraw: $lockedDraw,
                    winner: $lockedDraw->winner,
                    actor: $actor,
                    overrides: [],
                    auditContext: $auditContext,
                    dispatchConcludedBroadcast: false
                );
            }

            $incomingSerial = trim((string) ($payload['winning_ticket_serial'] ?? $payload['target_ticket_serial'] ?? ''));
            $incomingMode = $payload['selection_mode'] ?? null;
            $incomingName = $payload['winner_masked_name'] ?? $payload['masked_name'] ?? null;
            $incomingGov = $payload['winner_governorate'] ?? $payload['governorate'] ?? $payload['country_code'] ?? null;
            $incomingAvatar = $payload['winner_avatar_url'] ?? $payload['avatar_url'] ?? null;

            $winner = $lockedDraw->winner;
            if ($winner) {
                // Authoritative preselected winner lock: never let a frontend payload overwrite
                // the winning ticket the Admin already chose for this draw.
                $winnerUpdates = ['drawn_at' => now()];
                if ($incomingAvatar !== null && trim((string) $incomingAvatar) !== '') {
                    $winnerUpdates['winner_avatar_url'] = trim((string) $incomingAvatar);
                }
                $winner->update($winnerUpdates);
            } elseif ($incomingSerial !== '') {
                $winner = $this->updateWinnerMetadata($lockedDraw, [
                    'selection_mode' => in_array($incomingMode, ['targeted', 'random_real'], true) ? $incomingMode : 'targeted',
                    'target_ticket_serial' => $incomingSerial,
                    'winner_masked_name' => $incomingName,
                    'winner_governorate' => $incomingGov,
                    'winner_avatar_url' => $incomingAvatar,
                    'suppress_notification' => true,
                    'suppress_concluded_snapshot' => true,
                ], $actor, $auditContext);
            } else {
                $winner = $this->updateWinnerMetadata($lockedDraw, [
                    'selection_mode' => 'random_real',
                    'winner_avatar_url' => $incomingAvatar,
                    'suppress_notification' => true,
                    'suppress_concluded_snapshot' => true,
                ], $actor, $auditContext);
            }

            if ($lockedDraw->status !== 'completed' && $lockedDraw->seed_revealed_at === null) {
                $revealedSeed = null;
                if ($lockedDraw->server_seed_hash !== null && $lockedDraw->server_seed_encrypted !== null) {
                    $revealedSeed = $this->seedService->reveal($lockedDraw);
                }

                $lockedDraw->update([
                    'seed_revealed_at' => now(),
                    'server_seed_revealed' => $revealedSeed ?? $lockedDraw->server_seed_revealed,
                ]);
            }

            // Ensure snapshot uses the authoritative winner serial and draw tier (never a stale override)
            $safeOverrides = $payload;
            $safeOverrides['winning_ticket_serial'] = self::normalizeTicketSerial((string) $winner->winning_ticket_serial);
            $safeOverrides['target_ticket_serial'] = $safeOverrides['winning_ticket_serial'];
            $safeOverrides['tier'] = (string) $lockedDraw->tier;

            return $this->syncConcludedWinnerSnapshot(
                lockedDraw: $lockedDraw,
                winner: $winner,
                actor: $actor,
                overrides: $safeOverrides,
                auditContext: $auditContext,
                dispatchConcludedBroadcast: true
            );
        });
    }

    /**
     * Atomically upsert a completed broadcast draw snapshot into the Last 10 Winners feed
     * while preserving the source draw's active countdown state.
     */
    public function syncConcludedWinnerSnapshot(
        Draw $lockedDraw,
        DrawWinner $winner,
        ?User $actor = null,
        array $overrides = [],
        ?AdminAuditContext $auditContext = null,
        bool $dispatchConcludedBroadcast = false
    ): Draw {
        $lockedDraw->loadMissing(['prize']);
        $now = now();

        if ($lockedDraw->status === 'completed') {
            $lockedDraw->update([
                'is_published' => true,
                'ends_at' => $now,
                'seed_revealed_at' => $lockedDraw->seed_revealed_at ?? $now,
            ]);

            $this->dispatchWinnerKycNotificationIfEligible($winner, $lockedDraw);
            if ($dispatchConcludedBroadcast) {
                $this->dispatchDrawConcludedNotifications($lockedDraw, $winner);
            }
            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

            return $lockedDraw->fresh(['prize', 'winner.ticket.user']);
        }

        $cleanSerial = self::normalizeTicketSerial(
            (string) ($overrides['winning_ticket_serial'] ?? $overrides['target_ticket_serial'] ?? $winner->winning_ticket_serial)
        );
        $effectiveTier = isset($overrides['tier']) && in_array($overrides['tier'], ['hourly', 'daily', 'weekly', 'monthly'], true)
            ? (string) $overrides['tier']
            : (string) $lockedDraw->tier;

        $cycleKey = $lockedDraw->ends_at?->toIso8601String() ?? 'no-end';
        $snapshotDrawId = Uuid::uuid5(
            Uuid::NAMESPACE_OID,
            "live_broadcast_concluded:{$lockedDraw->id}:{$effectiveTier}:{$cleanSerial}:{$cycleKey}"
        )->toString();
        $snapshotDraw = Draw::where('id', $snapshotDrawId)->lockForUpdate()->first();

        $tierMatched = $effectiveTier === (string) $lockedDraw->tier;
        $resolvedTitleAr = $tierMatched
            ? (string) $lockedDraw->title_ar
            : match ($effectiveTier) {
                'monthly' => 'السحب الشهري الكبير ($100,000 كاش)',
                'weekly' => 'السحب الأسبوعي ($30,000 كاش)',
                'hourly' => 'السحب الساعي ($100 كاش)',
                default => 'السحب اليومي ($6,000 كاش)',
            };
        $resolvedTitleEn = $tierMatched
            ? (string) $lockedDraw->title_en
            : match ($effectiveTier) {
                'monthly' => 'Monthly Grand Draw ($100,000 Cash)',
                'weekly' => 'Weekly Draw ($30,000 Cash)',
                'hourly' => 'Hourly Draw ($100 Cash)',
                default => 'Daily Draw ($6,000 Cash)',
            };

        if (!$snapshotDraw) {
            $snapshotDraw = new Draw([
                'tier' => $effectiveTier,
                'execution_type' => 'live_broadcast',
                'title_ar' => $resolvedTitleAr,
                'title_en' => $resolvedTitleEn,
                'status' => 'completed',
                'is_published' => true,
                'published_at' => $now,
                'published_by_user_id' => $actor?->id ?? $lockedDraw->published_by_user_id,
                'starts_at' => $lockedDraw->starts_at ?? $now->copy()->subDay(),
                'ends_at' => $now,
                'broadcast_url' => $lockedDraw->broadcast_url,
                'total_eligible_tickets' => (int) $lockedDraw->total_eligible_tickets,
            ]);
            $snapshotDraw->id = $snapshotDrawId;
            $snapshotDraw->save();
        } else {
            $snapshotDraw->update([
                'tier' => $effectiveTier,
                'title_ar' => $resolvedTitleAr,
                'title_en' => $resolvedTitleEn,
                'status' => 'completed',
                'is_published' => true,
                'ends_at' => $now,
                'broadcast_url' => $lockedDraw->broadcast_url,
            ]);
        }

        $sourcePrize = $tierMatched ? $lockedDraw->prize : null;
        $snapshotPrize = Prize::where('draw_id', $snapshotDraw->id)->first();

        if ($sourcePrize) {
            if (!$snapshotPrize) {
                $snapshotPrize = Prize::create([
                    'draw_id' => $snapshotDraw->id,
                    'title_ar' => $sourcePrize->title_ar,
                    'title_en' => $sourcePrize->title_en,
                    'description_ar' => $sourcePrize->description_ar,
                    'description_en' => $sourcePrize->description_en,
                    'category' => $sourcePrize->category,
                    'valuation_usd_cents' => (int) $sourcePrize->valuation_usd_cents,
                    'display_iqd_label' => $sourcePrize->display_iqd_label,
                    'image_url' => $sourcePrize->image_url,
                ]);
            } else {
                $snapshotPrize->update([
                    'title_ar' => $sourcePrize->title_ar,
                    'title_en' => $sourcePrize->title_en,
                    'valuation_usd_cents' => (int) $sourcePrize->valuation_usd_cents,
                    'display_iqd_label' => $sourcePrize->display_iqd_label,
                    'image_url' => $sourcePrize->image_url,
                ]);
            }
        } else {
            $rawUsd = $overrides['prize_valuation_usd'] ?? $overrides['valuation_usd'] ?? null;
            $fallbackUsd = ($rawUsd !== null && (float) $rawUsd > 0)
                ? (float) $rawUsd
                : self::defaultValuationUsdForTier($effectiveTier);
            $fallbackCents = (int) round($fallbackUsd * 100);
            $usdFormatted = '$' . number_format((int) round($fallbackUsd));
            $prizeTitleAr = !empty($overrides['prize_title_ar'])
                ? trim((string) $overrides['prize_title_ar'])
                : "{$usdFormatted} كاش";
            $prizeTitleEn = !empty($overrides['prize_title_en'])
                ? trim((string) $overrides['prize_title_en'])
                : "{$usdFormatted} Cash";

            if (!$snapshotPrize) {
                $snapshotPrize = Prize::create([
                    'draw_id' => $snapshotDraw->id,
                    'title_ar' => $prizeTitleAr,
                    'title_en' => $prizeTitleEn,
                    'description_ar' => 'تم توثيق السحب وتحويل الجائزة النقدية بالدولار.',
                    'description_en' => 'Verified draw and cash award transferred in USD.',
                    'category' => 'cash',
                    'valuation_usd_cents' => $fallbackCents,
                    'display_iqd_label' => "{$usdFormatted} USD",
                    'image_url' => self::defaultImageUrlForTier($effectiveTier),
                ]);
            } else {
                $snapshotPrize->update([
                    'title_ar' => $prizeTitleAr,
                    'title_en' => $prizeTitleEn,
                    'valuation_usd_cents' => $fallbackCents,
                    'display_iqd_label' => "{$usdFormatted} USD",
                ]);
            }
        }

        $snapshotWinner = DrawWinner::where('draw_id', $snapshotDraw->id)->lockForUpdate()->first();
        $spinSeconds = max(3, min(120, (int) ($winner->belt_spin_seconds ?? 12)));
        $snapshotSerialChanged = false;

        $effectiveAvatar = array_key_exists('winner_avatar_url', $overrides)
            ? (trim((string) ($overrides['winner_avatar_url'] ?? '')) ?: null)
            : (array_key_exists('avatar_url', $overrides)
                ? (trim((string) ($overrides['avatar_url'] ?? '')) ?: null)
                : $winner->winner_avatar_url);

        if (!$snapshotWinner) {
            $snapshotWinner = DrawWinner::create([
                'draw_id' => $snapshotDraw->id,
                'prize_id' => $snapshotPrize?->id,
                'winning_ticket_serial' => $cleanSerial,
                'selection_mode' => (string) ($winner->selection_mode ?: 'targeted'),
                'winner_masked_name' => (string) $winner->winner_masked_name,
                'winner_governorate' => (string) ($winner->winner_governorate ?: 'SD'),
                'winner_avatar_url' => $effectiveAvatar,
                'prize_delivered' => (bool) $winner->prize_delivered,
                'stream_recording_url' => $winner->stream_recording_url,
                'belt_spin_seconds' => $spinSeconds,
                'drawn_at' => $now,
            ]);
        } else {
            $snapshotSerialChanged = $snapshotWinner->winning_ticket_serial !== $cleanSerial;
            $snapshotWinner->update([
                'prize_id' => $snapshotPrize?->id,
                'winning_ticket_serial' => $cleanSerial,
                'selection_mode' => (string) ($winner->selection_mode ?: 'targeted'),
                'winner_masked_name' => (string) $winner->winner_masked_name,
                'winner_governorate' => (string) ($winner->winner_governorate ?: 'SD'),
                'winner_avatar_url' => $effectiveAvatar,
                'prize_delivered' => (bool) $winner->prize_delivered,
                'stream_recording_url' => $winner->stream_recording_url,
                'belt_spin_seconds' => $spinSeconds,
                'drawn_at' => $now,
            ]);
        }

        if ($auditContext) {
            $this->auditWriter->record(
                context: $auditContext,
                action: 'draw.completed',
                targetType: 'draw',
                targetId: $snapshotDraw->id,
                beforeState: ['source_draw_id' => $lockedDraw->id],
                afterState: [
                    'status' => 'completed',
                    'winning_ticket_serial' => $cleanSerial,
                ]
            );
        }

        if ($snapshotWinner && $dispatchConcludedBroadcast) {
            $this->dispatchWinnerKycNotificationIfEligible($snapshotWinner, $snapshotDraw, null, $snapshotSerialChanged);
            $this->dispatchDrawConcludedNotifications($lockedDraw, $snapshotWinner);
        }

        \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

        return $snapshotDraw->fresh(['prize', 'winner.ticket.user']);
    }

    /**
     * Execute an automated electronic draw (either via scheduled cron when ends_at <= now() or 1-click admin trigger).
     * Automatically selects the winning ticket, publishes the concluded result to #1 in Last 10 Winners,
     * dispatches WinnerKycNotification to the winning learner, and optionally rolls over the active draw window.
     */
    public function executeAutomatedDraw(
        Draw $draw,
        array $options = [],
        ?User $actor = null,
        ?AdminAuditContext $auditContext = null
    ): Draw {
        return DB::transaction(function () use ($draw, $options, $actor, $auditContext) {
            $resolvedActor = $actor
                ?: User::whereHas('capabilities')->first()
                ?: User::first();

            $selectionMode = $options['selection_mode'] ?? null;
            $targetSerial = isset($options['target_ticket_serial']) && is_string($options['target_ticket_serial'])
                ? trim($options['target_ticket_serial'])
                : null;

            if ($selectionMode === 'admin_reserve') {
                $this->updateWinnerMetadata($draw, [
                    'selection_mode' => 'targeted',
                    'pick_from_admin_reserve' => true,
                    'prize_delivered' => false,
                    'suppress_notification' => true,
                    'suppress_concluded_snapshot' => true,
                ], $resolvedActor, $auditContext);
            } elseif ($selectionMode === 'targeted' && $targetSerial !== null && $targetSerial !== '') {
                $this->updateWinnerMetadata($draw, [
                    'selection_mode' => 'targeted',
                    'target_ticket_serial' => $targetSerial,
                    'prize_delivered' => false,
                    'suppress_notification' => true,
                    'suppress_concluded_snapshot' => true,
                ], $resolvedActor, $auditContext);
            } elseif ($selectionMode === 'random_real' || !$draw->winner) {
                $this->updateWinnerMetadata($draw, [
                    'selection_mode' => 'random_real',
                    'prize_delivered' => false,
                    'suppress_notification' => true,
                    'suppress_concluded_snapshot' => true,
                ], $resolvedActor, $auditContext);
            }

            $concludedSnapshot = $this->executeLiveDraw($draw, $resolvedActor, $auditContext);

            $rollover = array_key_exists('rollover_window', $options)
                ? filter_var($options['rollover_window'], FILTER_VALIDATE_BOOLEAN)
                : false;

            if ($rollover && $draw->status !== 'completed') {
                $now = Carbon::now();
                $nextEndsAt = match ($draw->tier) {
                    'hourly' => $now->copy()->addHour(),
                    'daily' => $now->copy()->addHours(24),
                    'weekly' => $now->copy()->addDays(7),
                    default => $now->copy()->addDays(30),
                };

                $rolloverUpdates = [
                    'status' => 'active',
                    'is_published' => true,
                    'starts_at' => $now,
                    'ends_at' => $nextEndsAt,
                    'seed_revealed_at' => null,
                ];

                if ($draw->server_seed_hash === null) {
                    $commitment = $this->seedService->generateAndCommit($draw);
                    $rolloverUpdates['server_seed_hash'] = $commitment['hash'];
                    $rolloverUpdates['server_seed_encrypted'] = $commitment['encrypted'];
                    $rolloverUpdates['seed_committed_at'] = $commitment['committed_at'];
                }

                Draw::where('id', $draw->id)->update($rolloverUpdates);
            }

            return $concludedSnapshot;
        });
    }

    /**
     * Enable or disable a draw from the active live countdown and public draws arena.
     */
    public function toggleActive(Draw $draw, ?bool $forceActive, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($draw, $forceActive, $actor, $auditContext) {
            /** @var Draw $lockedDraw */
            $lockedDraw = Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail();

            $before = [
                'is_published' => (bool) $lockedDraw->is_published,
                'status' => $lockedDraw->status,
            ];

            $targetPublished = $forceActive !== null ? $forceActive : !$lockedDraw->is_published;

            if ($targetPublished) {
                $updates = [
                    'is_published' => true,
                    'published_at' => $lockedDraw->published_at ?? now(),
                    'published_by_user_id' => $lockedDraw->published_by_user_id ?? $actor->id,
                    'seed_revealed_at' => null,
                ];

                if ($lockedDraw->server_seed_hash === null) {
                    $commitment = $this->seedService->generateAndCommit($lockedDraw);
                    $updates['server_seed_hash'] = $commitment['hash'];
                    $updates['server_seed_encrypted'] = $commitment['encrypted'];
                    $updates['seed_committed_at'] = $commitment['committed_at'];
                }

                if ($lockedDraw->status !== 'completed') {
                    // Automatically demote other active non-completed draws of the same tier so this draw becomes live on /raffle
                    Draw::where('tier', $lockedDraw->tier)
                        ->where('id', '!=', $lockedDraw->id)
                        ->where('status', '!=', 'completed')
                        ->update([
                            'is_published' => false,
                            'status' => 'upcoming',
                        ]);

                    $updates['status'] = 'active';
                    $now = Carbon::now();
                    if (!$lockedDraw->starts_at || $lockedDraw->starts_at->greaterThan($now)) {
                        $updates['starts_at'] = $now->copy()->subMinute();
                    }
                    if (!$lockedDraw->ends_at || $lockedDraw->ends_at->lessThanOrEqualTo($now)) {
                        $updates['ends_at'] = match ($lockedDraw->tier) {
                            'hourly' => $now->copy()->addHour(),
                            'daily' => $now->copy()->addHours(24),
                            'weekly' => $now->copy()->addDays(7),
                            default => $now->copy()->addDays(30),
                        };
                    }
                }

                $lockedDraw->update($updates);
            } else {
                $lockedDraw->update([
                    'is_published' => false,
                    'status' => 'upcoming',
                ]);
            }

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.toggled_active',
                    targetType: 'draw',
                    targetId: $lockedDraw->id,
                    beforeState: $before,
                    afterState: [
                        'is_published' => (bool) $lockedDraw->is_published,
                        'status' => $lockedDraw->status,
                    ]
                );
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

            return $lockedDraw->fresh(['prizes', 'winner']);
        });
    }

    /**
     * Alternate / switch an active draw into the live countdown slot (enabling this draw and disabling
     * either a specified draw or other active draws in the same tier).
     */
    public function alternateDraw(Draw $draw, ?string $replaceDrawId, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($draw, $replaceDrawId, $actor, $auditContext) {
            /** @var Draw $lockedDraw */
            $lockedDraw = Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail();

            if ($replaceDrawId) {
                Draw::where('id', $replaceDrawId)
                    ->where('id', '!=', $lockedDraw->id)
                    ->update([
                        'is_published' => false,
                        'status' => 'upcoming',
                    ]);
            } else {
                Draw::where('tier', $lockedDraw->tier)
                    ->where('id', '!=', $lockedDraw->id)
                    ->where('status', '!=', 'completed')
                    ->update([
                        'is_published' => false,
                        'status' => 'upcoming',
                    ]);
            }

            $activated = $this->toggleActive($lockedDraw, true, $actor, $auditContext);

            return $activated;
        });
    }

    /**
     * Delete/remove a draw and its associated prizes/winner records safely across all statuses.
     */
    public function deleteDraw(Draw $draw, User $actor, ?AdminAuditContext $auditContext = null): void
    {
        DB::transaction(function () use ($draw, $auditContext) {
            /** @var Draw $lockedDraw */
            $lockedDraw = Draw::where('id', $draw->id)->lockForUpdate()->firstOrFail();
            $drawId = $lockedDraw->id;
            $before = [
                'id' => $drawId,
                'tier' => $lockedDraw->tier,
                'title_en' => $lockedDraw->title_en,
            ];

            if (Schema::hasTable('winner_prize_claims')) {
                WinnerPrizeClaim::where('draw_id', $drawId)->update([
                    'draw_id' => null,
                    'winner_id' => null,
                ]);
            }

            if (Schema::hasTable('promotional_awards')) {
                PromotionalAward::where('draw_id', $drawId)->delete();
            }

            DrawWinner::where('draw_id', $drawId)->delete();
            Prize::where('draw_id', $drawId)->delete();
            $lockedDraw->delete();

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'draw.deleted',
                    targetType: 'draw',
                    targetId: $drawId,
                    beforeState: $before,
                    afterState: null
                );
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();
        });
    }

    /**
     * Directly create a winner entry in the Last 10 Winners (concluded draws) list,
     * supporting both custom admin input and automated ticket selection.
     */
    public function createDirectWinner(array $data, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($data, $actor, $auditContext) {
            $now = Carbon::now();
            $tier = in_array($data['tier'] ?? 'daily', ['hourly', 'daily', 'weekly', 'monthly'], true)
                ? $data['tier']
                : 'daily';

            $defaultUsd = self::defaultValuationUsdForTier($tier);

            $rawUsd = $data['valuation_usd'] ?? $data['prize_valuation_usd'] ?? null;
            $valuationUsd = $rawUsd !== null && (float) $rawUsd > 0
                ? (float) $rawUsd
                : $defaultUsd;
            $valuationCents = (int) round($valuationUsd * 100);
            $usdFormatted = '$' . number_format((int) round($valuationUsd));

            $prizeTitleAr = !empty($data['prize_title_ar'])
                ? trim((string) $data['prize_title_ar'])
                : (!empty($data['prize_title']) ? trim((string) $data['prize_title']) : "{$usdFormatted} كاش");
            $prizeTitleEn = !empty($data['prize_title_en'])
                ? trim((string) $data['prize_title_en'])
                : (!empty($data['prize_title']) ? trim((string) $data['prize_title']) : "{$usdFormatted} Cash");

            $tierLabelAr = match ($tier) {
                'monthly' => 'السحب الشهري الكبير',
                'weekly' => 'السحب الأسبوعي',
                'hourly' => 'السحب الساعي',
                default => 'السحب اليومي',
            };
            $tierLabelEn = match ($tier) {
                'monthly' => 'Monthly Grand Draw',
                'weekly' => 'Weekly Draw',
                'hourly' => 'Hourly Draw',
                default => 'Daily Draw',
            };

            $titleAr = !empty($data['title_ar'])
                ? trim((string) $data['title_ar'])
                : "{$tierLabelAr} ({$prizeTitleAr})";
            $titleEn = !empty($data['title_en'])
                ? trim((string) $data['title_en'])
                : "{$tierLabelEn} ({$prizeTitleEn})";

            $drawnAt = !empty($data['drawn_at']) ? KsaTime::parseToUtc($data['drawn_at']) : $now;

            $draw = Draw::create([
                'tier' => $tier,
                'execution_type' => $data['execution_type'] ?? 'live_broadcast',
                'title_ar' => $titleAr,
                'title_en' => $titleEn,
                'status' => 'completed',
                'is_published' => true,
                'published_at' => $drawnAt,
                'published_by_user_id' => $actor->id,
                'starts_at' => $drawnAt->copy()->subDay(),
                'ends_at' => $drawnAt,
                'broadcast_url' => $data['stream_recording_url'] ?? null,
                'total_eligible_tickets' => (int) ($data['total_eligible_tickets'] ?? 2500),
            ]);

            $prize = Prize::create([
                'draw_id' => $draw->id,
                'title_ar' => $prizeTitleAr,
                'title_en' => $prizeTitleEn,
                'description_ar' => 'تم توثيق السحب وتحويل الجائزة النقدية بالدولار.',
                'description_en' => 'Verified draw and cash award transferred in USD.',
                'category' => 'cash',
                'valuation_usd_cents' => $valuationCents,
                'display_iqd_label' => "{$usdFormatted} USD",
                'image_url' => !empty($data['image_url']) ? $data['image_url'] : self::defaultImageUrlForTier($tier),
            ]);

            $rawMode = $data['selection_mode'] ?? 'targeted';
            $selectionMode = $rawMode === 'random_real' ? 'random_real' : 'targeted';
            $rawSerial = trim((string) ($data['winning_ticket_serial'] ?? ''));

            if ($selectionMode === 'random_real' || $rawMode === 'admin_reserve' || $rawSerial === '') {
                $matchedTicket = self::pickRandomTicket(
                    Ticket::with('user')
                        ->where('status', 'active')
                        ->when($selectionMode === 'random_real', function ($q) {
                            $q->where(function ($sub) {
                                $sub->whereNull('source_type')->orWhere('source_type', '!=', 'admin_reserve');
                            });
                        })
                        ->when($rawMode === 'admin_reserve', function ($q) {
                            $q->where('source_type', 'admin_reserve');
                        })
                );

                $serial = $matchedTicket
                    ? self::normalizeTicketSerial($matchedTicket->serial_number)
                    : TicketMintingService::generateStandardSerial(null, true, 2026);
                $fallbackProfile = self::resolveDefaultWinnerProfile($serial);
                $isRealLearner = $matchedTicket
                    && $matchedTicket->user
                    && $matchedTicket->source_type !== 'admin_reserve'
                    && $matchedTicket->user->email !== 'reserve-pool@knzin.com';
                $resolvedUserName = $isRealLearner
                    ? (string) ($matchedTicket->user->display_name ?: $matchedTicket->user->name)
                    : '';
                $defaultName = ($resolvedUserName !== '' && !self::isPlaceholderWinnerName($resolvedUserName))
                    ? (mb_substr($resolvedUserName, 0, 2) . '***')
                    : $fallbackProfile['name'];
                $defaultGov = $fallbackProfile['governorate'];
            } else {
                $serial = self::normalizeTicketSerial($rawSerial);
                $fallbackProfile = self::resolveDefaultWinnerProfile($serial);
                $defaultName = $fallbackProfile['name'];
                $defaultGov = $fallbackProfile['governorate'];
            }

            $formatOverride = isset($data['winner_name_format']) && is_string($data['winner_name_format'])
                ? trim($data['winner_name_format'])
                : null;
            $rawMaskedName = $data['winner_masked_name'] ?? $data['masked_name'] ?? $data['first_name'] ?? null;
            if (!empty($rawMaskedName) && !self::isPlaceholderWinnerName((string) $rawMaskedName)) {
                $maskedName = $formatOverride !== null
                    ? self::formatWinnerDisplayName(trim((string) $rawMaskedName), $formatOverride)
                    : trim((string) $rawMaskedName);
            } else {
                $maskedName = $defaultName;
            }

            $rawGov = $data['winner_governorate'] ?? $data['governorate'] ?? $data['country_code'] ?? null;
            $resolvedGov = !empty($rawGov) ? trim((string) $rawGov) : $defaultGov;

            $rawAvatar = $data['winner_avatar_url'] ?? $data['avatar_url'] ?? null;
            $resolvedAvatar = ($rawAvatar !== null && trim((string) $rawAvatar) !== '')
                ? trim((string) $rawAvatar)
                : ($fallbackProfile['avatar_url'] ?? null);

            $winner = DrawWinner::create([
                'draw_id' => $draw->id,
                'prize_id' => $prize->id,
                'winning_ticket_serial' => $serial,
                'selection_mode' => $selectionMode,
                'winner_masked_name' => $maskedName,
                'winner_governorate' => $resolvedGov,
                'winner_avatar_url' => $resolvedAvatar,
                'prize_delivered' => array_key_exists('prize_delivered', $data) ? (bool) $data['prize_delivered'] : true,
                'stream_recording_url' => $data['stream_recording_url'] ?? null,
                'belt_spin_seconds' => 12,
                'drawn_at' => $drawnAt,
            ]);

            if ($draw->is_published) {
                $this->dispatchWinnerKycNotificationIfEligible($winner, $draw);
            }

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'winner.direct_created',
                    targetType: 'draw',
                    targetId: $draw->id,
                    beforeState: null,
                    afterState: [
                        'tier' => $tier,
                        'winning_ticket_serial' => $serial,
                        'winner_masked_name' => $maskedName,
                        'valuation_usd' => $valuationUsd,
                    ]
                );
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

            return $draw->fresh(['prize', 'winner.ticket.user']);
        });
    }

    /**
     * Edit any winner entry in the Last 10 Winners list by draw ID or winner ID.
     */
    public function updateDirectWinner(string $id, array $data, User $actor, ?AdminAuditContext $auditContext = null): Draw
    {
        return DB::transaction(function () use ($id, $data, $auditContext) {
            $draw = Draw::with(['prize', 'winner'])->find($id);
            if (!$draw) {
                $winnerRecord = DrawWinner::findOrFail($id);
                $draw = Draw::with(['prize', 'winner'])->findOrFail($winnerRecord->draw_id);
            }

            $winner = $draw->winner;
            if (!$winner) {
                $initialSerial = TicketMintingService::generateStandardSerial(1, true, 2026);
                $initialProfile = self::resolveDefaultWinnerProfile($initialSerial);
                $winner = DrawWinner::create([
                    'draw_id' => $draw->id,
                    'prize_id' => $draw->prize?->id,
                    'winning_ticket_serial' => $initialSerial,
                    'selection_mode' => 'targeted',
                    'winner_masked_name' => $initialProfile['name'],
                    'winner_governorate' => $initialProfile['governorate'],
                    'prize_delivered' => true,
                    'drawn_at' => now(),
                ]);
            }

            if (isset($data['tier']) && in_array($data['tier'], ['hourly', 'daily', 'weekly', 'monthly'], true)) {
                $draw->tier = $data['tier'];
            }
            if (!empty($data['title_ar'])) {
                $draw->title_ar = trim((string) $data['title_ar']);
            }
            if (!empty($data['title_en'])) {
                $draw->title_en = trim((string) $data['title_en']);
            }
            if (array_key_exists('is_published', $data)) {
                $draw->is_published = (bool) $data['is_published'];
                $draw->status = $draw->is_published ? 'completed' : 'upcoming';
            }
            if (!empty($data['drawn_at'])) {
                $parsedDate = KsaTime::parseToUtc($data['drawn_at']);
                $draw->ends_at = $parsedDate;
                $winner->drawn_at = $parsedDate;
            }
            $draw->save();

            if ($draw->prize) {
                $rawUpdateUsd = $data['valuation_usd'] ?? $data['prize_valuation_usd'] ?? null;
                if ($rawUpdateUsd !== null && (float) $rawUpdateUsd > 0) {
                    $usd = (float) $rawUpdateUsd;
                    $draw->prize->valuation_usd_cents = (int) round($usd * 100);
                    $draw->prize->display_iqd_label = '$' . number_format((int) round($usd)) . ' USD';
                }
                if (!empty($data['prize_title_ar'])) {
                    $draw->prize->title_ar = trim((string) $data['prize_title_ar']);
                } elseif (!empty($data['prize_title'])) {
                    $draw->prize->title_ar = trim((string) $data['prize_title']);
                }
                if (!empty($data['prize_title_en'])) {
                    $draw->prize->title_en = trim((string) $data['prize_title_en']);
                } elseif (!empty($data['prize_title'])) {
                    $draw->prize->title_en = trim((string) $data['prize_title']);
                }
                $draw->prize->save();
            }

            $previousSerial = (string) ($winner->winning_ticket_serial ?? '');
            if (!empty($data['winning_ticket_serial'])) {
                $winner->winning_ticket_serial = self::normalizeTicketSerial((string) $data['winning_ticket_serial']);
            } else {
                $winner->winning_ticket_serial = self::normalizeTicketSerial($previousSerial);
            }
            $serialChanged = $previousSerial !== (string) ($winner->winning_ticket_serial ?? '');
            $formatOverride = isset($data['winner_name_format']) && is_string($data['winner_name_format'])
                ? trim($data['winner_name_format'])
                : null;
            $fallbackProfile = self::resolveDefaultWinnerProfile($winner->winning_ticket_serial, $formatOverride);
            $rawUpdateName = $data['winner_masked_name'] ?? $data['masked_name'] ?? $data['first_name'] ?? null;
            if (!empty($rawUpdateName) && !self::isPlaceholderWinnerName((string) $rawUpdateName)) {
                $winner->winner_masked_name = $formatOverride !== null
                    ? self::formatWinnerDisplayName(trim((string) $rawUpdateName), $formatOverride)
                    : trim((string) $rawUpdateName);
            } elseif (self::isPlaceholderWinnerName($winner->winner_masked_name)) {
                $winner->winner_masked_name = $fallbackProfile['name'];
            }
            if (array_key_exists('winner_governorate', $data) || array_key_exists('governorate', $data) || array_key_exists('country_code', $data)) {
                $govVal = $data['winner_governorate'] ?? $data['governorate'] ?? $data['country_code'] ?? $fallbackProfile['governorate'];
                $winner->winner_governorate = trim((string) $govVal) ?: $fallbackProfile['governorate'];
            } elseif (trim((string) $winner->winner_governorate) === '') {
                $winner->winner_governorate = $fallbackProfile['governorate'];
            }
            if (array_key_exists('winner_avatar_url', $data)) {
                $avVal = trim((string) ($data['winner_avatar_url'] ?? ''));
                $winner->winner_avatar_url = $avVal !== '' ? $avVal : null;
            } elseif (array_key_exists('avatar_url', $data)) {
                $avVal = trim((string) ($data['avatar_url'] ?? ''));
                $winner->winner_avatar_url = $avVal !== '' ? $avVal : null;
            }
            if (array_key_exists('prize_delivered', $data)) {
                $winner->prize_delivered = (bool) $data['prize_delivered'];
            }
            if (array_key_exists('stream_recording_url', $data)) {
                $winner->stream_recording_url = $data['stream_recording_url'];
            }
            $winner->save();

            if ($draw->is_published) {
                $this->dispatchWinnerKycNotificationIfEligible($winner, $draw, null, $serialChanged);
            }

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'winner.direct_updated',
                    targetType: 'draw_winner',
                    targetId: $winner->id,
                    beforeState: null,
                    afterState: [
                        'winning_ticket_serial' => $winner->winning_ticket_serial,
                        'winner_masked_name' => $winner->winner_masked_name,
                        'prize_delivered' => (bool) $winner->prize_delivered,
                    ]
                );
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();

            return $draw->fresh(['prize', 'winner.ticket.user']);
        });
    }

    /**
     * Remove a winner from the Last 10 Winners list by draw ID or winner ID.
     */
    public function deleteDirectWinner(string $id, User $actor, ?AdminAuditContext $auditContext = null): void
    {
        DB::transaction(function () use ($id, $auditContext) {
            $draw = Draw::with('winner')->find($id);
            if (!$draw) {
                $winnerRecord = DrawWinner::findOrFail($id);
                $draw = Draw::with('winner')->find($winnerRecord->draw_id);
                $winnerId = $winnerRecord->id;
                $winnerRecord->delete();
                if ($draw && $draw->status === 'completed') {
                    $draw->update(['is_published' => false, 'status' => 'upcoming']);
                }
            } else {
                $winnerId = $draw->winner?->id ?? $draw->id;
                DrawWinner::where('draw_id', $draw->id)->delete();
                if ($draw->status === 'completed') {
                    $draw->update(['is_published' => false, 'status' => 'upcoming']);
                }
            }

            if ($auditContext) {
                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'winner.direct_deleted',
                    targetType: 'draw_winner',
                    targetId: (string) $winnerId,
                    beforeState: ['id' => $id],
                    afterState: null
                );
            }

            \App\Http\Controllers\ActivityController::flushActivityFeedCache(); \App\Http\Controllers\DrawController::flushDrawsCache(); \App\Http\Controllers\Admin\AdminAnalyticsController::flushAnalyticsCache();
        });
    }
}

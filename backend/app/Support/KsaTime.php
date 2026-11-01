<?php

declare(strict_types=1);

/**
 * Purpose: Canonical KSA (Asia/Riyadh, UTC+03:00, zero DST) timezone parser, clock, and SQL day-bucketing helper while keeping DB storage in UTC.
 * Reused In: DrawLifecycleService, AdminAnalyticsController, AdminSettingsController, AdminBroadcastController.
 * Key Inputs: ISO-8601 or naive datetime strings/DateTimeInterface values, and SQL timestamp column identifiers.
 */

namespace App\Support;

use Carbon\Carbon;
use DateTimeInterface;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

final class KsaTime
{
    public const TIMEZONE = 'Asia/Riyadh';

    public const UTC_OFFSET = '+03:00';

    /**
     * Current wall-clock instant in KSA (Asia/Riyadh, UTC+03:00).
     */
    public static function now(): Carbon
    {
        return Carbon::now(self::TIMEZONE);
    }

    /**
     * Parse an incoming datetime into canonical UTC for Eloquent/MySQL persistence.
     * Naive strings without an explicit offset are interpreted as KSA wall-clock time (Asia/Riyadh).
     */
    public static function parseToUtc(DateTimeInterface|string $value): Carbon
    {
        if ($value instanceof DateTimeInterface) {
            return Carbon::instance($value)->copy()->utc();
        }

        $trimmed = trim($value);
        if ($trimmed === '') {
            throw new InvalidArgumentException('Datetime value cannot be empty.');
        }

        if (preg_match('/(?:Z|[+-]\d{2}:?\d{2})$/i', $trimmed) === 1) {
            return Carbon::parse($trimmed)->utc();
        }

        return Carbon::parse($trimmed, self::TIMEZONE)->utc();
    }

    /**
     * SQL expression grouping a UTC timestamp column by KSA calendar date (UTC+03:00, no DST).
     * Uses DATE_ADD on MySQL/MariaDB so managed databases without loaded named timezone tables never return NULL.
     */
    public static function sqlDateExpression(string $column, ?string $driver = null): string
    {
        if (preg_match('/^[a-zA-Z0-9_.]+$/', $column) !== 1) {
            throw new InvalidArgumentException("Invalid SQL column identifier: {$column}");
        }

        $resolvedDriver = $driver ?? DB::connection()->getDriverName();

        return match ($resolvedDriver) {
            'sqlite' => "DATE({$column}, '+3 hours')",
            'pgsql' => "DATE(({$column} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Riyadh')",
            default => "DATE(DATE_ADD({$column}, INTERVAL 3 HOUR))",
        };
    }
}

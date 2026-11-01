<?php

namespace App\Channels;

use Illuminate\Database\QueryException;
use Illuminate\Notifications\Channels\DatabaseChannel as BaseDatabaseChannel;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Schema;

class DatabaseChannel extends BaseDatabaseChannel
{
    private static ?bool $hasCategoryColumn = null;

    /**
     * Build an array payload for the DatabaseNotification Model, populating the indexed `category` column.
     *
     * @param  mixed  $notifiable
     * @return array<string, mixed>
     */
    protected function buildPayload($notifiable, Notification $notification): array
    {
        $payload = parent::buildPayload($notifiable, $notification);

        if (self::$hasCategoryColumn === null) {
            try {
                self::$hasCategoryColumn = Schema::hasColumn('notifications', 'category');
            } catch (\Throwable) {
                self::$hasCategoryColumn = false;
            }
        }

        if (self::$hasCategoryColumn) {
            $data = $payload['data'] ?? null;
            $category = is_array($data) && isset($data['category']) && is_string($data['category'])
                ? substr(trim($data['category']), 0, 64)
                : null;
            $payload['category'] = $category !== '' ? $category : null;
        }

        return $payload;
    }

    /**
     * Send the given notification safely under concurrent execution.
     *
     * @param  mixed  $notifiable
     * @param  \Illuminate\Notifications\Notification  $notification
     * @return \Illuminate\Database\Eloquent\Model|null
     */
    public function send($notifiable, Notification $notification)
    {
        try {
            return parent::send($notifiable, $notification);
        } catch (QueryException $e) {
            // Check for duplicate key / unique constraint violation
            // SQLSTATE 23000: MySQL 1062, SQLite 19 / UNIQUE constraint failed, Postgres 23505
            $isDuplicate = $e->getCode() === '23000'
                || str_contains($e->getMessage(), '1062')
                || str_contains($e->getMessage(), 'UNIQUE constraint failed')
                || str_contains($e->getMessage(), 'duplicate key value');

            if ($isDuplicate) {
                // Return existing record so downstream callers have an idempotent model
                return $notifiable->routeNotificationFor('database', $notification)
                    ->where('id', $notification->id)
                    ->first();
            }

            throw $e;
        }
    }
}

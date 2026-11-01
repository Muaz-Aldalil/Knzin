<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class UploadedMediaAsset extends Model
{
    use HasUuids;

    protected $table = 'uploaded_media_assets';

    protected $fillable = [
        'path',
        'mime_type',
        'size_bytes',
        'original_name',
        'sha256_hash',
        'chunk_count',
    ];

    protected $casts = [
        'size_bytes' => 'integer',
        'chunk_count' => 'integer',
    ];

    /**
     * Per-process cache for uploaded_media_assets / uploaded_media_chunks table existence
     * so live requests never pay repeated SSL information_schema queries.
     */
    private static ?bool $tablesReady = null;
    private static ?int $resolvedBatchChunks = null;

    private const MAX_INSERT_BATCH_CHUNKS = 8; // 8 * 256KB = 2MB raw (~2.79MB base64) on >= 4MB max_allowed_packet
    private const APPROX_CHUNK_SQL_BYTES = 360000; // ~349.5KB base64 + SQL row framing

    public static function resetTableCacheForTesting(): void
    {
        self::$tablesReady = null;
        self::$resolvedBatchChunks = null;
    }

    /**
     * Resolve packet-safe multi-row INSERT batch size once per PHP worker so 1MB local MariaDB
     * packets batch 2 chunks (~700KB) without dropping connections, while 64MB Aiven MySQL batches 8 chunks.
     */
    public static function resolveInsertBatchChunks(): int
    {
        if (self::$resolvedBatchChunks !== null) {
            return self::$resolvedBatchChunks;
        }

        $batchSize = 2;

        try {
            $driver = DB::connection()->getDriverName();
            if (in_array($driver, ['mysql', 'mariadb'], true)) {
                $row = DB::selectOne('SELECT @@max_allowed_packet AS max_packet');
                $maxPacket = (int) ($row->max_packet ?? 0);
                if ($maxPacket > 0) {
                    $safeBudget = (int) floor($maxPacket * 0.72);
                    $computed = (int) floor($safeBudget / self::APPROX_CHUNK_SQL_BYTES);
                    $batchSize = max(1, min(self::MAX_INSERT_BATCH_CHUNKS, $computed));
                }
            } else {
                $batchSize = self::MAX_INSERT_BATCH_CHUNKS;
            }
        } catch (\Throwable) {
            $batchSize = 2;
        }

        self::$resolvedBatchChunks = $batchSize;

        return $batchSize;
    }

    private static function areMediaTablesReady(): bool
    {
        if (self::$tablesReady === true) {
            return true;
        }

        try {
            $ready = Schema::hasTable('uploaded_media_assets') && Schema::hasTable('uploaded_media_chunks');
            if ($ready) {
                self::$tablesReady = true;
            }
            return $ready;
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * Store a local file into the database in 256KB chunks so it survives ephemeral container redeploys
     * without ever exceeding MySQL max_allowed_packet limits.
     */
    public static function persistFromFile(
        string $relativePath,
        string $realFilePath,
        string $mimeType = 'application/octet-stream',
        ?string $originalName = null
    ): ?self {
        if (!is_file($realFilePath) || !is_readable($realFilePath)) {
            return null;
        }

        if (!self::areMediaTablesReady()) {
            return null;
        }

        $cleanPath = ltrim(str_replace('\\', '/', $relativePath), '/');
        $sizeBytes = (int) filesize($realFilePath);
        $sha256 = (string) @hash_file('sha256', $realFilePath);

        return DB::transaction(function () use ($cleanPath, $realFilePath, $mimeType, $originalName, $sizeBytes, $sha256) {
            $asset = self::updateOrCreate(
                ['path' => $cleanPath],
                [
                    'mime_type' => $mimeType ?: 'application/octet-stream',
                    'size_bytes' => $sizeBytes,
                    'original_name' => $originalName,
                    'sha256_hash' => $sha256,
                    'chunk_count' => 0,
                ]
            );

            DB::table('uploaded_media_chunks')->where('asset_id', $asset->id)->delete();

            $handle = fopen($realFilePath, 'rb');
            if (!$handle) {
                return $asset;
            }

            $chunkIndex = 0;
            $chunkSize = 262144; // 256 KB raw bytes -> ~349 KB base64 per chunk
            $batchLimit = self::resolveInsertBatchChunks();
            $batch = [];

            while (!feof($handle)) {
                $buffer = fread($handle, $chunkSize);
                if ($buffer === false || $buffer === '') {
                    break;
                }

                $batch[] = [
                    'asset_id' => $asset->id,
                    'chunk_index' => $chunkIndex,
                    'payload_base64' => base64_encode($buffer),
                ];

                $chunkIndex++;

                if (count($batch) >= $batchLimit) {
                    DB::table('uploaded_media_chunks')->insert($batch);
                    $batch = [];
                }
            }

            if ($batch !== []) {
                DB::table('uploaded_media_chunks')->insert($batch);
            }

            fclose($handle);

            $asset->update(['chunk_count' => $chunkIndex]);

            return $asset;
        });
    }

    /**
     * Ensure the given public storage path exists on local disk; if missing (e.g., after a container redeploy),
     * re-hydrate the file onto Storage::disk('public') from the database chunks.
     */
    public static function ensureRestoredOnPublicDisk(?string $relativePath): bool
    {
        if (!$relativePath) {
            return false;
        }

        $cleanPath = ltrim(str_replace('\\', '/', $relativePath), '/');
        if ($cleanPath === '' || str_contains($cleanPath, '..')) {
            return false;
        }

        $disk = Storage::disk('public');
        if ($disk->exists($cleanPath)) {
            return true;
        }

        try {
            if (!self::areMediaTablesReady()) {
                return false;
            }

            /** @var self|null $asset */
            $asset = self::where('path', $cleanPath)->first();
            if (!$asset || $asset->chunk_count <= 0) {
                return false;
            }

            $fullTargetPath = $disk->path($cleanPath);
            $dir = dirname($fullTargetPath);
            if (!is_dir($dir)) {
                @mkdir($dir, 0775, true);
            }

            $tempPath = $fullTargetPath . '.tmp.' . uniqid('', true);
            $outHandle = @fopen($tempPath, 'wb');
            if (!$outHandle) {
                return false;
            }

            $chunks = DB::table('uploaded_media_chunks')
                ->where('asset_id', $asset->id)
                ->orderBy('chunk_index')
                ->select(['chunk_index', 'payload_base64'])
                ->cursor();

            $writtenChunks = 0;
            foreach ($chunks as $chunk) {
                $decoded = base64_decode((string) $chunk->payload_base64, true);
                if ($decoded === false) {
                    fclose($outHandle);
                    @unlink($tempPath);
                    return false;
                }
                fwrite($outHandle, $decoded);
                $writtenChunks++;
            }

            fclose($outHandle);

            if ($writtenChunks === 0) {
                @unlink($tempPath);
                return false;
            }

            @rename($tempPath, $fullTargetPath);

            return $disk->exists($cleanPath);
        } catch (\Throwable) {
            return false;
        }
    }
}

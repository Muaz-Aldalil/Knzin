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

        try {
            if (!Schema::hasTable('uploaded_media_assets') || !Schema::hasTable('uploaded_media_chunks')) {
                return null;
            }
        } catch (\Throwable) {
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
            $chunkSize = 262144; // 256 KB raw bytes -> ~349 KB base64 per query (immune to max_allowed_packet)

            while (!feof($handle)) {
                $buffer = fread($handle, $chunkSize);
                if ($buffer === false || $buffer === '') {
                    break;
                }

                DB::table('uploaded_media_chunks')->insert([
                    'asset_id' => $asset->id,
                    'chunk_index' => $chunkIndex,
                    'payload_base64' => base64_encode($buffer),
                ]);

                $chunkIndex++;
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
            if (!Schema::hasTable('uploaded_media_assets') || !Schema::hasTable('uploaded_media_chunks')) {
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

<?php

declare(strict_types=1);

/**
 * Purpose: Zero-dependency ISO BMFF (MP4/M4V/MOV/M4A) fast-start relocator moving tail `moov` atoms before `mdat`.
 * Reused In: AdminMediaController (uploadVideo, uploadAudio) and OptimizeMediaFastStartCommand (`php artisan media:faststart`).
 * Key Inputs: Absolute local filesystem path to an MP4/M4A media file.
 */

namespace App\Services;

class Mp4FastStartService
{
    private const MAX_MOOV_BYTES = 33_554_432; // 32 MB safety cap
    private const COPY_CHUNK_BYTES = 1_048_576; // 1 MB streaming copy chunks
    private const CONTAINER_TYPES = ['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf'];

    /**
     * Inspects top-level ISO BMFF atoms and returns ordered metadata:
     * [['type' => 'ftyp', 'offset' => 0, 'size' => 32, 'header' => 8], ...]
     *
     * @return array<int, array{type: string, offset: int, size: int, header: int}>
     */
    public function inspectTopLevelAtoms(string $filePath): array
    {
        if (!is_file($filePath) || !is_readable($filePath)) {
            return [];
        }

        $fileSize = filesize($filePath);
        if ($fileSize === false || $fileSize < 16) {
            return [];
        }

        $fp = @fopen($filePath, 'rb');
        if ($fp === false) {
            return [];
        }

        $atoms = [];
        try {
            $pos = 0;
            while ($pos + 8 <= $fileSize && count($atoms) < 128) {
                if (fseek($fp, $pos, SEEK_SET) !== 0) {
                    return [];
                }
                $hdr = fread($fp, 8);
                if ($hdr === false || strlen($hdr) < 8) {
                    break;
                }
                $unpacked = unpack('Nsize/a4type', $hdr);
                if (!is_array($unpacked)) {
                    return [];
                }

                $boxSize = (int) $unpacked['size'];
                $boxType = (string) $unpacked['type'];
                $headerLen = 8;

                if ($boxSize === 1) {
                    $ext = fread($fp, 8);
                    if ($ext === false || strlen($ext) < 8) {
                        return [];
                    }
                    $extUnpacked = unpack('Jsize', $ext);
                    if (!is_array($extUnpacked)) {
                        return [];
                    }
                    $boxSize = (int) $extUnpacked['size'];
                    $headerLen = 16;
                } elseif ($boxSize === 0) {
                    $boxSize = $fileSize - $pos;
                }

                if ($boxSize < $headerLen || ($pos + $boxSize) > $fileSize) {
                    return [];
                }

                $atoms[] = [
                    'type' => $boxType,
                    'offset' => $pos,
                    'size' => $boxSize,
                    'header' => $headerLen,
                ];
                $pos += $boxSize;
            }
        } finally {
            fclose($fp);
        }

        return $atoms;
    }

    /**
     * Losslessly relocates a tail `moov` atom in front of the first `mdat` atom for instant HTTP 206 playback & seeking.
     * Returns true if the file was rewritten into faststart layout, false if already faststart or non-MP4/skipped.
     */
    public function relocateMoovToFront(string $filePath): bool
    {
        $atoms = $this->inspectTopLevelAtoms($filePath);
        if (count($atoms) < 3) {
            return false;
        }

        $fileSize = (int) filesize($filePath);
        $hasFtyp = false;
        $firstMdatIndex = null;
        $moovIndex = null;

        foreach ($atoms as $idx => $atom) {
            if ($atom['type'] === 'ftyp') {
                $hasFtyp = true;
            } elseif ($atom['type'] === 'moof') {
                // Fragmented MP4 already supports progressive streaming
                return false;
            } elseif ($atom['type'] === 'mdat' && $firstMdatIndex === null) {
                $firstMdatIndex = $idx;
            } elseif ($atom['type'] === 'moov') {
                if ($moovIndex !== null) {
                    return false; // Unexpected multiple moov atoms
                }
                $moovIndex = $idx;
            }
        }

        if (!$hasFtyp || $firstMdatIndex === null || $moovIndex === null) {
            return false;
        }

        // Already faststart (moov precedes mdat)
        if ($moovIndex < $firstMdatIndex) {
            return false;
        }

        $moov = $atoms[$moovIndex];
        if ($moov['size'] <= 8 || $moov['size'] > self::MAX_MOOV_BYTES) {
            return false;
        }

        $firstMdatOffset = $atoms[$firstMdatIndex]['offset'];
        $moovOffset = $moov['offset'];
        $moovSize = $moov['size'];

        $in = @fopen($filePath, 'rb');
        if ($in === false) {
            return false;
        }

        $tempPath = $filePath . '.faststart.' . bin2hex(random_bytes(4)) . '.tmp';
        $out = null;

        try {
            if (fseek($in, $moovOffset, SEEK_SET) !== 0) {
                return false;
            }
            $moovBytes = $this->readExact($in, $moovSize);
            if ($moovBytes === null || strlen($moovBytes) !== $moovSize) {
                return false;
            }

            $patchedMoov = $this->patchChunkOffsetsInContainer(
                $moovBytes,
                0,
                $moovSize,
                $firstMdatOffset,
                $moovOffset,
                $moovSize
            );
            if ($patchedMoov === null || strlen($patchedMoov) !== $moovSize) {
                return false;
            }

            $out = @fopen($tempPath, 'wb');
            if ($out === false) {
                return false;
            }

            // 1. Copy atoms before first mdat (e.g., ftyp, free)
            for ($i = 0; $i < $firstMdatIndex; $i++) {
                if (!$this->copySlice($in, $out, $atoms[$i]['offset'], $atoms[$i]['size'])) {
                    return false;
                }
            }

            // 2. Write patched moov atom before mdat
            if (!$this->writeAll($out, $patchedMoov)) {
                return false;
            }

            // 3. Copy remaining atoms (mdat + anything else) skipping original moov
            $totalAtoms = count($atoms);
            for ($i = $firstMdatIndex; $i < $totalAtoms; $i++) {
                if ($i === $moovIndex) {
                    continue;
                }
                if (!$this->copySlice($in, $out, $atoms[$i]['offset'], $atoms[$i]['size'])) {
                    return false;
                }
            }

            fflush($out);
            fclose($out);
            $out = null;
            fclose($in);
            $in = null;

            clearstatcache(true, $tempPath);
            if (filesize($tempPath) !== $fileSize) {
                return false;
            }

            if (@rename($tempPath, $filePath)) {
                return true;
            }

            // Cross-platform Windows fallback if rename cannot overwrite in-place
            if (@copy($tempPath, $filePath)) {
                @unlink($tempPath);
                return true;
            }

            return false;
        } finally {
            if (is_resource($out)) {
                fclose($out);
            }
            if (is_resource($in)) {
                fclose($in);
            }
            if (is_file($tempPath)) {
                @unlink($tempPath);
            }
        }
    }

    /**
     * Recursively patches `stco` (32-bit) and `co64` (64-bit) sample chunk offsets inside `moov`.
     */
    private function patchChunkOffsetsInContainer(
        string $buffer,
        int $start,
        int $end,
        int $shiftFromOffset,
        int $shiftUntilOffset,
        int $delta
    ): ?string {
        $pos = $start;
        while ($pos + 8 <= $end) {
            $unpacked = unpack('Nsize/a4type', substr($buffer, $pos, 8));
            if (!is_array($unpacked)) {
                return null;
            }

            $boxSize = (int) $unpacked['size'];
            $boxType = (string) $unpacked['type'];
            $headerLen = 8;

            if ($boxSize === 1) {
                if ($pos + 16 > $end) {
                    return null;
                }
                $ext = unpack('Jsize', substr($buffer, $pos + 8, 8));
                if (!is_array($ext)) {
                    return null;
                }
                $boxSize = (int) $ext['size'];
                $headerLen = 16;
            } elseif ($boxSize === 0) {
                $boxSize = $end - $pos;
            }

            if ($boxSize < $headerLen || ($pos + $boxSize) > $end) {
                return null;
            }

            $bodyStart = $pos + $headerLen;
            $boxEnd = $pos + $boxSize;

            if ($boxType === 'cmov') {
                return null; // Compressed moov unsupported
            }

            if (in_array($boxType, self::CONTAINER_TYPES, true)) {
                $patched = $this->patchChunkOffsetsInContainer(
                    $buffer,
                    $bodyStart,
                    $boxEnd,
                    $shiftFromOffset,
                    $shiftUntilOffset,
                    $delta
                );
                if ($patched === null) {
                    return null;
                }
                $buffer = $patched;
            } elseif ($boxType === 'stco') {
                if ($bodyStart + 8 > $boxEnd) {
                    return null;
                }
                $countArr = unpack('Ncount', substr($buffer, $bodyStart + 4, 4));
                $count = is_array($countArr) ? (int) $countArr['count'] : 0;
                $tableStart = $bodyStart + 8;
                if ($tableStart + ($count * 4) > $boxEnd) {
                    return null;
                }

                for ($i = 0; $i < $count; $i++) {
                    $entryPos = $tableStart + ($i * 4);
                    $valArr = unpack('Nval', substr($buffer, $entryPos, 4));
                    $oldOffset = is_array($valArr) ? (int) $valArr['val'] : 0;
                    if ($oldOffset >= $shiftFromOffset && $oldOffset < $shiftUntilOffset) {
                        $newOffset = $oldOffset + $delta;
                        if ($newOffset > 0xFFFFFFFF) {
                            return null; // Would overflow 32-bit stco
                        }
                        $packed = pack('N', $newOffset);
                        for ($b = 0; $b < 4; $b++) {
                            $buffer[$entryPos + $b] = $packed[$b];
                        }
                    }
                }
            } elseif ($boxType === 'co64') {
                if ($bodyStart + 8 > $boxEnd) {
                    return null;
                }
                $countArr = unpack('Ncount', substr($buffer, $bodyStart + 4, 4));
                $count = is_array($countArr) ? (int) $countArr['count'] : 0;
                $tableStart = $bodyStart + 8;
                if ($tableStart + ($count * 8) > $boxEnd) {
                    return null;
                }

                for ($i = 0; $i < $count; $i++) {
                    $entryPos = $tableStart + ($i * 8);
                    $valArr = unpack('Jval', substr($buffer, $entryPos, 8));
                    $oldOffset = is_array($valArr) ? (int) $valArr['val'] : 0;
                    if ($oldOffset >= $shiftFromOffset && $oldOffset < $shiftUntilOffset) {
                        $packed = pack('J', $oldOffset + $delta);
                        for ($b = 0; $b < 8; $b++) {
                            $buffer[$entryPos + $b] = $packed[$b];
                        }
                    }
                }
            }

            $pos = $boxEnd;
        }

        return $buffer;
    }

    /**
     * @param resource $fp
     */
    private function readExact($fp, int $length): ?string
    {
        $data = '';
        $remaining = $length;
        while ($remaining > 0 && !feof($fp)) {
            $chunk = fread($fp, min(self::COPY_CHUNK_BYTES, $remaining));
            if ($chunk === false || $chunk === '') {
                break;
            }
            $data .= $chunk;
            $remaining -= strlen($chunk);
        }

        return strlen($data) === $length ? $data : null;
    }

    /**
     * @param resource $in
     * @param resource $out
     */
    private function copySlice($in, $out, int $offset, int $length): bool
    {
        if (fseek($in, $offset, SEEK_SET) !== 0) {
            return false;
        }

        $remaining = $length;
        while ($remaining > 0) {
            $chunk = fread($in, min(self::COPY_CHUNK_BYTES, $remaining));
            if ($chunk === false || $chunk === '') {
                return false;
            }
            if (!$this->writeAll($out, $chunk)) {
                return false;
            }
            $remaining -= strlen($chunk);
        }

        return true;
    }

    /**
     * @param resource $out
     */
    private function writeAll($out, string $data): bool
    {
        $total = strlen($data);
        $written = 0;
        while ($written < $total) {
            $n = fwrite($out, $written === 0 ? $data : substr($data, $written));
            if ($n === false || $n === 0) {
                return false;
            }
            $written += $n;
        }

        return true;
    }
}

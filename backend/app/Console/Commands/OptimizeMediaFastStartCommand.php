<?php

declare(strict_types=1);

/**
 * Purpose: Non-destructive Artisan command to optimize existing MP4/M4A files in public storage to fast-start layout.
 * Reused In: Local maintenance and VPS post-deploy cutover (`php artisan media:faststart`).
 * Key Inputs: Optional --dry-run flag to inspect files without rewriting.
 */

namespace App\Console\Commands;

use App\Models\UploadedMediaAsset;
use App\Services\Mp4FastStartService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class OptimizeMediaFastStartCommand extends Command
{
    protected $signature = 'media:faststart {--dry-run : Inspect files and report which need moov relocation without modifying them}';

    protected $description = 'Relocate tail moov atoms to the front of existing MP4/M4A course videos and audio for instant HTTP 206 streaming';

    public function handle(Mp4FastStartService $fastStart): int
    {
        $disk = Storage::disk('public');
        $folders = ['course-videos', 'course-audio'];
        $extensions = ['mp4', 'm4v', 'mov', 'm4a'];
        $dryRun = (bool) $this->option('dry-run');

        $scanned = 0;
        $optimized = 0;
        $alreadyFast = 0;

        foreach ($folders as $folder) {
            if (!$disk->exists($folder)) {
                continue;
            }

            foreach ($disk->allFiles($folder) as $relPath) {
                $ext = strtolower(pathinfo($relPath, PATHINFO_EXTENSION));
                if (!in_array($ext, $extensions, true)) {
                    continue;
                }

                $scanned++;
                $absPath = $disk->path($relPath);
                $atoms = $fastStart->inspectTopLevelAtoms($absPath);
                $mdatIdx = null;
                $moovIdx = null;
                foreach ($atoms as $idx => $atom) {
                    if ($atom['type'] === 'mdat' && $mdatIdx === null) {
                        $mdatIdx = $idx;
                    } elseif ($atom['type'] === 'moov') {
                        $moovIdx = $idx;
                    }
                }

                if ($mdatIdx === null || $moovIdx === null || $moovIdx < $mdatIdx) {
                    $alreadyFast++;
                    continue;
                }

                if ($dryRun) {
                    $this->line("[DRY-RUN] Needs faststart: {$relPath}");
                    $optimized++;
                    continue;
                }

                if ($fastStart->relocateMoovToFront($absPath)) {
                    $optimized++;
                    $mime = $ext === 'm4a' ? 'audio/mp4' : 'video/mp4';
                    UploadedMediaAsset::persistFromFile($relPath, $absPath, $mime, basename($relPath));
                    $this->info("[OPTIMIZED] {$relPath}");
                }
            }
        }

        $this->newLine();
        $this->info("Scanned: {$scanned} | Optimized: {$optimized} | Already fast-start: {$alreadyFast}");

        return self::SUCCESS;
    }
}

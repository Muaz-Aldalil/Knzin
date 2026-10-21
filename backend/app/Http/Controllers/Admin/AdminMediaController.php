<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ApiController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AdminMediaController extends ApiController
{
    /**
     * Upload an image from local device and return its public URL.
     */
    public function uploadImage(Request $request): JsonResponse
    {
        $request->validate([
            'image' => [
                'required',
                'file',
                'image',
                'mimes:jpeg,png,jpg,webp,gif',
                'max:10240', // 10MB
            ],
            'folder' => ['nullable', 'string', 'in:courses,draws,prizes,general'],
        ]);

        $file = $request->file('image');
        $folder = $request->input('folder', 'courses');

        $extension = $file->getClientOriginalExtension() ?: 'jpg';
        $filename = Str::uuid()->toString() . '.' . $extension;
        $path = "{$folder}/{$filename}";

        Storage::disk('public')->putFileAs($folder, $file, $filename);

        $url = url("storage/{$path}");

        return $this->successResponse([
            'url' => $url,
            'relative_url' => "/storage/{$path}",
            'filename' => $filename,
        ]);
    }

    /**
     * Upload a PDF course document from local device and return its protected/storage URL.
     */
    public function uploadPdf(Request $request): JsonResponse
    {
        $request->validate([
            'pdf' => [
                'required',
                'file',
                'mimes:pdf',
                'max:25600', // 25MB
            ],
        ]);

        $file = $request->file('pdf');

        // Verify magic bytes (%PDF-) to prevent extension spoofing
        $handle = fopen($file->getRealPath(), 'rb');
        $header = fread($handle, 5);
        fclose($handle);

        if ($header !== '%PDF-') {
            return $this->failResponse(
                'ERR_INVALID_PDF',
                'The uploaded file is not a valid PDF document.',
                [],
                422
            );
        }

        $folder = 'course-materials';
        $filename = Str::uuid()->toString() . '.pdf';
        $path = "{$folder}/{$filename}";

        Storage::disk('public')->putFileAs($folder, $file, $filename);

        $url = url("storage/{$path}");

        return $this->successResponse([
            'url' => $url,
            'relative_url' => "/storage/{$path}",
            'filename' => $filename,
            'original_name' => $file->getClientOriginalName(),
            'size_bytes' => $file->getSize(),
        ]);
    }

    /**
     * Upload an Audio lesson file from local device and return its protected/storage URL.
     */
    public function uploadAudio(Request $request): JsonResponse
    {
        $request->validate([
            'audio' => [
                'required',
                'file',
                'mimes:mp3,wav,ogg,m4a,aac,webm,mpga',
                'max:51200', // 50MB
            ],
        ]);

        $file = $request->file('audio');
        $extension = strtolower($file->getClientOriginalExtension() ?: 'mp3');
        if (!in_array($extension, ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'webm'], true)) {
            $extension = 'mp3';
        }

        $folder = 'course-audio';
        $filename = Str::uuid()->toString() . '.' . $extension;
        $path = "{$folder}/{$filename}";

        Storage::disk('public')->putFileAs($folder, $file, $filename);

        $url = url("storage/{$path}");

        return $this->successResponse([
            'url' => $url,
            'relative_url' => "/storage/{$path}",
            'filename' => $filename,
            'original_name' => $file->getClientOriginalName(),
            'size_bytes' => $file->getSize(),
        ]);
    }
}

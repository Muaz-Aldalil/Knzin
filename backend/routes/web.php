<?php

declare(strict_types=1);

use App\Http\Controllers\HealthController;
use App\Http\Controllers\PublicStorageFallbackController;
use Illuminate\Support\Facades\Route;

Route::get('/', [HealthController::class, 'redirectToFrontend']);

Route::get('/storage/{path}', [PublicStorageFallbackController::class, 'serve'])
    ->where('path', '.*')
    ->name('storage.fallback');

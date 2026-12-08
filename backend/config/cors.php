<?php

declare(strict_types=1);

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'storage/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_unique(array_filter(array_merge(
        [
            rtrim((string) env('FRONTEND_URL', 'http://localhost:3000'), '/'),
        ],
        env('APP_ENV') !== 'production' ? [
            'http://localhost:3000',
            'http://127.0.0.1:3000',
            'http://localhost:3001',
            'http://127.0.0.1:3001',
        ] : [],
        array_map(
            static fn (string $origin): string => rtrim(trim($origin), '/'),
            explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))
        )
    )))),

    'allowed_origins_patterns' => array_values(array_filter([
        env('APP_ENV') !== 'production' ? '#^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$#' : null,
        env('APP_ENV') !== 'production' ? '#^https://[a-z0-9-]+\.trycloudflare\.com$#i' : null,
    ])),

    'allowed_headers' => ['*'],

    'exposed_headers' => ['Accept-Ranges', 'Content-Range', 'Content-Length'],

    'max_age' => 0,

    'supports_credentials' => true,

];

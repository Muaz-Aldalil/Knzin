<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Filesystem Disk
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default filesystem disk that should be used
    | by the framework. The "local" disk, as well as a variety of cloud
    | based disks are available to your application for file storage.
    |
    */

    'default' => env('FILESYSTEM_DISK', 'local'),

    /*
    |--------------------------------------------------------------------------
    | Nginx X-Accel-Redirect Prefix for Protected Media Streaming
    |--------------------------------------------------------------------------
    |
    | When set (e.g. "/_protected_storage" on production Nginx), Laravel authorizes
    | signed lesson media requests and delegates HTTP 206 kernel sendfile streaming
    | directly to Nginx without blocking PHP-FPM workers. Leave empty locally.
    |
    */

    'media_x_accel_prefix' => env('MEDIA_X_ACCEL_PREFIX', ''),

    /*
    |--------------------------------------------------------------------------
    | Filesystem Disks
    |--------------------------------------------------------------------------
    |
    | Below you may configure as many filesystem disks as necessary, and you
    | may even configure multiple disks for the same driver. Examples for
    | most supported storage drivers are configured here for reference.
    |
    | Supported Drivers: "local", "ftp", "sftp", "s3"
    |
    */

    'disks' => [

        'local' => [
            'driver' => 'local',
            'root' => storage_path('app'),
            'throw' => false,
        ],

        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => env('APP_URL').'/storage',
            'visibility' => 'public',
            'throw' => false,
        ],

        's3' => [
            'driver' => 's3',
            'key' => env('AWS_ACCESS_KEY_ID'),
            'secret' => env('AWS_SECRET_ACCESS_KEY'),
            'region' => env('AWS_DEFAULT_REGION'),
            'bucket' => env('AWS_BUCKET'),
            'url' => env('AWS_URL'),
            'endpoint' => env('AWS_ENDPOINT'),
            'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', false),
            'throw' => false,
        ],

        'protected-media' => env('PROTECTED_MEDIA_DISK', 'local') === 's3' ? [
            'driver' => 's3',
            'key' => env('PROTECTED_MEDIA_AWS_ACCESS_KEY_ID', env('AWS_ACCESS_KEY_ID')),
            'secret' => env('PROTECTED_MEDIA_AWS_SECRET_ACCESS_KEY', env('AWS_SECRET_ACCESS_KEY')),
            'region' => env('PROTECTED_MEDIA_AWS_DEFAULT_REGION', env('AWS_DEFAULT_REGION', 'us-east-1')),
            'bucket' => env('PROTECTED_MEDIA_AWS_BUCKET'),
            'endpoint' => env('PROTECTED_MEDIA_ENDPOINT'),
            'use_path_style_endpoint' => env('PROTECTED_MEDIA_USE_PATH_STYLE_ENDPOINT', true),
            'visibility' => 'private',
            'throw' => false,
        ] : [
            'driver' => 'local',
            'root' => storage_path('app/protected-media'),
            'visibility' => 'private',
            'throw' => false,
        ],

        'payout-receipts' => env('PAYOUT_RECEIPTS_DISK', 'local') === 's3' ? [
            'driver' => 's3',
            'key' => env('PAYOUT_RECEIPTS_AWS_ACCESS_KEY_ID', env('AWS_ACCESS_KEY_ID')),
            'secret' => env('PAYOUT_RECEIPTS_AWS_SECRET_ACCESS_KEY', env('AWS_SECRET_ACCESS_KEY')),
            'region' => env('PAYOUT_RECEIPTS_AWS_DEFAULT_REGION', env('AWS_DEFAULT_REGION', 'us-east-1')),
            'bucket' => env('PAYOUT_RECEIPTS_AWS_BUCKET'),
            'endpoint' => env('PAYOUT_RECEIPTS_ENDPOINT'),
            'use_path_style_endpoint' => env('PAYOUT_RECEIPTS_USE_PATH_STYLE_ENDPOINT', true),
            'visibility' => 'private',
            'throw' => false,
        ] : [
            'driver' => 'local',
            'root' => storage_path('app/payout-receipts'),
            'visibility' => 'private',
            'throw' => false,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Symbolic Links
    |--------------------------------------------------------------------------
    |
    | Here you may configure the symbolic links that will be created when the
    | `storage:link` Artisan command is executed. The array keys should be
    | the locations of the links and the values should be their targets.
    |
    */

    'links' => [
        public_path('storage') => storage_path('app/public'),
    ],

];

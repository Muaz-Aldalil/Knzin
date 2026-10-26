<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Payment Gateway Driver
    |--------------------------------------------------------------------------
    |
    | Supported: "stripe", "simulator"
    |
    */
    'default' => env('PAYMENT_DEFAULT_GATEWAY', 'stripe'),

    /*
    |--------------------------------------------------------------------------
    | Simulator Enabled Flag
    |--------------------------------------------------------------------------
    |
    | When true or in testing/local environment, fallback to deterministic
    | SimulatorDriver without making external telco network calls.
    |
    */
    'simulator_enabled' => env('APP_ENV') === 'production'
        ? false
        : filter_var(env('KNZIN_PAYMENT_SIMULATOR', in_array(env('APP_ENV'), ['local', 'testing'], true)), FILTER_VALIDATE_BOOLEAN),

    /*
    |--------------------------------------------------------------------------
    | Standard Market Iraqi Dinar Integer Denominations (Decision D-2)
    |--------------------------------------------------------------------------
    */
    'amounts' => [
        'part' => 2600,     // $2.00 part -> 2,600 IQD (1 sweepstakes ticket)
        'bundle' => 13000,  // $10.00 bundle -> 13,000 IQD (15 sweepstakes tickets)
    ],

    /*
    |--------------------------------------------------------------------------
    | Lifecycle Timers (Decisions D-5)
    |--------------------------------------------------------------------------
    */
    'order_ttl_hours' => 24,
    'session_ttl_minutes' => 30,

    /*
    |--------------------------------------------------------------------------
    | Outbound HTTP Network Policies
    |--------------------------------------------------------------------------
    */
    'http_timeout_seconds' => 10,
    'http_retries' => 2,
    'ssl_verify' => (bool) env('PAYMENTS_SSL_VERIFY', env('APP_ENV') === 'production'),

    /*
    |--------------------------------------------------------------------------
    | Gateway Specific Configurations
    |--------------------------------------------------------------------------
    */
    'gateways' => [
        'simulator' => [
            'name' => 'KNZiN Deterministic Payment Sandbox Simulator',
            'callback_url' => 'http://127.0.0.1:8000/api/v1/payments/webhooks/simulator',
        ],

        'stripe' => [
            'key' => env('STRIPE_KEY'),
            'secret' => env('STRIPE_SECRET'),
            'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
            'api_base' => env('STRIPE_API_BASE', 'https://api.stripe.com'),
            'checkout_session_url' => env('STRIPE_CHECKOUT_SESSION_URL', 'https://api.stripe.com/v1/checkout/sessions'),
        ],
    ],

];

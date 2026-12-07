<?php

declare(strict_types=1);

return [
    /*
    |--------------------------------------------------------------------------
    | Promotional Ticket Configuration & Obfuscation Parameters
    |--------------------------------------------------------------------------
    |
    | Non-sequential permutation parameters for canonical Crockford Base32
    | ticket serials (KNZ-YY-XXXX-YYYY). Modulus is 2^40 (1,099,511,627,776).
    | Multiplier MUST be an odd integer (coprime to 2^40) to guarantee a
    | strictly bijective 1-to-1 mapping across sequence integers.
    |
    */
    'ticket_multiplier' => (int) env('KNZIN_TICKET_MULTIPLIER', 382910471923),
    'ticket_adder' => (int) env('KNZIN_TICKET_ADDER', 543219876543),
    'ticket_xor_mask' => (int) env('KNZIN_TICKET_XOR_MASK', 388062083674),

    /*
    |--------------------------------------------------------------------------
    | Feature 006: Affiliate & Referral Engine Policy Configuration
    |--------------------------------------------------------------------------
    |
    | Centralized financial and attribution constants:
    | - commission_rate_bps: 4000 (40.00% direct course sales commission)
    | - payout_min_cents: 1500 ($15.00 default baseline minimum withdrawal)
    | - maturation_hours: 0 (instant available maturation for sales commissions)
    | - cookie_duration_days: 3650 (10-year permanent first-click cookie + lifetime account lock)
    | - co_prize_rate_bps: 4000 (40.00% marketing pool grand-prize co-share)
    |
    */
    'affiliate' => [
        'commission_rate_bps' => (int) env('KNZIN_AFFILIATE_COMMISSION_RATE_BPS', 4000),
        'payout_min_cents' => (int) env('KNZIN_AFFILIATE_PAYOUT_MIN_CENTS', 1500),
        'maturation_hours' => (int) env('KNZIN_AFFILIATE_MATURATION_HOURS', 0),
        'cookie_duration_days' => (int) env('KNZIN_AFFILIATE_COOKIE_DURATION_DAYS', 3650),
        'co_prize_rate_bps' => (int) env('KNZIN_AFFILIATE_CO_PRIZE_RATE_BPS', 4000),
        'signup_ticket_threshold' => (int) env('KNZIN_AFFILIATE_SIGNUP_TICKET_THRESHOLD', 3),
        'payout_methods' => ['mastercard', 'western_union', 'usdt', 'zain_cash', 'asia_hawala'],
    ],

    /*
    |--------------------------------------------------------------------------
    | Authentication & Verification Security
    |--------------------------------------------------------------------------
    */
    'auth' => [
        'expose_dev_otp' => env('APP_ENV') === 'production'
            ? false
            : filter_var(env('KNZIN_EXPOSE_DEV_OTP', false), FILTER_VALIDATE_BOOLEAN),
        'allow_demo_admin' => env('APP_ENV') === 'production'
            ? false
            : filter_var(env('KNZIN_ALLOW_DEMO_ADMIN', false), FILTER_VALIDATE_BOOLEAN),
    ],

    /*
    |--------------------------------------------------------------------------
    | Administrative Provisioning & Bootstrap
    |--------------------------------------------------------------------------
    |
    | Deployment secret token used for the one-time out-of-band bootstrap
    | of the first Administrator when zero active administrators exist.
    |
    */
    'admin' => [
        'bootstrap_token' => env('KNZIN_ADMIN_BOOTSTRAP_TOKEN', env('APP_ENV') === 'production' ? null : 'knzin-bootstrap-secret-change-in-prod'),
        'session_max_age_minutes' => (int) env('KNZIN_ADMIN_SESSION_MAX_AGE_MINUTES', 480),
    ],

    /*
    |--------------------------------------------------------------------------
    | Trusted Subsystem Shared Secrets
    |--------------------------------------------------------------------------
    |
    | Cryptographic tokens for internal trusted subsystems issuing authoritative
    | domain approvals (KYC, Draw Integrity) out-of-band.
    |
    */
    'subsystems' => [
        'compliance_kyc_secret' => env('KNZIN_COMPLIANCE_KYC_SECRET', env('APP_ENV') === 'production' ? null : 'knzin-kyc-subsystem-auth-secret-default'),
        'draw_audit_secret' => env('KNZIN_DRAW_AUDIT_SECRET', env('APP_ENV') === 'production' ? null : 'knzin-draw-audit-subsystem-auth-secret-default'),
    ],

    /*
    |--------------------------------------------------------------------------
    | On-Demand Next.js Cache Revalidation Bridge
    |--------------------------------------------------------------------------
    |
    | Cached in config so php artisan config:cache never drops REVALIDATE_SECRET
    | when flushing Next.js Data Cache tags after Admin CMS / feature-toggle saves.
    |
    */
    'revalidate_secret' => env('REVALIDATE_SECRET', ''),
    'frontend_internal_url' => env('FRONTEND_INTERNAL_URL', ''),
];


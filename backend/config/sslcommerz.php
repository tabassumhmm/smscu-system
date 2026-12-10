<?php

return [
    'store_id' => env('SSLCOMMERZ_STORE_ID'),
    'store_password' => env('SSLCOMMERZ_STORE_PASSWORD'),
    'sandbox' => filter_var(env('SSLCOMMERZ_SANDBOX', true), FILTER_VALIDATE_BOOLEAN),
    'ca_bundle' => env('SSLCOMMERZ_CA_BUNDLE'),

    'hosts' => [
        'sandbox' => 'https://sandbox.sslcommerz.com',
        'live' => 'https://securepay.sslcommerz.com',
    ],

    // The gateway's documented limits, in taka
    'min_amount' => '10.00',
    'max_amount' => '500000.00',

    // An open online session is released after this many minutes
    'session_minutes' => (int) env('SSLCOMMERZ_SESSION_MINUTES', 30),

    // Where the gateway calls us. For IPN it must be reachable from the internet,
    // so on a laptop set SSLCOMMERZ_CALLBACK_BASE to a public tunnel address.
    'callback_base' => env('SSLCOMMERZ_CALLBACK_BASE'),
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    // The gateway requires a customer email and emails a receipt to it.
    // If a student has no email, this is used. Leave empty to require the student's own.
    'fallback_email' => env('SSLCOMMERZ_FALLBACK_EMAIL'),

    // Mandatory gateway fields that the student record does not have
    'city' => env('SSLCOMMERZ_CITY', 'Dhaka'),
    'postcode' => env('SSLCOMMERZ_POSTCODE', '1230'),
    'country' => env('SSLCOMMERZ_COUNTRY', 'Bangladesh'),
];

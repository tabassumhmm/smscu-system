<?php

return [
    'min_amount' => env('PAYMENTS_MIN_AMOUNT', '10.00'),
    'partial_allowed' => filter_var(env('PAYMENTS_PARTIAL_ALLOWED', true), FILTER_VALIDATE_BOOLEAN),
];

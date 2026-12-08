<?php

return [
    // Partial payments are allowed (the demonstration fees already include partial payments)
    'partial_allowed' => filter_var(env('PAYMENT_PARTIAL_ALLOWED', true), FILTER_VALIDATE_BOOLEAN),

    // The smallest amount a student may submit, in taka
    'min_amount' => '1.00',

    // A payment date may be at most this many days in the past
    'max_age_days' => 90,

    'method_labels' => [
        'bkash'  => 'bKash',
        'nagad'  => 'Nagad',
        'rocket' => 'Rocket',
        'bank'   => 'Bank deposit',
        'cash'   => 'Cash',
    ],

    // Methods a student can use to submit a payment (cash is recorded by an administrator).
    // The school replaces the bracketed parts with its real details.
    'student_methods' => [
        'bkash'  => 'Pay from your bKash app to the school bKash number [the school will provide it], then enter the transaction ID (TrxID).',
        'nagad'  => 'Pay from your Nagad app to the school Nagad number [the school will provide it], then enter the transaction ID.',
        'rocket' => 'Pay to the school Rocket number [the school will provide it], then enter the transaction ID.',
        'bank'   => 'Deposit the amount into the school bank account [the school will provide the details], then enter the deposit slip or transaction number.',
    ],

    'notice' => 'Demonstration notice: the payment details above are placeholders. No money is moved through this portal. '
              . 'You pay the school yourself and submit the transaction number here, and your payment counts only after the school verifies it.',
];
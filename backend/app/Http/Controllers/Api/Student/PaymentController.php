<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PaymentController extends Controller
{
    // What the payment form needs: the methods, the limits and today's date
    public function options(): JsonResponse
    {
        $labels  = config('payments.method_labels');
        $methods = collect(config('payments.student_methods'))
            ->map(fn ($instructions, $key) => [
                'value'        => $key,
                'label'        => $labels[$key] ?? ucfirst($key),
                'instructions' => $instructions,
            ])->values();

        $days = (int) config('payments.max_age_days');

        return response()->json(['data' => [
            'methods'         => $methods,
            'partial_allowed' => (bool) config('payments.partial_allowed'),
            'min_amount'      => (float) config('payments.min_amount'),
            'today'           => today()->toDateString(),
            'earliest_date'   => today()->subDays($days)->toDateString(),
            'notice'          => config('payments.notice'),
        ]]);
    }

    // A student submits a payment for one of THEIR OWN fees
    public function store(Request $request, int $id, PaymentService $payments): JsonResponse
    {
        // Reference numbers are stored in capital letters, so "trx1" and "TRX1" are the same
        $request->merge(['reference_no' => strtoupper(trim((string) $request->input('reference_no')))]);

        $earliest = today()->subDays((int) config('payments.max_age_days'))->toDateString();
        $latest   = today()->toDateString();

        // Only these five fields are read. The status, the verifier, the receipt number and
        // the sample flag are not here, so a request can never set them.
        $data = $request->validate([
            'amount'       => ['required', 'regex:/^\d{1,8}(\.\d{1,2})?$/'],
            'method'       => ['required', Rule::in(array_keys(config('payments.student_methods')))],
            'reference_no' => ['required', 'regex:/^[A-Z0-9][A-Z0-9\-_\/]{3,39}$/'],
            'paid_on'      => ['required', 'date_format:Y-m-d', "after_or_equal:$earliest", "before_or_equal:$latest"],
            'note'         => ['nullable', 'string', 'max:255'],
        ], [
            'amount.regex'              => 'Enter a valid amount in taka, for example 500 or 500.50.',
            'method.in'                 => 'Please choose one of the available payment methods.',
            'reference_no.regex'        => 'Enter the transaction reference: 4 to 40 letters, numbers, hyphens or slashes.',
            'paid_on.after_or_equal'    => 'The payment date cannot be more than ' . config('payments.max_age_days') . ' days ago.',
            'paid_on.before_or_equal'   => 'The payment date cannot be in the future.',
        ]);

        // The student comes from the login token. The fee must belong to that student.
        $payment = $payments->submit($request->user(), $id, $data);

        return response()->json([
            'message' => 'Payment submitted. It will be counted after the school verifies it.',
            'data'    => [
                'id'               => $payment->id,
                'fee_category'     => $payment->fee->fee_category,
                'amount'           => (float) $payment->amount,
                'paid_on'          => $payment->paid_on->toDateString(),
                'method'           => $payment->method,
                'method_label'     => $payment->methodLabel(),
                'reference_no'     => $payment->reference_no,
                'status'           => $payment->status,
                'receipt_no'       => $payment->receipt_no,
                'rejection_reason' => $payment->rejection_reason,
            ],
        ], 201);
    }
}
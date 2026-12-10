<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\StudentFee;
use App\Services\GatewayPaymentService;
use App\Services\Sslcommerz\SslcommerzClient;
use App\Support\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeeController extends Controller
{
    public function index(Request $request, SslcommerzClient $gateway, GatewayPaymentService $online): JsonResponse
    {
        // The student is found from the login token, never from the URL
        $student = $request->user()->student()->firstOrFail();

        $online->expireStale($student->id);

        $fees = $student->fees()
            ->with('payments')
            ->orderBy('due_date')
            ->orderBy('id')
            ->get();

        $today    = today();
        $enabled  = $gateway->isConfigured();
        $minOnline = Money::toPaisa(config('sslcommerz.min_amount'));

        $totalP = $paidP = $pendingP = $processingP = $outstandingP = 0;

        $feeRows = $fees->map(function ($f) use ($today, $enabled, $minOnline, &$totalP, &$paidP, &$pendingP, &$processingP, &$outstandingP) {
            $total       = Money::toPaisa($f->total_amount);
            $paid        = $f->paidPaisa();          // CONFIRMED payments only
            $pending     = $f->pendingPaisa();       // waiting for the school
            $processing  = $f->processingPaisa();    // online sessions that are open
            $outstanding = max(0, $total - $paid);
            $payable     = max(0, $outstanding - $pending - $processing);
            $active      = $f->status === StudentFee::ACTIVE;

            $totalP       += $total;
            $paidP        += $paid;
            $pendingP     += $pending;
            $processingP  += $processing;
            $outstandingP += $outstanding;

            return [
                'id'                 => $f->id,
                'fee_category'       => $f->fee_category,
                'total_amount'       => Money::toFloat($total),
                'paid_amount'        => Money::toFloat($paid),
                'outstanding_amount' => Money::toFloat($outstanding),
                'pending_amount'     => Money::toFloat($pending),
                'processing_amount'  => Money::toFloat($processing),
                // The most the student can still start for this fee
                'payable_amount'     => Money::toFloat($payable),
                'allows_partial'     => (bool) $f->allows_partial,
                'can_pay'            => $active && $payable > 0,
                'can_pay_online'     => $enabled && $active && $payable >= $minOnline,
                'status'             => $f->payment_status,
                'due_date'           => $f->due_date?->toDateString(),
                'is_overdue'         => $outstanding > 0 && $f->due_date !== null && $f->due_date->lt($today),
                'is_sample'          => $f->is_sample,
            ];
        })->values();

        $overallStatus = match (true) {
            $totalP <= 0       => 'none',
            $outstandingP <= 0 => 'paid',
            $paidP > 0         => 'partial',
            default            => 'unpaid',
        };

        $payments = $fees->flatMap(fn ($f) => $f->payments->map(fn ($p) => [
            'id'               => $p->id,
            'fee_category'     => $f->fee_category,
            'amount'           => (float) $p->amount,
            'paid_on'          => $p->paid_on->toDateString(),
            'method'           => $p->method,
            'method_label'     => $p->methodLabel(),
            'source'           => $p->source,
            'reference_no'     => $p->reference_no,
            'status'           => $p->status,
            'receipt_no'       => $p->receipt_no,
            'rejection_reason' => $p->rejection_reason,
            'is_test'          => (bool) $p->is_test,
            'is_sample'        => $p->is_sample,
        ]))->sortByDesc(fn ($p) => $p['paid_on'] . '-' . str_pad((string) $p['id'], 10, '0', STR_PAD_LEFT))->values();

        return response()->json([
            'data' => [
                'summary' => [
                    'total_amount'       => Money::toFloat($totalP),
                    'paid_amount'        => Money::toFloat($paidP),
                    'outstanding_amount' => Money::toFloat($outstandingP),
                    'pending_amount'     => Money::toFloat($pendingP),
                    'processing_amount'  => Money::toFloat($processingP),
                    'status'             => $overallStatus,
                ],
                'online' => [
                    'enabled' => $enabled,
                    'sandbox' => $gateway->isSandbox(),
                    'min'     => (float) config('sslcommerz.min_amount'),
                    'max'     => (float) config('sslcommerz.max_amount'),
                ],
                'fees'                 => $feeRows,
                'payments'             => $payments,
                'includes_sample_data' => $fees->contains('is_sample', true),
            ],
        ]);
    }
}
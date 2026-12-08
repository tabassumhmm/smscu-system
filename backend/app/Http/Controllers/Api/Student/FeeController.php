<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Support\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // The student is found from the login token, never from the URL
        $student = $request->user()->student()->firstOrFail();

        $fees = $student->fees()
            ->with('payments')
            ->orderBy('due_date')
            ->orderBy('id')
            ->get();

        $today = today();

        $totalP = $paidP = $pendingP = $outstandingP = 0;

        $feeRows = $fees->map(function ($f) use ($today, &$totalP, &$paidP, &$pendingP, &$outstandingP) {
            $total       = Money::toPaisa($f->total_amount);
            $paid        = $f->paidPaisa();            // CONFIRMED payments only
            $pending     = $f->pendingPaisa();         // submitted, waiting for the school
            $outstanding = max(0, $total - $paid);
            $payable     = max(0, $outstanding - $pending);

            $totalP       += $total;
            $paidP        += $paid;
            $pendingP     += $pending;
            $outstandingP += $outstanding;

            return [
                'id'                 => $f->id,
                'fee_category'       => $f->fee_category,
                'total_amount'       => Money::toFloat($total),
                'paid_amount'        => Money::toFloat($paid),
                'outstanding_amount' => Money::toFloat($outstanding),
                'pending_amount'     => Money::toFloat($pending),
                // The most the student can still submit for this fee
                'payable_amount'     => Money::toFloat($payable),
                'can_pay'            => $payable > 0,
                'status'             => $f->payment_status,
                'due_date'           => $f->due_date?->toDateString(),
                // Overdue = money still owed (confirmed payments only) and the due date has passed
                'is_overdue'         => $outstanding > 0 && $f->due_date !== null && $f->due_date->lt($today),
                'is_sample'          => $f->is_sample,
            ];
        })->values();

        $overallStatus = match (true) {
            $totalP <= 0        => 'none',
            $outstandingP <= 0  => 'paid',
            $paidP > 0          => 'partial',
            default             => 'unpaid',
        };

        // The full payment history, with the status of each payment
        $payments = $fees->flatMap(fn ($f) => $f->payments->map(fn ($p) => [
            'id'               => $p->id,
            'fee_category'     => $f->fee_category,
            'amount'           => (float) $p->amount,
            'paid_on'          => $p->paid_on->toDateString(),
            'method'           => $p->method,
            'method_label'     => $p->methodLabel(),
            'reference_no'     => $p->reference_no,
            'status'           => $p->status,
            'receipt_no'       => $p->receipt_no,
            'rejection_reason' => $p->rejection_reason,
            'is_sample'        => $p->is_sample,
        ]))->sortByDesc(fn ($p) => $p['paid_on'] . '-' . str_pad((string) $p['id'], 10, '0', STR_PAD_LEFT))->values();

        return response()->json([
            'data' => [
                'summary' => [
                    'total_amount'       => Money::toFloat($totalP),
                    'paid_amount'        => Money::toFloat($paidP),
                    'outstanding_amount' => Money::toFloat($outstandingP),
                    'pending_amount'     => Money::toFloat($pendingP),
                    'status'             => $overallStatus,
                ],
                'fees'                 => $feeRows,
                'payments'             => $payments,
                'includes_sample_data' => $fees->contains('is_sample', true),
            ],
        ]);
    }
}
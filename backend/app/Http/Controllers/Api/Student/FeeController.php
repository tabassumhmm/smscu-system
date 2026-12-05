<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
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

        // Paid and outstanding are CALCULATED from payments, never stored
        $totalAmount = (float) $fees->sum(fn ($f) => (float) $f->total_amount);
        $paidAmount  = (float) $fees->sum(fn ($f) => $f->paid_amount);
        $outstanding = max(0, $totalAmount - $paidAmount);

        $overallStatus = match (true) {
            $totalAmount <= 0 => 'none',
            $outstanding <= 0 => 'paid',
            $paidAmount > 0   => 'partial',
            default           => 'unpaid',
        };

        $feeRows = $fees->map(fn ($f) => [
            'id'                 => $f->id,
            'fee_category'       => $f->fee_category,
            'total_amount'       => (float) $f->total_amount,
            'paid_amount'        => $f->paid_amount,
            'outstanding_amount' => $f->outstanding_amount,
            'status'             => $f->payment_status,
            'due_date'           => $f->due_date?->toDateString(),
            // Overdue = money still owed and the due date has passed
            'is_overdue'         => $f->outstanding_amount > 0
                                    && $f->due_date !== null
                                    && $f->due_date->lt($today),
            'is_sample'          => $f->is_sample,
        ])->values();

        // Payment history, newest first
        $payments = $fees->flatMap(fn ($f) => $f->payments->map(fn ($p) => [
            'fee_category' => $f->fee_category,
            'amount'       => (float) $p->amount,
            'paid_on'      => $p->paid_on->toDateString(),
            'method'       => $p->method,
            'reference_no' => $p->reference_no,
            'is_sample'    => $p->is_sample,
        ]))->sortByDesc('paid_on')->values();

        return response()->json([
            'data' => [
                'summary' => [
                    'total_amount'       => $totalAmount,
                    'paid_amount'        => $paidAmount,
                    'outstanding_amount' => $outstanding,
                    'status'             => $overallStatus,
                ],
                'fees'                 => $feeRows,
                'payments'             => $payments,
                'includes_sample_data' => $fees->contains('is_sample', true),
            ],
        ]);
    }
}
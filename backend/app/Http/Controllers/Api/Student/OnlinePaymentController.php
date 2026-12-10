<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\PaymentGatewayTransaction;
use App\Services\GatewayPaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OnlinePaymentController extends Controller
{
    // Start an online payment for one of THIS student's fees
    public function initiate(Request $request, int $id, GatewayPaymentService $gateway): JsonResponse
    {
        // Only the amount is read. The status, the transaction ID and everything else are decided by Laravel.
        $data = $request->validate([
            'amount' => ['required', 'regex:/^\d{1,8}(\.\d{1,2})?$/'],
        ], ['amount.regex' => 'Enter a valid amount in taka, for example 500 or 500.50.']);

        // The student comes from the login token. The fee must belong to that student.
        $result = $gateway->initiate($request->user(), $id, $data['amount']);

        return response()->json(['data' => $result], 201);
    }

    // The result of one online payment, for the student who made it
    public function show(Request $request, string $tranId, GatewayPaymentService $gateway): JsonResponse
    {
        $gateway->expireStale($request->user()->student()->firstOrFail()->id);

        return response()->json(['data' => $this->payload($this->find($request, $tranId))]);
    }

    // Ask the gateway again (a missed notification, or the student came back early)
    public function refresh(Request $request, string $tranId, GatewayPaymentService $gateway): JsonResponse
    {
        $txn = $this->find($request, $tranId);

        if (in_array($txn->payment->status, [Payment::PROCESSING, Payment::EXPIRED, Payment::FAILED, Payment::CANCELLED], true)) {
            $gateway->finalize('query', $txn->tran_id, null, [], $request->ip());
        }

        return response()->json(['data' => $this->payload($this->find($request, $tranId))]);
    }

    // Only a transaction that belongs to the logged-in student. Anyone else's is a 404.
    private function find(Request $request, string $tranId): PaymentGatewayTransaction
    {
        $student = $request->user()->student()->firstOrFail();

        return PaymentGatewayTransaction::with('payment.fee')
            ->where('tran_id', $tranId)
            ->whereHas('payment.fee', fn ($f) => $f->where('student_id', $student->id))
            ->firstOrFail();
    }

    private function payload(PaymentGatewayTransaction $txn): array
    {
        $p = $txn->payment;

        return [
            'tran_id'      => $txn->tran_id,
            'status'       => $p->status,
            'amount'       => (float) $p->amount,
            'fee_category' => $p->fee->fee_category,
            'method'       => $p->methodLabel(),
            'receipt_no'   => $p->receipt_no,
            'paid_on'      => $p->status === Payment::CONFIRMED ? $p->paid_on->toDateString() : null,
            'is_test'      => (bool) $p->is_test,
        ];
    }
}
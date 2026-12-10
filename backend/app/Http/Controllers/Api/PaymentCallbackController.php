<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Services\GatewayPaymentService;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Log;
use Throwable;

// Called by SSLCOMMERZ (IPN) and by the student's browser (the return pages).
// These routes cannot use a login: the gateway has none. Nothing here is trusted.
// Every payment is decided by the gateway's validation API inside GatewayPaymentService.
class PaymentCallbackController extends Controller
{
    private const FIELDS = [
        'status', 'tran_id', 'val_id', 'amount', 'currency', 'currency_type', 'currency_amount',
        'bank_tran_id', 'card_type', 'card_brand', 'risk_level', 'risk_title', 'tran_date', 'store_amount', 'error',
    ];

    public function ipn(Request $request, GatewayPaymentService $gateway)
    {
        $this->process('ipn', $request, $gateway);

        return response('OK', 200);
    }

    public function success(Request $request, GatewayPaymentService $gateway)
    {
        return $this->back($this->process('success', $request, $gateway));
    }

    public function fail(Request $request, GatewayPaymentService $gateway)
    {
        return $this->back($this->process('fail', $request, $gateway));
    }

    public function cancel(Request $request, GatewayPaymentService $gateway)
    {
        return $this->back($this->process('cancel', $request, $gateway));
    }

    private function process(string $source, Request $request, GatewayPaymentService $gateway): ?string
    {
        $tranId  = $this->clean($request->input('tran_id'));
        $valId   = $this->clean($request->input('val_id'));
        $payload = Arr::only($request->all(), self::FIELDS);
        $status  = strtoupper((string) $request->input('status'));

        try {
            if ($source === 'fail') {
                $gateway->markUnsuccessful($source, $tranId, Payment::FAILED, $payload, $request->ip());
            } elseif ($source === 'cancel') {
                $gateway->markUnsuccessful($source, $tranId, Payment::CANCELLED, $payload, $request->ip());
            } elseif ($source === 'ipn' && in_array($status, ['FAILED', 'CANCELLED', 'EXPIRED', 'UNATTEMPTED'], true)) {
                $map = ['FAILED' => Payment::FAILED, 'CANCELLED' => Payment::CANCELLED, 'UNATTEMPTED' => Payment::CANCELLED, 'EXPIRED' => Payment::EXPIRED];
                $gateway->markUnsuccessful($source, $tranId, $map[$status], $payload, $request->ip());
            } else {
                // A browser return or a VALID notification: never trusted, always validated
                $gateway->finalize($source, $tranId, $valId, $payload, $request->ip());
            }
        } catch (Throwable $e) {
            Log::error('Payment callback (' . $source . ') failed for ' . ($tranId ?? 'unknown') . ': ' . get_class($e));
        }

        return $tranId;
    }

    // The student's browser goes back to the portal, which loads the result with the student's own login
    private function back(?string $tranId)
    {
        $base = rtrim(config('sslcommerz.frontend_url'), '/');

        return redirect()->away($tranId
            ? $base . '/fees/payment-result?tran_id=' . rawurlencode($tranId)
            : $base . '/fees');
    }

    // Transaction and validation IDs are plain letters, numbers and a few symbols
    private function clean(mixed $value): ?string
    {
        $value = is_string($value) ? trim($value) : null;

        return $value !== null && preg_match('/^[A-Za-z0-9_\-]{1,60}$/', $value) ? $value : null;
    }
}
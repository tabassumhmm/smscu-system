<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\PaymentGatewayEvent;
use App\Models\PaymentGatewayTransaction;
use App\Models\PaymentLog;
use App\Models\StudentFee;
use App\Models\User;
use App\Services\Sslcommerz\SslcommerzClient;
use App\Support\Money;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Online payments. The browser return is NEVER proof of payment. A payment is counted only
 * after the gateway's own validation API says so, and only once (idempotent).
 * Locking order, always: fee row first, then its payments (same as PaymentService).
 */
class GatewayPaymentService
{
    // The only gateway fields we ever keep in the event log (never card numbers or credentials)
    private const EVENT_FIELDS = [
        'status', 'tran_id', 'val_id', 'amount', 'currency', 'currency_type', 'currency_amount',
        'bank_tran_id', 'card_type', 'card_brand', 'risk_level', 'risk_title', 'tran_date',
        'store_amount', 'error',
    ];

    // Statuses from which a verified gateway success may still be applied (a late success)
    private const OPEN = [Payment::PROCESSING, Payment::EXPIRED, Payment::FAILED, Payment::CANCELLED];

    public function __construct(private SslcommerzClient $client, private PaymentService $payments) {}

    // ---------- Start an online payment ----------

    public function initiate(User $user, int $feeId, string $amountText): array
    {
        abort_unless($this->client->isConfigured(), 503, 'Online payments are not enabled yet.');

        $student = $user->student()->firstOrFail();
        $email = $student->email ?: config('sslcommerz.fallback_email');

        if (! $email) {
            $this->fail('amount', 'Please add an email address to your profile before paying online. The payment gateway sends your receipt to it.');
        }

        $this->expireStale($student->id);

        $amount = Money::toPaisa($amountText);
        $min = Money::toPaisa(config('sslcommerz.min_amount'));
        $max = Money::toPaisa(config('sslcommerz.max_amount'));

        // Reserve the amount first, so two sessions can never overpay one fee
        [$payment, $txn, $fee] = DB::transaction(function () use ($user, $student, $feeId, $amount, $min, $max) {
            $fee = StudentFee::where('id', $feeId)
                ->where('student_id', $student->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($fee->status !== StudentFee::ACTIVE) {
                $this->fail('amount', 'This fee is not open for payment.');
            }

            $b = $this->payments->balance($fee);

            if ($b['outstanding'] <= 0) {
                $this->fail('amount', 'This fee is already fully paid.');
            }
            if ($b['available'] <= 0) {
                $this->fail('amount', 'The remaining balance is already covered by payments in progress.');
            }
            if ($b['available'] < $min) {
                $this->fail('amount', 'The remaining balance is below the online minimum of ৳ '.Money::format($min).'. Please pay at the school office or submit a manual payment.');
            }
            if ($amount < $min || $amount > $max) {
                $this->fail('amount', 'Online payments must be between ৳ '.Money::format($min).' and ৳ '.Money::format($max).'.');
            }
            if ($amount > $b['available']) {
                $this->fail('amount', 'The amount cannot be more than ৳ '.Money::format($b['available']).'.');
            }
            if ((! config('payments.partial_allowed') || ! $fee->allows_partial) && $amount !== $b['available']) {
                $this->fail('amount', 'This fee must be paid in full: ৳ '.Money::format($b['available']).'.');
            }

            $tranId = 'SM'.now()->format('ymdHis').strtoupper(Str::random(8));   // 22 characters, the limit is 30

            $payment = Payment::create([
                'student_fee_id' => $fee->id,
                'amount' => Money::format($amount),
                'paid_on' => today(),
                'method' => null,
                'source' => Payment::SOURCE_GATEWAY,
                'is_test' => (bool) config('sslcommerz.sandbox'),
                'expires_at' => now()->addMinutes((int) config('sslcommerz.session_minutes')),
                'reference_no' => $tranId,
                'status' => Payment::PROCESSING,
                'submitted_by' => $user->id,
                'is_sample' => false,
            ]);

            $txn = PaymentGatewayTransaction::create([
                'payment_id' => $payment->id,
                'gateway' => 'sslcommerz',
                'tran_id' => $tranId,
                'amount' => Money::format($amount),
                'currency' => 'BDT',
            ]);

            $this->log($payment, $user, 'online_started', null, Payment::PROCESSING, null);

            return [$payment, $txn, $fee];
        });

        // The gateway call happens OUTSIDE the transaction, so no locks are held while we wait
        $base = rtrim(config('sslcommerz.callback_base') ?: config('app.url'), '/').'/api/payments/sslcommerz/';

        $session = $this->client->createSession([
            'total_amount' => Money::format($amount),
            'currency' => 'BDT',
            'tran_id' => $txn->tran_id,
            'product_category' => 'school fee',
            'product_name' => Str::limit($fee->fee_category, 200, ''),
            'product_profile' => 'non-physical-goods',
            'success_url' => $base.'success',
            'fail_url' => $base.'fail',
            'cancel_url' => $base.'cancel',
            'ipn_url' => $base.'ipn',
            'cus_name' => Str::limit($student->full_name, 50, ''),
            'cus_email' => Str::limit($email, 50, ''),
            'cus_add1' => Str::limit($student->present_address ?: 'Dhaka', 50, ''),
            'cus_city' => config('sslcommerz.city'),
            'cus_postcode' => config('sslcommerz.postcode'),
            'cus_country' => config('sslcommerz.country'),
            'cus_phone' => $student->phone ?: $student->guardian_phone,
            'shipping_method' => 'NO',
            'num_of_item' => 1,
            'value_a' => (string) $payment->id,
        ]);

        if (! $session['ok']) {
            DB::transaction(function () use ($fee, $payment, $txn, $session, $user) {
                StudentFee::whereKey($fee->id)->lockForUpdate()->firstOrFail();
                $locked = Payment::whereKey($payment->id)->lockForUpdate()->first();

                if ($locked->status === Payment::PROCESSING) {
                    $locked->update(['status' => Payment::FAILED, 'expires_at' => null]);
                    $txn->update(['failure_reason' => Str::limit($session['error'] ?? 'session refused', 250, '')]);
                    $this->log($locked, $user, 'online_failed', Payment::PROCESSING, Payment::FAILED, 'The gateway did not start the session.');
                }
            });

            $gatewayError = strtolower((string) ($session['error'] ?? ''));
            $credentialRejected = str_contains($gatewayError, 'store credential')
                || str_contains($gatewayError, 'store is de-active');
            $message = $credentialRejected
                ? 'SSLCOMMERZ rejected the store credentials. Check that they match the selected sandbox/live environment and that the store is active. Nothing was charged.'
                : 'The payment gateway could not start the payment. Nothing was charged. Please try again later.';

            $this->fail('amount', $message);
        }

        $txn->update(['session_key' => $session['session_key']]);

        return [
            'tran_id' => $txn->tran_id,
            'checkout_url' => $session['url'],
            'is_test' => (bool) config('sslcommerz.sandbox'),
        ];
    }

    // ---------- A notification or a browser return: decide whether money really arrived ----------

    public function finalize(string $source, ?string $tranId, ?string $valId, array $payload = [], ?string $ip = null): string
    {
        $txn = $tranId ? PaymentGatewayTransaction::with('payment')->where('tran_id', $tranId)->first() : null;

        if (! $txn) {
            $this->event(null, $source, $tranId, $payload, 'unknown_transaction', 'No payment has this transaction ID.', $ip);

            return 'unknown_transaction';
        }

        if ($txn->payment->status === Payment::CONFIRMED) {
            $this->event($txn, $source, $tranId, $payload, 'duplicate', 'Already confirmed.', $ip);

            return 'duplicate';
        }

        // No validation ID (a browser return without it)? Ask the gateway about our transaction ID.
        if (! $valId) {
            $found = $this->client->findValidValId($txn->tran_id);

            if (! $found['ok']) {
                $this->event($txn, $source, $tranId, $payload, 'validation_failed', 'The gateway could not be reached.', $ip);

                return 'validation_failed';
            }
            if (! $found['val_id']) {
                $this->event($txn, $source, $tranId, $payload, 'not_paid_yet', 'The gateway reports no successful payment yet.', $ip);

                return 'not_paid_yet';
            }

            $valId = $found['val_id'];
        }

        // The documented validation API, called before we take any lock
        $data = $this->client->validate($valId);

        if ($data === null) {
            $this->event($txn, $source, $tranId, $payload, 'validation_failed', 'The validation API could not be reached.', $ip);

            return 'validation_failed';
        }

        $status = strtoupper((string) ($data['status'] ?? ''));

        if (! in_array($status, ['VALID', 'VALIDATED'], true)) {
            $this->event($txn, $source, $tranId, $data, 'ignored', 'The gateway says: '.$status, $ip);

            return 'not_valid';
        }

        return $this->apply($txn, $source, $valId, $data, $ip);
    }

    private function apply(PaymentGatewayTransaction $txn, string $source, string $valId, array $data, ?string $ip): string
    {
        $feeId = $txn->payment->student_fee_id;

        return DB::transaction(function () use ($txn, $source, $valId, $data, $ip, $feeId) {
            $fee = StudentFee::whereKey($feeId)->lockForUpdate()->firstOrFail();
            $balance = $this->payments->balance($fee);

            /** @var Payment $payment */
            $payment = $balance['payments']->firstWhere('id', $txn->payment_id);
            $txn = PaymentGatewayTransaction::whereKey($txn->id)->lockForUpdate()->firstOrFail();

            // Already counted, held, reversed and so on: nothing more to do
            if (! in_array($payment->status, self::OPEN, true)) {
                $this->event($txn, $source, $txn->tran_id, $data, 'duplicate', 'Payment is already '.$payment->status.'.', $ip);

                return 'duplicate';
            }

            // The validation answer must be about THIS transaction
            if (($data['tran_id'] ?? null) !== $txn->tran_id || ($data['val_id'] ?? null) !== $valId) {
                $this->event($txn, $source, $txn->tran_id, $data, 'tran_mismatch', 'The validated transaction is not this one.', $ip);

                return 'tran_mismatch';
            }

            // One gateway transaction can never be applied to two payments
            if (PaymentGatewayTransaction::where('val_id', $valId)->where('id', '!=', $txn->id)->exists()) {
                $this->event($txn, $source, $txn->tran_id, $data, 'duplicate_val_id', 'This validation ID was already used.', $ip);

                return 'duplicate_val_id';
            }

            $ours = Money::toPaisa($txn->amount);
            $reason = null;
            $outcome = null;

            if (strtoupper((string) ($data['currency_type'] ?? '')) !== 'BDT' || strtoupper((string) ($data['currency'] ?? '')) !== 'BDT') {
                $reason = 'The gateway reports a currency other than BDT.';
                $outcome = 'currency_mismatch';
            } elseif (Money::toPaisa($data['amount'] ?? 0) !== $ours
                || Money::toPaisa($data['currency_amount'] ?? ($data['amount'] ?? 0)) !== $ours) {
                $reason = 'The amount the gateway received does not match the amount we asked for.';
                $outcome = 'amount_mismatch';
            } elseif ((int) ($data['risk_level'] ?? 0) === 1) {
                $reason = 'The gateway marked this payment as risky. An administrator must check it before it is counted.';
                $outcome = 'hold_for_review';
            } elseif ($fee->status !== StudentFee::ACTIVE) {
                $reason = 'The fee is no longer active.';
                $outcome = 'hold_for_review';
            } elseif ($ours > $balance['outstanding']) {
                $reason = 'The payment is larger than the remaining balance (another payment was confirmed first).';
                $outcome = 'hold_for_review';
            }

            $txn->update([
                'val_id' => $valId,
                'gateway_status' => strtoupper((string) $data['status']),
                'bank_tran_id' => Str::limit((string) ($data['bank_tran_id'] ?? ''), 80, '') ?: null,
                'card_type' => Str::limit((string) ($data['card_type'] ?? ''), 50, '') ?: null,
                'card_brand' => Str::limit((string) ($data['card_brand'] ?? ''), 30, '') ?: null,
                'validated_amount' => Money::format(Money::toPaisa($data['amount'] ?? 0)),
                'store_amount' => isset($data['store_amount']) ? Money::format(Money::toPaisa($data['store_amount'])) : null,
                'risk_level' => isset($data['risk_level']) ? (int) $data['risk_level'] : null,
                'risk_title' => Str::limit((string) ($data['risk_title'] ?? ''), 50, '') ?: null,
                'gateway_tran_date' => $data['tran_date'] ?? null,
                'validated_at' => now(),
            ]);

            // Money arrived, but a person must decide. It is NOT counted as paid.
            if ($reason) {
                $payment->update(['status' => Payment::REVIEW, 'expires_at' => null, 'note' => Str::limit($reason, 250, '')]);
                $this->log($payment, null, 'gateway_review', $payment->getOriginal('status'), Payment::REVIEW, $reason);
                $this->event($txn, $source, $txn->tran_id, $data, $outcome, $reason, $ip);

                return $outcome;
            }

            $from = $payment->status;

            $payment->update([
                'status' => Payment::CONFIRMED,
                'paid_on' => today(),
                'method' => $txn->card_type ?: 'SSLCOMMERZ',
                'verified_at' => now(),
                'verified_by' => null,   // verified by the gateway, not by a person
                'rejection_reason' => null,
                'expires_at' => null,
                'receipt_no' => sprintf('RCP-%s-%06d', now()->format('Y'), $payment->id),
            ]);

            $this->log($payment, null, 'gateway_confirmed', $from, Payment::CONFIRMED, 'Verified with the gateway validation API.');
            $this->event($txn, $source, $txn->tran_id, $data, 'applied', null, $ip);

            return 'applied';
        });
    }

    // ---------- Failed, cancelled or expired (never reduces the balance) ----------

    public function markUnsuccessful(string $source, ?string $tranId, string $newStatus, array $payload = [], ?string $ip = null): string
    {
        $txn = $tranId ? PaymentGatewayTransaction::with('payment')->where('tran_id', $tranId)->first() : null;

        if (! $txn) {
            $this->event(null, $source, $tranId, $payload, 'unknown_transaction', 'No payment has this transaction ID.', $ip);

            return 'unknown_transaction';
        }

        $feeId = $txn->payment->student_fee_id;

        return DB::transaction(function () use ($txn, $feeId, $source, $newStatus, $payload, $ip) {
            StudentFee::whereKey($feeId)->lockForUpdate()->firstOrFail();
            $payment = Payment::whereKey($txn->payment_id)->lockForUpdate()->firstOrFail();

            // Only an open session can be closed. A payment that is already counted is never touched.
            if ($payment->status !== Payment::PROCESSING) {
                $this->event($txn, $source, $txn->tran_id, $payload, 'ignored', 'Payment is '.$payment->status.'.', $ip);

                return 'ignored';
            }

            $payment->update(['status' => $newStatus, 'expires_at' => null]);
            $txn->update([
                'gateway_status' => strtoupper((string) ($payload['status'] ?? $newStatus)),
                'failure_reason' => isset($payload['error']) ? Str::limit((string) $payload['error'], 250, '') : null,
            ]);

            $this->log($payment, null, 'online_'.$newStatus, Payment::PROCESSING, $newStatus, null);
            $this->event($txn, $source, $txn->tran_id, $payload, 'applied', null, $ip);

            return 'applied';
        });
    }

    // Release online sessions that were never completed
    public function expireStale(?int $studentId = null): void
    {
        $query = Payment::where('status', Payment::PROCESSING)->where('expires_at', '<=', now());

        if ($studentId) {
            $query->whereHas('fee', fn ($f) => $f->where('student_id', $studentId));
        }

        foreach ($query->get(['id', 'student_fee_id']) as $stale) {
            DB::transaction(function () use ($stale) {
                StudentFee::whereKey($stale->student_fee_id)->lockForUpdate()->firstOrFail();
                $payment = Payment::whereKey($stale->id)->lockForUpdate()->first();

                if ($payment && $payment->status === Payment::PROCESSING && $payment->expires_at && $payment->expires_at->lte(now())) {
                    $payment->update(['status' => Payment::EXPIRED]);
                    $this->log($payment, null, 'online_expired', Payment::PROCESSING, Payment::EXPIRED, 'The session was not completed in time.');
                }
            });
        }
    }

    // Ask the gateway about unfinished online payments (a missed notification or a closed browser)
    public function reconcileOpen(): array
    {
        $this->expireStale();

        $counts = [];

        $transactions = PaymentGatewayTransaction::whereHas('payment', fn ($p) => $p
            ->whereIn('status', [Payment::PROCESSING, Payment::EXPIRED])
            ->where('created_at', '>=', now()->subDays(2)))
            ->get();

        foreach ($transactions as $txn) {
            $outcome = $this->finalize('query', $txn->tran_id, null);
            $counts[$outcome] = ($counts[$outcome] ?? 0) + 1;
        }

        return $counts;
    }

    // ---------- Helpers ----------

    private function event(?PaymentGatewayTransaction $txn, string $source, ?string $tranId, array $payload, string $outcome, ?string $message, ?string $ip): void
    {
        PaymentGatewayEvent::create([
            'gateway_transaction_id' => $txn?->id,
            'source' => $source,
            'tran_id' => $tranId ? Str::limit($tranId, 60, '') : null,
            'gateway_status' => isset($payload['status']) ? Str::limit((string) $payload['status'], 20, '') : null,
            'outcome' => $outcome,
            'message' => $message ? Str::limit($message, 250, '') : null,
            'payload' => Arr::only($payload, self::EVENT_FIELDS) ?: null,
            'ip_address' => $ip,
            'created_at' => now(),
        ]);
    }

    private function log(Payment $payment, ?User $user, string $action, ?string $old, string $new, ?string $note): void
    {
        PaymentLog::create([
            'payment_id' => $payment->id,
            'action' => $action,
            'old_status' => $old,
            'new_status' => $new,
            'amount' => $payment->amount,
            'note' => $note,
            'performed_by' => $user?->id,   // empty when the system acted on the gateway's word
            'performed_at' => now(),
        ]);
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}

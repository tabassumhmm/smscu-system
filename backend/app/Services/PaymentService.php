<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\PaymentLog;
use App\Models\StudentFee;
use App\Models\User;
use App\Support\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Every rule about money lives here, so no screen or API can bypass them.
 *
 * Locking order, always: the FEE row first, then its payments. Because every flow
 * locks in the same order, two operations on one fee wait for each other and can
 * never deadlock.
 */
class PaymentService
{
    // ---------- A student submits a manual payment ----------

    // It is created as PENDING. Nothing is counted as paid until staff confirm it.
    public function submit(User $user, int $feeId, array $data): Payment
    {
        $student = $user->student()->firstOrFail();

        return DB::transaction(function () use ($user, $student, $feeId, $data) {
            // The fee must belong to THIS student. Anyone else's fee is a 404.
            $fee = StudentFee::where('id', $feeId)
                ->where('student_id', $student->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($fee->status !== StudentFee::ACTIVE) {
                $this->fail('amount', 'This fee is not open for payment.');
            }

            $balance = $this->balance($fee);
            $amount  = Money::toPaisa($data['amount']);
            $min     = Money::toPaisa(config('payments.min_amount'));

            if ($balance['outstanding'] <= 0) {
                $this->fail('amount', 'This fee is already fully paid.');
            }

            if ($balance['available'] <= 0) {
                $this->fail('amount', 'The remaining balance is already covered by payments in progress. Please wait for them to finish.');
            }

            if ($amount < $min) {
                $this->fail('amount', 'The smallest amount you can pay is ৳ ' . Money::format($min) . '.');
            }

            if ($amount > $balance['available']) {
                $this->fail('amount', 'The amount cannot be more than ৳ ' . Money::format($balance['available'])
                    . ($balance['pending'] > 0 ? ' (payments of ৳ ' . Money::format($balance['pending']) . ' are in progress).' : '.'));
            }

            if ((! config('payments.partial_allowed') || ! $fee->allows_partial) && $amount !== $balance['available']) {
                $this->fail('amount', 'This fee must be paid in full: ৳ ' . Money::format($balance['available']) . '.');
            }

            // A transaction reference can be used only once. A rejected payment frees its reference.
            $used = Payment::where('reference_no', $data['reference_no'])
                ->whereIn('status', [Payment::PENDING, Payment::CONFIRMED])
                ->exists();

            if ($used) {
                $this->fail('reference_no', 'This transaction reference has already been submitted.');
            }

            // The status, the verifier and the receipt are never taken from the request
            $payment = Payment::create([
                'student_fee_id' => $fee->id,
                'amount'         => Money::format($amount),
                'paid_on'        => $data['paid_on'],
                'method'         => $data['method'],
                'source'         => Payment::SOURCE_MANUAL,
                'reference_no'   => $data['reference_no'],
                'status'         => Payment::PENDING,
                'note'           => $data['note'] ?? null,
                'submitted_by'   => $user->id,
                'is_sample'      => false,
            ]);

            $this->log($payment, $user, 'submitted', null, Payment::PENDING, $payment->note);

            return $payment->load('fee');
        });
    }

    // ---------- Staff confirm a pending payment ----------

    public function confirm(int $paymentId, User $admin): Payment
    {
        $this->requireAdmin($admin);

        $feeId = Payment::whereKey($paymentId)->value('student_fee_id');
        abort_if($feeId === null, 404, 'Payment not found.');

        return DB::transaction(function () use ($paymentId, $feeId, $admin) {
            $fee     = StudentFee::whereKey($feeId)->lockForUpdate()->firstOrFail();
            $balance = $this->balance($fee);

            /** @var Payment|null $payment */
            $payment = $balance['payments']->firstWhere('id', $paymentId);
            abort_if($payment === null, 404, 'Payment not found.');

            $this->requirePending($payment);

            if (Money::toPaisa($payment->amount) > $balance['outstanding']) {
                $this->fail('payment', 'Confirming this payment would pay more than the fee total.');
            }

            $payment->update([
                'status'           => Payment::CONFIRMED,
                'verified_by'      => $admin->id,
                'verified_at'      => now(),
                'rejection_reason' => null,
                'receipt_no'       => sprintf('RCP-%s-%06d', now()->format('Y'), $payment->id),
            ]);

            $this->log($payment, $admin, 'confirmed', Payment::PENDING, Payment::CONFIRMED, null);

            return $payment->fresh();
        });
    }

    // ---------- Staff reject a pending payment ----------

    public function reject(int $paymentId, User $admin, string $reason): Payment
    {
        $this->requireAdmin($admin);

        $reason = trim($reason);

        if ($reason === '') {
            $this->fail('reason', 'Please give a reason for rejecting this payment.');
        }

        if (mb_strlen($reason) > 255) {
            $this->fail('reason', 'The reason may not be longer than 255 characters.');
        }

        $feeId = Payment::whereKey($paymentId)->value('student_fee_id');
        abort_if($feeId === null, 404, 'Payment not found.');

        return DB::transaction(function () use ($paymentId, $feeId, $admin, $reason) {
            $fee     = StudentFee::whereKey($feeId)->lockForUpdate()->firstOrFail();
            $balance = $this->balance($fee);

            /** @var Payment|null $payment */
            $payment = $balance['payments']->firstWhere('id', $paymentId);
            abort_if($payment === null, 404, 'Payment not found.');

            $this->requirePending($payment);

            $payment->update([
                'status'           => Payment::REJECTED,
                'verified_by'      => $admin->id,
                'verified_at'      => now(),
                'rejection_reason' => $reason,
            ]);

            $this->log($payment, $admin, 'rejected', Payment::PENDING, Payment::REJECTED, $reason);

            return $payment->fresh();
        });
    }

    // ---------- The balance of one fee, in paisa ----------

    // Must be called with the fee row already locked, inside a transaction.
    // "held" = money spoken for but not yet confirmed: manual payments waiting for staff,
    // payments under review, and online sessions that are still open (not expired).
    public function balance(StudentFee $fee): array
    {
        $payments = Payment::where('student_fee_id', $fee->id)->lockForUpdate()->get();
        $now      = now();
        $paisa    = fn ($p) => Money::toPaisa($p->amount);

        $total     = Money::toPaisa($fee->total_amount);
        $confirmed = $payments->where('status', Payment::CONFIRMED)->sum($paisa);

        $held = $payments->filter(fn ($p) =>
            in_array($p->status, [Payment::PENDING, Payment::REVIEW], true)
            || ($p->status === Payment::PROCESSING && $p->expires_at && $p->expires_at->gt($now))
        )->sum($paisa);

        return [
            'payments'    => $payments,
            'total'       => $total,
            'confirmed'   => $confirmed,
            'pending'     => $held,
            'outstanding' => max(0, $total - $confirmed),
            // What can still be started: money that is spoken for cannot be paid twice
            'available'   => max(0, $total - $confirmed - $held),
        ];
    }

    // A payment can only be confirmed or rejected ONCE
    private function requirePending(Payment $payment): void
    {
        if ($payment->status !== Payment::PENDING) {
            $this->fail('payment', 'This payment has already been ' . $payment->status . ' and cannot be processed again.');
        }
    }

    private function requireAdmin(User $user): void
    {
        abort_unless(
            in_array($user->role?->name, ['school_admin', 'super_admin'], true),
            403,
            'Only an administrator can do this.'
        );
    }

    private function log(Payment $payment, User $user, string $action, ?string $old, string $new, ?string $note): void
    {
        PaymentLog::create([
            'payment_id'   => $payment->id,
            'action'       => $action,
            'old_status'   => $old,
            'new_status'   => $new,
            'amount'       => $payment->amount,
            'note'         => $note,
            'performed_by' => $user->id,
            'performed_at' => now(),
        ]);
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}
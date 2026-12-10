<?php

namespace App\Console\Commands;

use App\Models\Payment;
use App\Models\User;
use App\Services\GatewayPaymentService;
use App\Services\PaymentService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class SslcommerzSelfTest extends Command
{
    protected $signature = 'sslcommerz:selftest';

    protected $description = 'Tests the online payment rules against a SIMULATED gateway. Saves nothing.';

    private array $answer = [];

    private bool $sessionOk = true;

    private int $failed = 0;

    public function handle(GatewayPaymentService $g, PaymentService $ps): int
    {
        // In-memory test values only. Nothing here is a real credential and nothing is sent anywhere.
        config(['sslcommerz.store_id' => 'selftest', 'sslcommerz.store_password' => 'selftest', 'sslcommerz.sandbox' => true]);

        Http::fake([
            '*/gwprocess/v4/api.php' => fn () => $this->sessionOk
                ? Http::response(['status' => 'SUCCESS', 'sessionkey' => 'ST'.Str::random(10), 'GatewayPageURL' => 'https://example.invalid/pay'])
                : Http::response(['status' => 'FAILED', 'failedreason' => 'Store Credential Error Or Store is De-active']),
            '*/validationserverAPI.php*' => fn () => Http::response($this->answer),
            '*/merchantTransIDvalidationAPI.php*' => fn () => Http::response(['APIConnect' => 'DONE', 'element' => []]),
        ]);

        $user = User::where('login_id', 'SMS-2026-0701')->first();
        $fee = $user?->student->fees()->where('fee_category', 'Tuition Fee - December')->first();

        $hasBlockingPayments = $fee && $fee->payments()
            ->whereIn('status', [Payment::PENDING, Payment::PROCESSING, Payment::REVIEW, Payment::CONFIRMED])
            ->exists();

        if (! $fee || $hasBlockingPayments || (float) $fee->total_amount !== 1500.0) {
            $this->error('This test needs the original demo fee with no confirmed or in-progress payments.');

            return self::FAILURE;
        }

        $baselinePaymentCount = $fee->payments()->count();
        $this->line('Simulated gateway. Everything is rolled back afterwards.'.PHP_EOL);

        $this->scenario('A started payment reserves the amount but is not counted as paid', function () use ($g, $ps, $user, $fee) {
            $this->start($g, $user, $fee, '200');

            return $fee->fresh('payments')->paidPaisa() === 0
                && $ps->balance($fee->fresh())['available'] === 130000;
        });

        $this->scenario('A verified success is confirmed once, with a receipt', function () use ($g, $user, $fee) {
            $t = $this->start($g, $user, $fee, '200');
            $this->pay($t, '200.00', 'VAL1');
            $result = $g->finalize('success', $t, 'VAL1');
            $payment = Payment::where('reference_no', $t)->first();

            return $result === 'applied' && $payment->status === 'confirmed' && $payment->receipt_no
                && $fee->fresh('payments')->paidPaisa() === 20000;
        });

        $this->scenario('Replaying the same notification changes nothing', function () use ($g, $user, $fee, $baselinePaymentCount) {
            $t = $this->start($g, $user, $fee, '200');
            $this->pay($t, '200.00', 'VAL2');
            $g->finalize('success', $t, 'VAL2');
            $again = $g->finalize('ipn', $t, 'VAL2');

            return $again === 'duplicate' && $fee->fresh('payments')->paidPaisa() === 20000
                && Payment::where('student_fee_id', $fee->id)->count() === $baselinePaymentCount + 1;
        });

        $this->scenario('A wrong amount is held for review, not counted', function () use ($g, $user, $fee) {
            $t = $this->start($g, $user, $fee, '200');
            $this->pay($t, '150.00', 'VAL3');

            return $g->finalize('success', $t, 'VAL3') === 'amount_mismatch'
                && Payment::where('reference_no', $t)->value('status') === 'review'
                && $fee->fresh('payments')->paidPaisa() === 0;
        });

        $this->scenario('A risky payment is held for review, not counted', function () use ($g, $user, $fee) {
            $t = $this->start($g, $user, $fee, '200');
            $this->pay($t, '200.00', 'VAL4', ['risk_level' => '1', 'risk_title' => 'Risky']);

            return $g->finalize('ipn', $t, 'VAL4') === 'hold_for_review'
                && Payment::where('reference_no', $t)->value('status') === 'review'
                && $fee->fresh('payments')->paidPaisa() === 0;
        });

        $this->scenario('A gateway answer that is not VALID leaves the payment open', function () use ($g, $user, $fee) {
            $t = $this->start($g, $user, $fee, '200');
            $this->answer = ['status' => 'INVALID_TRANSACTION'];

            return $g->finalize('success', $t, 'VAL5') === 'not_valid'
                && Payment::where('reference_no', $t)->value('status') === 'processing';
        });

        $this->scenario("Another payment's validation ID is refused", function () use ($g, $user, $fee) {
            $a = $this->start($g, $user, $fee, '100');
            $b = $this->start($g, $user, $fee, '100');
            $this->pay($a, '100.00', 'VALX');       // the gateway answers about transaction A...
            $result = $g->finalize('success', $b, 'VALX');   // ...but we asked on behalf of B

            return $result === 'tran_mismatch'
                && Payment::where('reference_no', $b)->value('status') === 'processing'
                && $fee->fresh('payments')->paidPaisa() === 0;
        });

        $this->scenario('A cancelled session that was really paid is still counted', function () use ($g, $user, $fee) {
            $t = $this->start($g, $user, $fee, '200');
            $g->markUnsuccessful('cancel', $t, Payment::CANCELLED);
            $cancelled = Payment::where('reference_no', $t)->value('status') === 'cancelled';
            $this->pay($t, '200.00', 'VAL6');

            return $cancelled && $g->finalize('ipn', $t, 'VAL6') === 'applied'
                && $fee->fresh('payments')->paidPaisa() === 20000;
        });

        $this->scenario('A failed browser return does not touch a payment that is already counted', function () use ($g, $user, $fee) {
            $t = $this->start($g, $user, $fee, '200');
            $this->pay($t, '200.00', 'VAL7');
            $g->finalize('ipn', $t, 'VAL7');
            $g->markUnsuccessful('fail', $t, Payment::FAILED);

            return Payment::where('reference_no', $t)->value('status') === 'confirmed';
        });

        $this->scenario('Two sessions cannot reserve more than the balance', function () use ($g, $user, $fee) {
            $this->start($g, $user, $fee, '1500');
            try {
                $this->start($g, $user, $fee, '100');

                return false;
            } catch (ValidationException) {
                return true;
            }
        });

        $this->scenario('A late success that no longer fits is held for review', function () use ($g, $user, $fee) {
            $t = $this->start($g, $user, $fee, '1000');
            Payment::create([   // test set-up only: another payment already confirmed
                'student_fee_id' => $fee->id, 'amount' => '1000.00', 'paid_on' => today(), 'method' => 'cash',
                'source' => 'cash', 'status' => 'confirmed', 'is_sample' => false,
            ]);
            $this->pay($t, '1000.00', 'VAL8');

            return $g->finalize('ipn', $t, 'VAL8') === 'hold_for_review'
                && Payment::where('reference_no', $t)->value('status') === 'review';
        });

        $this->scenario('If the gateway refuses to start a session, the reservation is released', function () use ($g, $ps, $user, $fee) {
            $this->sessionOk = false;
            try {
                $g->initiate($user, $fee->id, '200');

                return false;
            } catch (ValidationException $e) {
                $failed = Payment::where('student_fee_id', $fee->id)->latest('id')->value('status') === 'failed';
                $message = $e->errors()['amount'][0] ?? '';

                return $failed
                    && str_contains($message, 'SSLCOMMERZ rejected the store credentials')
                    && $ps->balance($fee->fresh())['available'] === 150000;
            } finally {
                $this->sessionOk = true;
            }
        });

        $this->newLine();
        $this->line($this->failed === 0 ? 'All checks passed.' : $this->failed.' check(s) FAILED.');

        return $this->failed === 0 ? self::SUCCESS : self::FAILURE;
    }

    private function scenario(string $name, callable $run): void
    {
        DB::beginTransaction();
        $ok = false;

        try {
            $ok = (bool) $run();
        } catch (Throwable $e) {
            $this->line('      ('.$e::class.': '.$e->getMessage().')');
        }

        DB::rollBack();

        $this->line(($ok ? 'PASS  ' : 'FAIL  ').$name);
        $this->failed += $ok ? 0 : 1;
    }

    private function start(GatewayPaymentService $g, User $user, $fee, string $amount): string
    {
        return $g->initiate($user, $fee->id, $amount)['tran_id'];
    }

    // What the simulated gateway's validation API answers
    private function pay(string $tran, string $amount, string $val, array $extra = []): void
    {
        $this->answer = array_merge([
            'status' => 'VALID', 'tran_id' => $tran, 'val_id' => $val, 'amount' => $amount,
            'currency' => 'BDT', 'currency_type' => 'BDT', 'currency_amount' => $amount,
            'bank_tran_id' => 'BANK'.$val, 'card_type' => 'SELFTEST CHANNEL', 'card_brand' => 'TEST',
            'risk_level' => '0', 'risk_title' => 'Safe', 'tran_date' => now()->format('Y-m-d H:i:s'),
        ], $extra);
    }
}

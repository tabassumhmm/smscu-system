<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\PaymentService;
use Illuminate\Console\Command;
use Illuminate\Validation\ValidationException;

class ReviewPayment extends Command
{
    protected $signature = 'payments:review
        {id : The payment ID}
        {decision : confirm or reject}
        {--reason= : The reason (required when rejecting)}
        {--admin=ADM-2026-001 : The login ID of the administrator}';

    protected $description = 'Confirm or reject a pending payment (a testing tool until the admin screen exists)';

    public function handle(PaymentService $payments): int
    {
        $admin = User::where('login_id', $this->option('admin'))
            ->whereHas('role', fn ($q) => $q->whereIn('name', ['school_admin', 'super_admin']))
            ->first();

        if (! $admin) {
            $this->error('No administrator with this login ID was found.');
            return self::FAILURE;
        }

        $decision = $this->argument('decision');

        if (! in_array($decision, ['confirm', 'reject'], true)) {
            $this->error('The decision must be "confirm" or "reject".');
            return self::FAILURE;
        }

        try {
            $payment = $decision === 'confirm'
                ? $payments->confirm((int) $this->argument('id'), $admin)
                : $payments->reject((int) $this->argument('id'), $admin, (string) $this->option('reason'));
        } catch (ValidationException $e) {
            $this->error(collect($e->errors())->flatten()->implode(' '));
            return self::FAILURE;
        }

        $this->info('Payment ' . $payment->id . ' is now ' . $payment->status
            . ($payment->receipt_no ? ' (receipt ' . $payment->receipt_no . ')' : '') . '.');

        return self::SUCCESS;
    }
}
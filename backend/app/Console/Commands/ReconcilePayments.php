<?php

namespace App\Console\Commands;

use App\Services\GatewayPaymentService;
use Illuminate\Console\Command;

class ReconcilePayments extends Command
{
    protected $signature = 'payments:reconcile';

    protected $description = 'Releases abandoned online sessions and asks the gateway about unfinished ones';

    public function handle(GatewayPaymentService $gateway): int
    {
        $counts = $gateway->reconcileOpen();

        if (! $counts) {
            $this->info('Nothing to reconcile.');

            return self::SUCCESS;
        }

        foreach ($counts as $outcome => $n) {
            $this->line(str_pad($outcome, 22).$n);
        }

        return self::SUCCESS;
    }
}

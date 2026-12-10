<?php

namespace App\Console\Commands;

use App\Services\Sslcommerz\SslcommerzClient;
use Illuminate\Console\Command;

class CheckSslcommerz extends Command
{
    protected $signature = 'sslcommerz:check';

    protected $description = 'Checks the SSLCOMMERZ settings and the connection (creates no payment)';

    public function handle(SslcommerzClient $client): int
    {
        $this->line('Mode: ' . ($client->isSandbox() ? 'SANDBOX (test, no real money)' : 'LIVE (real money)'));

        if (! $client->isConfigured()) {
            $this->error('The store ID or password is empty in backend/.env, so online payments are NOT enabled.');
            return self::FAILURE;
        }

        $base = rtrim(config('sslcommerz.callback_base') ?: config('app.url'), '/') . '/api/payments/sslcommerz/';
        $this->line('Callback address: ' . $base . '{success|fail|cancel|ipn}');

        if (str_contains($base, 'localhost') || str_contains($base, '127.0.0.1')) {
            $this->warn('This address is on your own computer. The gateway cannot send IPN notifications to it.');
            $this->warn('Browser returns can still work. For IPN, set SSLCOMMERZ_CALLBACK_BASE to a public https address.');
        }

        // A validation request for a made-up ID: it creates nothing and must be answered as documented
        $answer = $client->validate('0');

        if ($answer === null) {
            $this->error('Could not reach SSLCOMMERZ. Check the internet connection and the PHP certificate setting (storage/logs/laravel.log has details).');
            return self::FAILURE;
        }

        $this->line('The gateway answered with the status: ' . ($answer['status'] ?? '(none)'));

        if (($answer['status'] ?? '') === 'INVALID_TRANSACTION') {
            $this->info('The connection works and the gateway answered a validation request as documented.');
        } else {
            $this->warn('This is not the documented answer for an unknown ID. Check the store ID, the password and the sandbox setting.');
        }

        return self::SUCCESS;
    }
}
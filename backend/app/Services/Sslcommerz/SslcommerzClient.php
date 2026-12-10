<?php

namespace App\Services\Sslcommerz;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

// The only class that talks to SSLCOMMERZ. Credentials come from config and are never logged.
class SslcommerzClient
{
    public function isConfigured(): bool
    {
        return filled(config('sslcommerz.store_id')) && filled(config('sslcommerz.store_password'));
    }

    public function isSandbox(): bool
    {
        return (bool) config('sslcommerz.sandbox');
    }

    private function host(): string
    {
        return config('sslcommerz.hosts.'.($this->isSandbox() ? 'sandbox' : 'live'));
    }

    private function credentials(): array
    {
        return [
            'store_id' => config('sslcommerz.store_id'),
            'store_passwd' => config('sslcommerz.store_password'),
        ];
    }

    private function request(): PendingRequest
    {
        $request = Http::connectTimeout(15)->timeout(30);
        $caBundle = config('sslcommerz.ca_bundle');

        if (filled($caBundle)) {
            $request->withOptions(['verify' => $caBundle]);
        }

        return $request;
    }

    // Step 1 of the gateway flow: create a session and get the checkout address
    public function createSession(array $fields): array
    {
        try {
            $response = $this->request()->asForm()
                ->post($this->host().'/gwprocess/v4/api.php', $fields + $this->credentials());
        } catch (Throwable $e) {
            $this->logFailure('session', $e);

            return ['ok' => false, 'error' => 'connection problem'];
        }

        $json = $response->json();

        if ($response->successful() && is_array($json)
            && ($json['status'] ?? '') === 'SUCCESS' && ! empty($json['GatewayPageURL'])) {
            return ['ok' => true, 'url' => $json['GatewayPageURL'], 'session_key' => $json['sessionkey'] ?? null];
        }

        return [
            'ok' => false,
            'error' => is_array($json) ? (string) ($json['failedreason'] ?? 'refused') : 'unreadable answer',
        ];
    }

    // The documented Order Validation API. Returns null if the gateway could not be reached.
    public function validate(string $valId): ?array
    {
        try {
            $response = $this->request()
                ->get($this->host().'/validator/api/validationserverAPI.php',
                    ['val_id' => $valId, 'format' => 'json'] + $this->credentials());
        } catch (Throwable $e) {
            $this->logFailure('validation', $e);

            return null;
        }

        return $response->successful() && is_array($response->json()) ? $response->json() : null;
    }

    // The documented Order Query API (by our transaction ID): finds a successful payment
    // when a notification was missed. ok=false means the gateway could not be reached.
    public function findValidValId(string $tranId): array
    {
        try {
            $response = $this->request()
                ->get($this->host().'/validator/api/merchantTransIDvalidationAPI.php',
                    ['tran_id' => $tranId, 'format' => 'json'] + $this->credentials());
        } catch (Throwable $e) {
            $this->logFailure('query', $e);

            return ['ok' => false, 'val_id' => null];
        }

        $json = $response->json();

        if (! $response->successful() || ! is_array($json)) {
            return ['ok' => false, 'val_id' => null];
        }

        foreach ($json['element'] ?? [] as $element) {
            if (in_array($element['status'] ?? '', ['VALID', 'VALIDATED'], true) && ! empty($element['val_id'])) {
                return ['ok' => true, 'val_id' => $element['val_id']];
            }
        }

        return ['ok' => true, 'val_id' => null];
    }

    // Error messages can contain the request address, which holds the store password.
    // Remove it before anything is written to the log.
    private function logFailure(string $what, Throwable $e): void
    {
        $message = preg_replace('/(store_passwd|store_id)=[^&\s)\'"]+/i', '$1=***', $e->getMessage());

        Log::warning('SSLCOMMERZ '.$what.' request failed: '.$message);
    }
}

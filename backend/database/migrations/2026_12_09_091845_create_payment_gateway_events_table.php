<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Every notification and browser return, and what we did with it. Rows are only ever added.
        Schema::create('payment_gateway_events', function (Blueprint $table) {
            $table->id();

            // Empty when the notification names a transaction that is not ours
            $table->foreignId('gateway_transaction_id')->nullable()
                  ->constrained('payment_gateway_transactions')->restrictOnDelete();

            $table->string('source', 10);               // ipn / success / fail / cancel / query
            $table->string('tran_id', 60)->nullable();  // exactly as received
            $table->string('gateway_status', 20)->nullable();

            // applied / duplicate / ignored / hold_for_review / amount_mismatch /
            // currency_mismatch / validation_failed / unknown_transaction / error
            $table->string('outcome', 30);
            $table->string('message')->nullable();

            // Only whitelisted fields are stored here: never credentials or card numbers
            $table->json('payload')->nullable();
            $table->string('ip_address', 45)->nullable();

            $table->timestamp('created_at')->useCurrent();

            $table->index('tran_id', 'pg_event_tran_idx');
            $table->index(['outcome', 'created_at'], 'pg_event_outcome_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_gateway_events');
    }
};
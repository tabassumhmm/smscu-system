<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // The audit trail: one row for every action taken on a payment
        Schema::create('payment_logs', function (Blueprint $table) {
            $table->id();

            // A payment with history can never be deleted
            $table->foreignId('payment_id')->constrained('payments')->restrictOnDelete();

            $table->string('action', 30);          // submitted / confirmed / rejected / cash_recorded / reversed
            $table->string('old_status', 20)->nullable();
            $table->string('new_status', 20);
            $table->decimal('amount', 10, 2);
            $table->string('note')->nullable();

            // The logged-in user's ID, taken from the token and never from the request
            $table->foreignId('performed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('performed_at')->useCurrent();

            $table->index(['payment_id', 'performed_at'], 'pay_log_payment_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_logs');
    }
};
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One row for every online payment attempt
        Schema::create('payment_gateway_transactions', function (Blueprint $table) {
            $table->id();

            // One payment, one gateway attempt. A payment with a gateway record can never be deleted.
            $table->foreignId('payment_id')->unique()->constrained('payments')->restrictOnDelete();

            $table->string('gateway', 20)->default('sslcommerz');

            // OUR unique transaction ID (the gateway allows at most 30 characters)
            $table->string('tran_id', 30)->unique();
            $table->string('session_key', 50)->nullable()->unique();

            // The amount we asked the gateway to charge, kept unchanged to compare against
            $table->decimal('amount', 10, 2);
            $table->char('currency', 3)->default('BDT');

            // The raw status from the gateway: VALID, VALIDATED, FAILED, CANCELLED, EXPIRED...
            $table->string('gateway_status', 20)->nullable();

            // The gateway's validation ID. UNIQUE, so one gateway transaction can never be applied twice.
            $table->string('val_id', 50)->nullable()->unique();
            $table->string('bank_tran_id', 80)->nullable()->index();

            $table->string('card_type', 50)->nullable();    // the channel the student chose, e.g. a bKash or VISA channel
            $table->string('card_brand', 30)->nullable();

            // What the validation API returned
            $table->decimal('validated_amount', 10, 2)->nullable();
            $table->decimal('store_amount', 10, 2)->nullable();   // after the gateway's charges

            $table->unsignedTinyInteger('risk_level')->nullable();
            $table->string('risk_title', 50)->nullable();

            $table->timestamp('gateway_tran_date')->nullable();
            $table->timestamp('validated_at')->nullable();
            $table->string('failure_reason')->nullable();

            // No card number is stored, not even a masked one
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_gateway_transactions');
    }
};
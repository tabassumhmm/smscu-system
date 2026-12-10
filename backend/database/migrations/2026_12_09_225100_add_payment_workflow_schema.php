<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('student_fees', function (Blueprint $table) {
            $table->string('status', 20)->default('active');
            $table->boolean('allows_partial')->default(true);
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->string('status', 20)->default('confirmed');
            $table->string('source', 20)->default('manual');
            $table->boolean('is_test')->default(false);
            $table->timestamp('expires_at')->nullable();
            $table->text('note')->nullable();
            $table->foreignId('submitted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->string('receipt_no')->nullable()->unique();
            $table->text('rejection_reason')->nullable();
            $table->index(['student_fee_id', 'status']);
            $table->index(['status', 'expires_at']);
        });

        Schema::create('payment_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained()->cascadeOnDelete();
            $table->string('action', 40);
            $table->string('old_status', 20)->nullable();
            $table->string('new_status', 20);
            $table->decimal('amount', 10, 2);
            $table->text('note')->nullable();
            $table->foreignId('performed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('performed_at');
            $table->timestamps();
        });

        Schema::create('payment_gateway_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('gateway', 30);
            $table->string('tran_id', 30)->unique();
            $table->decimal('amount', 10, 2);
            $table->char('currency', 3)->default('BDT');
            $table->string('session_key', 100)->nullable();
            $table->string('val_id', 60)->nullable()->unique();
            $table->string('gateway_status', 20)->nullable();
            $table->string('bank_tran_id', 80)->nullable();
            $table->string('card_type', 50)->nullable();
            $table->string('card_brand', 30)->nullable();
            $table->decimal('validated_amount', 10, 2)->nullable();
            $table->decimal('store_amount', 10, 2)->nullable();
            $table->unsignedTinyInteger('risk_level')->nullable();
            $table->string('risk_title', 50)->nullable();
            $table->dateTime('gateway_tran_date')->nullable();
            $table->timestamp('validated_at')->nullable();
            $table->string('failure_reason', 250)->nullable();
            $table->timestamps();
        });

        Schema::create('payment_gateway_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gateway_transaction_id')->nullable()
                ->constrained('payment_gateway_transactions')->nullOnDelete();
            $table->string('source', 20);
            $table->string('tran_id', 60)->nullable();
            $table->string('gateway_status', 20)->nullable();
            $table->string('outcome', 40);
            $table->string('message', 250)->nullable();
            $table->json('payload')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['gateway_transaction_id', 'created_at']);
            $table->index(['tran_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_gateway_events');
        Schema::dropIfExists('payment_gateway_transactions');
        Schema::dropIfExists('payment_logs');

        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex(['student_fee_id', 'status']);
            $table->dropIndex(['status', 'expires_at']);
            $table->dropUnique(['receipt_no']);
            $table->dropConstrainedForeignId('submitted_by');
            $table->dropConstrainedForeignId('verified_by');
            $table->dropColumn([
                'status', 'source', 'is_test', 'expires_at', 'note',
                'verified_at', 'receipt_no', 'rejection_reason',
            ]);
        });

        Schema::table('student_fees', function (Blueprint $table) {
            $table->dropColumn(['status', 'allows_partial']);
        });
    }
};

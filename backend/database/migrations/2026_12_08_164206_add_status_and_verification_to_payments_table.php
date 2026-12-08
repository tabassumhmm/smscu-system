<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // pending / confirmed / rejected / reversed.
            // Every payment that already exists is a confirmed payment, so the default keeps them counting.
            $table->string('status', 20)->default('confirmed')->after('reference_no');
            $table->string('note')->nullable()->after('status');

            $table->foreignId('submitted_by')->nullable()->after('received_by')
                  ->constrained('users')->nullOnDelete();
            $table->foreignId('verified_by')->nullable()->after('submitted_by')
                  ->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable()->after('verified_by');
            $table->string('rejection_reason')->nullable()->after('verified_at');

            // Issued when a payment is confirmed
            $table->string('receipt_no', 30)->nullable()->unique()->after('rejection_reason');

            $table->index(['student_fee_id', 'status'], 'payments_fee_status_idx');
            $table->index('reference_no', 'payments_reference_idx');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex('payments_fee_status_idx');
            $table->dropIndex('payments_reference_idx');
            $table->dropForeign(['submitted_by']);
            $table->dropForeign(['verified_by']);
            $table->dropColumn([
                'status', 'note', 'submitted_by', 'verified_by',
                'verified_at', 'rejection_reason', 'receipt_no',
            ]);
        });
    }
};
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A payment must never disappear together with its fee: replace CASCADE with RESTRICT
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['student_fee_id']);
            $table->foreign('student_fee_id')->references('id')->on('student_fees')->restrictOnDelete();
        });

        // CHECK constraints (enforced by MySQL 8.0.16 and newer)
        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_amount_positive CHECK (amount > 0)");
        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_status_valid CHECK (status IN ('pending','processing','review','confirmed','rejected','failed','cancelled','expired','reversed','refunded'))");
        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_source_valid CHECK (source IN ('manual','cash','gateway'))");

        DB::statement("ALTER TABLE student_fees ADD CONSTRAINT student_fees_amount_positive CHECK (total_amount > 0)");
        DB::statement("ALTER TABLE student_fees ADD CONSTRAINT student_fees_status_valid CHECK (status IN ('active','cancelled','waived'))");

        // The gateway accepts only 10.00 to 500000.00 BDT (from its documentation)
        DB::statement("ALTER TABLE payment_gateway_transactions ADD CONSTRAINT pg_txn_amount_range CHECK (amount BETWEEN 10.00 AND 500000.00)");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE payment_gateway_transactions DROP CONSTRAINT pg_txn_amount_range");
        DB::statement("ALTER TABLE student_fees DROP CONSTRAINT student_fees_status_valid");
        DB::statement("ALTER TABLE student_fees DROP CONSTRAINT student_fees_amount_positive");
        DB::statement("ALTER TABLE payments DROP CONSTRAINT payments_source_valid");
        DB::statement("ALTER TABLE payments DROP CONSTRAINT payments_status_valid");
        DB::statement("ALTER TABLE payments DROP CONSTRAINT payments_amount_positive");

        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['student_fee_id']);
            $table->foreign('student_fee_id')->references('id')->on('student_fees')->cascadeOnDelete();
        });
    }
};
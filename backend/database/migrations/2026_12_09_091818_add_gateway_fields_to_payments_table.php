<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // manual = a student submitted a transaction number, cash = recorded by an admin,
            // gateway = an online payment
            $table->string('source', 20)->default('manual')->after('method');

            // true for sandbox (test) payments, so they are never mistaken for real money
            $table->boolean('is_test')->default(false)->after('source');

            // Only open online sessions have an expiry
            $table->timestamp('expires_at')->nullable()->after('is_test');

            $table->index(['status', 'expires_at'], 'payments_status_expiry_idx');
            $table->index(['source', 'status'], 'payments_source_status_idx');
        });

        // Existing payments are kept. Cash stays cash, everything else was a manual record.
        DB::table('payments')->where('method', 'cash')->update(['source' => 'cash']);
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex('payments_status_expiry_idx');
            $table->dropIndex('payments_source_status_idx');
            $table->dropColumn(['source', 'is_test', 'expires_at']);
        });
    }
};
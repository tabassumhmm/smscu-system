<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('student_fees', function (Blueprint $table) {
            // A fee is never deleted. It can be cancelled or waived, with a reason.
            $table->string('status', 20)->default('active')->after('due_date');

            $table->boolean('allows_partial')->default(true)->after('status');

            // ONCE for a one-time fee, or YYYY-MM for a monthly fee
            $table->string('billing_period', 7)->default('ONCE')->after('allows_partial');

            $table->string('cancel_reason')->nullable()->after('billing_period');
            $table->foreignId('cancelled_by')->nullable()->after('cancel_reason')
                  ->constrained('users')->nullOnDelete();
            $table->timestamp('cancelled_at')->nullable()->after('cancelled_by');

            // The same fee cannot be assigned to the same student twice
            // (a short name, to stay under MySQL's 64-character limit)
            $table->unique(
                ['student_id', 'academic_session_id', 'fee_category', 'billing_period'],
                'fee_assignment_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::table('student_fees', function (Blueprint $table) {
            $table->dropUnique('fee_assignment_unique');
            $table->dropForeign(['cancelled_by']);
            $table->dropColumn([
                'status', 'allows_partial', 'billing_period',
                'cancel_reason', 'cancelled_by', 'cancelled_at',
            ]);
        });
    }
};
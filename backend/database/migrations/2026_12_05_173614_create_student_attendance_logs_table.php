<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One row for every change made to an attendance record: the update history
        Schema::create('student_attendance_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->date('date');

            $table->string('old_status')->nullable();    // empty = the first time it was recorded
            $table->string('new_status');
            $table->string('old_remarks')->nullable();
            $table->string('new_remarks')->nullable();

            // The logged-in teacher's user ID, taken from the token and never from the request
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('changed_at')->useCurrent();

            $table->index(['student_id', 'date'], 'att_log_student_date_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_attendance_logs');
    }
};

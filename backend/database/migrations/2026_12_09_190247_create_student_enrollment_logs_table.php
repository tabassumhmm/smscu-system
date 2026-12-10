<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // The enrollment history: one row for every enrollment and every later change
        Schema::create('student_enrollment_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('student_enrollment_id')->constrained('student_enrollments')->cascadeOnDelete();

            $table->string('action');   // enrolled / changed
            $table->json('changes');    // {"Class": ["Class Seven", "Class Nine"], "Roll number": [5, 1], ...}

            // The logged-in admin's user ID, taken from the token and never from the request
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('changed_at')->useCurrent();

            $table->index(['student_id', 'changed_at'], 'enr_log_student_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_enrollment_logs');
    }
};

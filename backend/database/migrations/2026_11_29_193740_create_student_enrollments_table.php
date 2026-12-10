<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_enrollments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('academic_session_id')->constrained('academic_sessions')->cascadeOnDelete();
            $table->foreignId('school_class_id')->constrained('school_classes')->cascadeOnDelete();
            $table->foreignId('section_id')->constrained('sections')->cascadeOnDelete();

            $table->unsignedSmallInteger('roll_number');
            $table->string('shift');                         // morning / day
            $table->string('group')->nullable();             // science / commerce / arts (higher classes)
            $table->string('status')->default('active');     // active / promoted / transferred
            $table->timestamps();

            // A student has only one enrollment per academic session
            $table->unique(['student_id', 'academic_session_id']);

            // Two students cannot share a roll number in the same section and session
            $table->unique(['academic_session_id', 'section_id', 'roll_number'], 'enrollment_unique_roll');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_enrollments');
    }
};

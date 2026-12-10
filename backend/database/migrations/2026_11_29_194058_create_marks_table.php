<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('marks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_id')->constrained('exams')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();

            $table->decimal('total_marks', 5, 2);
            $table->decimal('obtained_marks', 5, 2);
            $table->string('grade')->nullable();          // filled by staff / school rules
            $table->decimal('grade_point', 3, 2)->nullable();

            $table->boolean('is_sample')->default(false); // true = demonstration data
            $table->timestamps();

            // One mark per student, per exam, per subject
            $table->unique(['exam_id', 'student_id', 'subject_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('marks');
    }
};

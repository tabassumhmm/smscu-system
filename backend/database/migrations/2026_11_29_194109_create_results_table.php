<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_id')->constrained('exams')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();

            $table->decimal('total_marks', 6, 2);
            $table->decimal('obtained_marks', 6, 2);
            $table->decimal('gpa', 3, 2)->nullable();
            $table->string('grade')->nullable();
            $table->string('status');                     // passed / failed

            $table->boolean('is_sample')->default(false); // true = demonstration data
            $table->timestamps();

            // One overall result per student, per exam
            $table->unique(['exam_id', 'student_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('results');
    }
};

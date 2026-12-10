<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exam_routines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_id')->constrained('exams')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();

            $table->date('exam_date');
            $table->time('start_time');
            $table->time('end_time');
            $table->string('room_number')->nullable();

            $table->boolean('is_sample')->default(false);
            $table->timestamps();

            // A subject is examined only once per exam
            $table->unique(['exam_id', 'subject_id'], 'exam_routine_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exam_routines');
    }
};

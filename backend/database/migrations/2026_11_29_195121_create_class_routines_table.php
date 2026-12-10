<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('class_routines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('academic_session_id')->constrained('academic_sessions')->cascadeOnDelete();
            $table->foreignId('school_class_id')->constrained('school_classes')->cascadeOnDelete();
            $table->foreignId('section_id')->constrained('sections')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();

            $table->string('day_of_week');               // saturday, sunday, ...
            $table->time('start_time');
            $table->time('end_time');
            $table->string('teacher_name')->nullable();  // plain text until the Teacher module exists
            $table->string('room_number')->nullable();

            $table->boolean('is_sample')->default(false);
            $table->timestamps();

            $table->index(['section_id', 'day_of_week'], 'routine_section_day_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('class_routines');
    }
};

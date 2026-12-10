<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exams', function (Blueprint $table) {
            $table->id();
            $table->foreignId('academic_session_id')->constrained('academic_sessions')->cascadeOnDelete();
            $table->foreignId('school_class_id')->constrained('school_classes')->cascadeOnDelete();
            $table->string('name');                       // e.g. "Half Yearly Examination"
            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();

            // Students can only see results of published exams
            $table->boolean('is_published')->default(false);
            $table->timestamp('published_at')->nullable();

            $table->timestamps();

            $table->unique(['academic_session_id', 'school_class_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exams');
    }
};

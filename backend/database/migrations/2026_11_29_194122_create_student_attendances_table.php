<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_attendance', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->date('date');
            $table->string('status');                     // present / absent / late
            $table->string('remarks')->nullable();

            // Which staff member recorded it (filled in when staff modules exist)
            $table->foreignId('marked_by')->nullable()->constrained('users')->nullOnDelete();

            $table->boolean('is_sample')->default(false); // true = demonstration data
            $table->timestamps();

            // One attendance record per student per day
            $table->unique(['student_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_attendance');
    }
};

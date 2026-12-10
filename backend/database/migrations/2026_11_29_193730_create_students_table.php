<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('students', function (Blueprint $table) {
            $table->id();

            // The login account belonging to this student (one account per student)
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();

            // Human-readable ID, e.g. SMS-2026-0101
            $table->string('student_code')->unique();

            // Personal information
            $table->string('full_name');
            $table->string('full_name_bn')->nullable();     // name in Bangla (optional)
            $table->date('date_of_birth');
            $table->string('gender');                        // male / female / other
            $table->string('blood_group')->nullable();
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->text('present_address')->nullable();
            $table->text('permanent_address')->nullable();
            $table->string('photo_path')->nullable();        // file location, not the image itself

            // Admission and previous school
            $table->date('admission_date');
            $table->string('previous_school')->nullable();
            $table->string('previous_class')->nullable();
            $table->string('previous_result')->nullable();

            // Guardian / emergency contact (information only, no separate login)
            $table->string('guardian_name')->nullable();
            $table->string('guardian_relation')->nullable();
            $table->string('guardian_phone')->nullable();
            $table->string('emergency_contact_name')->nullable();
            $table->string('emergency_contact_phone')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('students');
    }
};

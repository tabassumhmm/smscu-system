<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Admission applications sent from the public website's admission form.
// The school office reviews them in the admin portal (Admissions).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admission_applications', function (Blueprint $table) {
            $table->id();

            // Shown to the applicant, e.g. SMSC202700001. Used with the guardian's mobile
            // to find the admit card again.
            $table->string('application_no', 20)->unique();
            $table->unsignedSmallInteger('admission_year');   // the year the student would start

            // Student
            $table->string('student_name', 100);
            $table->string('student_name_bn', 100)->nullable();
            $table->date('date_of_birth');
            $table->string('gender', 10);                       // Male, Female
            $table->string('religion', 20)->nullable();
            $table->string('blood_group', 3)->nullable();
            $table->string('class_name', 20);                   // Play ... Class 10, as on the website
            $table->string('shift', 10);                        // Boys, Girls
            $table->string('residence', 30);                    // Residential, Day (non-residential)
            $table->string('previous_school', 150)->nullable();

            // Photo on the PRIVATE disk (storage/app/private): children's photos are never public files
            $table->string('photo_path')->nullable();

            // Guardian
            $table->string('father_name', 100);
            $table->string('mother_name', 100);
            $table->string('guardian_phone', 11);
            $table->string('email', 150)->nullable();
            $table->string('address', 500);

            // Office review
            $table->string('status', 20)->default('pending');   // pending, accepted, waitlisted, rejected
            $table->text('admin_note')->nullable();             // internal, never shown to the applicant
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();

            $table->string('submitted_ip', 45)->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('class_name');
            $table->index('guardian_phone');
            $table->index('admission_year');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admission_applications');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Audit history of important administrative actions. Rows are only ever added, never edited or deleted.
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('activity_logs')) {
            return;
        }

        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete(); // who did it
            $table->string('action', 60)->index();             // e.g. user.role_changed
            $table->string('description', 255);                 // readable sentence
            $table->string('subject_type', 60)->nullable();     // e.g. User, AcademicSession
            $table->unsignedBigInteger('subject_id')->nullable();
            $table->string('subject_label', 150)->nullable();   // e.g. "ADM-2026-002 (Tarek)"
            $table->json('properties')->nullable();             // old / new values (never passwords)
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->useCurrent()->index();

            $table->index(['subject_type', 'subject_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_logs');
    }
};

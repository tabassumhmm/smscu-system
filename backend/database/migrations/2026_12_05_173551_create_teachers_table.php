<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('teachers', function (Blueprint $table) {
            $table->id();

            // The login account belonging to this teacher (one account per teacher)
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();

            // Human-readable ID, e.g. TCH-2026-001 (also used as the login ID)
            $table->string('teacher_code')->unique();

            $table->string('designation')->nullable();
            $table->string('department')->nullable();
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->string('photo_path')->nullable();   // file location, not the image itself

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('teachers');
    }
};

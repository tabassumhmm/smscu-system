<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// One row that holds the school's public information (name, logo, contact details).
// Managed only by the System Admin (super_admin).
return new class extends Migration
{
    public function up(): void
    {
        // Safety: never touch a table that already exists
        if (Schema::hasTable('school_settings')) {
            return;
        }

        Schema::create('school_settings', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('name_bn', 150)->nullable();
            $table->string('address', 255)->nullable();
            $table->string('address_bn', 255)->nullable();
            $table->string('contact_number', 100)->nullable();   // one or more numbers, separated by commas
            $table->string('email', 255)->nullable();
            $table->string('website_url', 255)->nullable();
            $table->text('description')->nullable();
            $table->string('logo_path', 255)->nullable();         // file on the "public" disk
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('school_settings');
    }
};

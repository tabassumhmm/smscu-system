<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Which role this account has (student, teacher, ...)
            $table->foreignId('role_id')->nullable()->after('id')
                  ->constrained('roles')->nullOnDelete();

            // The ID a person types to log in (e.g. a Student ID)
            $table->string('login_id')->nullable()->unique()->after('name');

            // Lets staff disable an account without deleting it
            $table->boolean('is_active')->default(true)->after('password');

            // Students may not have an email, so it becomes optional
            $table->string('email')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['role_id']);
            $table->dropColumn(['role_id', 'login_id', 'is_active']);
            $table->string('email')->nullable(false)->change();
        });
    }
};
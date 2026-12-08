<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('notices', function (Blueprint $table) {
            // Who the notice is for. Every existing notice becomes "everyone",
            // so nothing changes for the notices that are already there.
            $table->string('audience')->default('everyone')->after('body');

            // Optional: limit a class notice to one section of that class
            $table->foreignId('section_id')->nullable()->after('school_class_id')
                  ->constrained('sections')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('notices', function (Blueprint $table) {
            $table->dropForeign(['section_id']);
            $table->dropColumn(['section_id', 'audience']);
        });
    }
};
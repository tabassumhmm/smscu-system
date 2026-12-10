<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Order matters: later seeders depend on rows created by earlier ones.
        // TeacherSeeder runs after DemoDataSeeder because it links teachers to routine periods.
        $this->call([
            RoleSeeder::class,
            SchoolStructureSeeder::class,
            StudentSeeder::class,
            DemoDataSeeder::class,
            TeacherSeeder::class,
            AdminSeeder::class,
        ]);
    }
}

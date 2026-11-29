<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            'super_admin'       => 'Super Admin',
            'school_admin'      => 'School Admin',
            'principal'         => 'Principal',
            'teacher'           => 'Teacher',
            'accountant'        => 'Accountant',
            'admission_officer' => 'Admission Officer',
            'exam_controller'   => 'Examination Controller',
            'student'           => 'Student',
        ];

        foreach ($roles as $name => $displayName) {
            Role::updateOrCreate(['name' => $name], ['display_name' => $displayName]);
        }
    }
}
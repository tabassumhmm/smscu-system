<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

// Fictional demonstration account. It uses the existing 'school_admin' role.
class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $role = Role::where('name', 'school_admin')->firstOrFail();

        // updateOrCreate: running this twice never creates a duplicate account.
        // The 'hashed' cast in the User model stores the password securely.
        User::updateOrCreate(
            ['login_id' => 'ADM-2026-001'],
            [
                'role_id'   => $role->id,
                'name'      => 'Mr. Tarek Mahmud',
                'email'     => 'admin.demo@example.com',
                'password'  => 'Admin@2026',
                'is_active' => true,
            ]
        );
    }
}
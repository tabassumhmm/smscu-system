<?php

namespace App\Console\Commands;

use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

// The only way to make a System Admin (super_admin) account: from the server's terminal.
// Nobody can become one from the website or the portal.
//
//   php artisan smscu:create-super-admin SYS-2026-001 --name="System Administrator"
class CreateSuperAdmin extends Command
{
    protected $signature = 'smscu:create-super-admin
                            {login_id : The ID used to log in, e.g. SYS-2026-001}
                            {--name=System Administrator : Full name}
                            {--email= : Optional email}';

    protected $description = 'Create (or reset the password of) a System Admin account';

    public function handle(): int
    {
        $role = Role::where('name', 'super_admin')->first();
        if (! $role) {
            $this->error('The super_admin role does not exist. Run: php artisan db:seed --class=RoleSeeder');

            return self::FAILURE;
        }

        $loginId  = (string) $this->argument('login_id');
        $existing = User::where('login_id', $loginId)->first();

        if ($existing && ! $existing->hasRole('super_admin')) {
            $this->error("{$loginId} already belongs to a different kind of account.");

            return self::FAILURE;
        }

        // The password is typed in hidden, never passed on the command line
        $password = (string) $this->secret('Password (at least 8 characters, letters and numbers)');
        $confirm  = (string) $this->secret('Type the password again');

        $validator = Validator::make(
            ['password' => $password, 'password_confirmation' => $confirm, 'email' => $this->option('email')],
            [
                'password' => ['required', 'string', 'min:8', 'regex:/[A-Za-z]/', 'regex:/[0-9]/', 'confirmed'],
                'email'    => ['nullable', 'email'],
            ],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        $attributes = [
            'role_id'   => $role->id,
            'name'      => $this->option('name'),
            'password'  => $password,
            'is_active' => true,
        ];
        if ($this->option('email')) {
            $attributes['email'] = $this->option('email');
        }

        $user = User::updateOrCreate(['login_id' => $loginId], $attributes);

        // Recorded in the activity log (no password is ever logged)
        ActivityLog::record(
            null, 'system.super_admin',
            ($existing ? 'Reset the Super Admin account ' : 'Created the Super Admin account ') . $loginId . ' from the server terminal.',
            $user, $loginId . ' (' . $user->name . ')',
        );

        $this->info($existing ? "System Admin {$loginId} updated." : "System Admin {$loginId} created.");
        $this->line('Log in on the website login page. You will land on /system/dashboard.');

        return self::SUCCESS;
    }
}

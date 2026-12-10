<?php

namespace Tests\Feature;

use App\Models\AcademicSession;
use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use LogicException;
use Tests\TestCase;

// Integration tests for System Administration (super_admin only)
class SystemPortalTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role, array $extra = []): User
    {
        $roleModel = Role::firstOrCreate(['name' => $role], ['display_name' => ucwords(str_replace('_', ' ', $role))]);

        return User::create(array_merge([
            'role_id'   => $roleModel->id,
            'name'      => ucfirst($role) . ' ' . uniqid(),
            'login_id'  => strtoupper($role) . '-' . uniqid(),
            'password'  => 'Secret123',
            'is_active' => true,
        ], $extra));
    }

    public function test_only_super_admin_can_open_system_administration(): void
    {
        $this->getJson('/api/system/dashboard')->assertUnauthorized();

        foreach (['school_admin', 'teacher', 'student'] as $role) {
            Sanctum::actingAs($this->user($role));
            foreach (['dashboard', 'users', 'school', 'sessions', 'activity-logs'] as $page) {
                $this->getJson("/api/system/{$page}")->assertForbidden();
            }
        }

        Sanctum::actingAs($this->user('super_admin'));
        $this->getJson('/api/system/dashboard')
            ->assertOk()
            ->assertJsonStructure(['data' => ['accounts' => ['total', 'administrators', 'teachers', 'students', 'active', 'inactive'], 'session', 'recent_activities']]);
    }

    public function test_school_admin_cannot_make_themselves_super_admin(): void
    {
        Role::firstOrCreate(['name' => 'super_admin'], ['display_name' => 'Super Admin']);
        $admin = $this->user('school_admin');
        Sanctum::actingAs($admin);

        $this->patchJson("/api/system/users/{$admin->id}/role", ['role' => 'super_admin', 'current_password' => 'Secret123'])
            ->assertForbidden();
        $this->assertSame('school_admin', $admin->fresh()->role->name);
    }

    public function test_create_school_admin_hashes_password_logs_it_and_blocks_duplicates(): void
    {
        Role::firstOrCreate(['name' => 'school_admin'], ['display_name' => 'School Admin']);
        Sanctum::actingAs($this->user('super_admin'));

        $response = $this->postJson('/api/system/users', ['name' => 'Tarek Mahmud', 'email' => 'tarek@example.com'])
            ->assertCreated()->assertJsonPath('data.role', 'school_admin');

        $user     = User::where('login_id', $response->json('credentials.login_id'))->first();
        $password = $response->json('credentials.password');
        $this->assertNotSame($password, $user->password);          // stored hashed, never plain
        $this->assertTrue(Hash::check($password, $user->password));
        $this->assertDatabaseHas('activity_logs', ['action' => 'admin.created', 'subject_id' => $user->id]);

        // Same name again, or the same email: refused
        $this->postJson('/api/system/users', ['name' => 'tarek mahmud'])->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->postJson('/api/system/users', ['name' => 'Someone Else', 'email' => 'tarek@example.com'])->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_role_change_needs_password_and_protects_the_last_super_admin(): void
    {
        $me    = $this->user('super_admin');
        $admin = $this->user('school_admin');
        $teacher = $this->user('teacher');
        Sanctum::actingAs($me);

        // Wrong password
        $this->patchJson("/api/system/users/{$admin->id}/role", ['role' => 'super_admin', 'current_password' => 'wrong'])
            ->assertUnprocessable()->assertJsonValidationErrors('current_password');

        // Teachers and students keep their role
        $this->patchJson("/api/system/users/{$teacher->id}/role", ['role' => 'school_admin', 'current_password' => 'Secret123'])
            ->assertUnprocessable()->assertJsonValidationErrors('role');

        // Promote, then demote again
        $this->patchJson("/api/system/users/{$admin->id}/role", ['role' => 'super_admin', 'current_password' => 'Secret123'])->assertOk();
        $this->assertSame('super_admin', $admin->fresh()->role->name);
        $this->patchJson("/api/system/users/{$admin->id}/role", ['role' => 'school_admin', 'current_password' => 'Secret123'])->assertOk();
        $this->assertDatabaseHas('activity_logs', ['action' => 'user.role_changed', 'subject_id' => $admin->id]);

        // Nobody can change their own role or deactivate themselves (I am now the last active Super Admin)
        $this->patchJson("/api/system/users/{$me->id}/role", ['role' => 'school_admin', 'current_password' => 'Secret123'])->assertUnprocessable();
        $this->patchJson("/api/system/users/{$me->id}/status", ['is_active' => false])->assertUnprocessable();
        $this->assertTrue($me->fresh()->is_active);
    }

    public function test_another_super_admin_can_be_deactivated_while_one_stays_active(): void
    {
        $me    = $this->user('super_admin');
        $other = $this->user('super_admin');
        Sanctum::actingAs($me);

        // The list marks me as the last active Super Admin once the other one is gone
        $this->patchJson("/api/system/users/{$other->id}/status", ['is_active' => false])->assertOk();
        $this->assertDatabaseHas('activity_logs', ['action' => 'user.deactivated', 'subject_id' => $other->id]);

        $mine = collect($this->getJson('/api/system/users?role=super_admin')->json('data.users'))->firstWhere('id', $me->id);
        $this->assertTrue($mine['is_last_super_admin']);
        $this->assertFalse($mine['can_toggle']);
    }

    public function test_password_reset_needs_password_and_never_logs_the_new_password(): void
    {
        $teacher = $this->user('teacher');
        Sanctum::actingAs($this->user('super_admin'));

        $this->postJson("/api/system/users/{$teacher->id}/reset-password", ['current_password' => 'wrong'])->assertUnprocessable();

        $new = $this->postJson("/api/system/users/{$teacher->id}/reset-password", ['current_password' => 'Secret123'])
            ->assertOk()->json('credentials.password');

        $this->assertTrue(Hash::check($new, $teacher->fresh()->password));
        $log = ActivityLog::where('action', 'user.password_reset')->firstOrFail();
        $this->assertStringNotContainsString($new, json_encode($log->toArray()));
    }

    public function test_school_information_and_logo_upload(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->user('super_admin'));

        $this->putJson('/api/system/school', [
            'name' => 'Shahid Model School & College', 'address' => 'Kamarpara, Turag, Dhaka',
            'contact_number' => '01309-136253', 'email' => 'office@example.com', 'website_url' => 'https://example.com',
        ])->assertOk();
        $this->getJson('/api/school-info')->assertOk()->assertJsonPath('data.email', 'office@example.com');

        // Bad input is refused
        $this->putJson('/api/system/school', ['name' => '', 'address' => 'x', 'contact_number' => 'call me'])
            ->assertUnprocessable()->assertJsonValidationErrors(['name', 'contact_number']);
        $this->postJson('/api/system/school/logo', ['logo' => UploadedFile::fake()->create('logo.svg', 10, 'image/svg+xml')])
            ->assertUnprocessable()->assertJsonValidationErrors('logo');

        $this->postJson('/api/system/school/logo', ['logo' => UploadedFile::fake()->image('logo.png', 300, 300)])->assertOk();
        $this->assertNotNull($this->getJson('/api/school-info')->json('data.logo_url'));
        $this->assertDatabaseHas('activity_logs', ['action' => 'school.logo_updated']);
    }

    public function test_only_one_current_session_and_no_records_are_deleted(): void
    {
        Sanctum::actingAs($this->user('super_admin'));
        $old = AcademicSession::create(['name' => '2026', 'start_date' => '2026-01-01', 'end_date' => '2026-12-31', 'is_current' => true]);

        $new = $this->postJson('/api/system/sessions', ['name' => '2027', 'start_date' => '2027-01-01', 'end_date' => '2027-12-31'])
            ->assertCreated()->assertJsonPath('data.is_current', false)->json('data');

        // Overlapping dates are refused
        $this->postJson('/api/system/sessions', ['name' => '2028', 'start_date' => '2027-06-01', 'end_date' => '2028-05-31'])
            ->assertUnprocessable()->assertJsonValidationErrors('start_date');

        $this->patchJson("/api/system/sessions/{$new['id']}/current")->assertOk();

        $this->assertSame(1, AcademicSession::where('is_current', true)->count());
        $this->assertTrue(AcademicSession::find($new['id'])->is_current);
        $this->assertFalse($old->fresh()->is_current);           // the old session is kept, only no longer current
        $this->assertDatabaseHas('activity_logs', ['action' => 'session.current_changed']);
    }

    public function test_activity_logs_are_read_only(): void
    {
        $log = ActivityLog::create(['action' => 'school.updated', 'description' => 'Test entry']);

        Sanctum::actingAs($this->user('super_admin'));
        $this->getJson('/api/system/activity-logs')->assertOk()->assertJsonPath('data.meta.total', 1);
        // There is no route to delete or edit a log
        $this->assertContains($this->deleteJson("/api/system/activity-logs/{$log->id}")->status(), [404, 405]);
        $this->assertContains($this->putJson("/api/system/activity-logs/{$log->id}", ['description' => 'x'])->status(), [404, 405]);

        $this->expectException(LogicException::class);
        $log->update(['description' => 'Changed']);
    }
}

<?php

namespace Tests\Feature;

use App\Models\AdmissionApplication;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

// Run with:  php artisan test --filter=AdmissionTest
class AdmissionTest extends TestCase
{
    use RefreshDatabase;

    private function form(array $override = []): array
    {
        return array_merge([
            'student_name'   => 'Rahim Uddin',
            'date_of_birth'  => now()->subYears(10)->toDateString(),
            'gender'         => 'Male',
            'class_name'     => 'Class 5',
            'shift'          => 'Boys',
            'residence'      => 'Residential',
            'father_name'    => 'Karim Uddin',
            'mother_name'    => 'Amena Begum',
            'guardian_phone' => '01712345678',
            'address'        => 'House 1, Road 2, Uttara, Dhaka',
            'agree'          => '1',
        ], $override);
    }

    private function user(string $role): User
    {
        $roleModel = Role::firstOrCreate(['name' => $role], ['display_name' => ucfirst($role)]);

        return User::create([
            'role_id'   => $roleModel->id,
            'name'      => ucfirst($role) . ' User',
            'login_id'  => strtoupper($role) . '-' . random_int(1000, 9999),
            'password'  => 'secret-password',
            'is_active' => true,
        ]);
    }

    public function test_the_website_form_saves_an_application_in_the_database(): void
    {
        Storage::fake('local');

        $response = $this->post('/api/admissions', $this->form([
            'photo' => UploadedFile::fake()->image('child.jpg', 300, 300),
        ]), ['Accept' => 'application/json']);

        $response->assertCreated()->assertJsonPath('data.student_name', 'Rahim Uddin');
        $no = $response->json('data.application_no');
        $this->assertMatchesRegularExpression('/^SMSC\d{9}$/', $no);

        $saved = AdmissionApplication::where('application_no', $no)->firstOrFail();
        $this->assertSame('pending', $saved->status);
        Storage::disk('local')->assertExists($saved->photo_path);
    }

    public function test_invalid_forms_are_refused_with_field_messages(): void
    {
        $this->postJson('/api/admissions', $this->form(['guardian_phone' => '12345', 'class_name' => 'Class 99']))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['guardian_phone', 'class_name']);

        $this->postJson('/api/admissions', $this->form(['website' => 'http://spam']))
            ->assertStatus(422);

        $this->assertSame(0, AdmissionApplication::count());
    }

    public function test_the_same_child_cannot_be_sent_twice(): void
    {
        $this->postJson('/api/admissions', $this->form())->assertCreated();
        $this->postJson('/api/admissions', $this->form())->assertStatus(422)->assertJsonValidationErrors('student_name');
        $this->assertSame(1, AdmissionApplication::count());
    }

    public function test_the_admit_card_needs_the_right_mobile_number(): void
    {
        $no = $this->postJson('/api/admissions', $this->form())->json('data.application_no');

        $this->postJson('/api/admissions/lookup', ['application_no' => $no, 'guardian_phone' => '01800000000'])
            ->assertNotFound();

        $this->postJson('/api/admissions/lookup', ['application_no' => strtolower($no), 'guardian_phone' => '০১৭১২৩৪৫৬৭৮'])
            ->assertOk()
            ->assertJsonPath('data.application_no', $no)
            ->assertJsonMissingPath('data.admin_note');
    }

    public function test_admins_see_and_decide_on_applications(): void
    {
        $id = AdmissionApplication::where(
            'application_no', $this->postJson('/api/admissions', $this->form())->json('data.application_no')
        )->value('id');

        Sanctum::actingAs($this->user('school_admin'));

        $this->getJson('/api/admin/admissions')
            ->assertOk()
            ->assertJsonPath('data.meta.total', 1)
            ->assertJsonPath('data.counts.pending', 1);

        $this->patchJson("/api/admin/admissions/{$id}/status", ['status' => 'accepted', 'admin_note' => 'Test passed'])
            ->assertOk()
            ->assertJsonPath('data.status', 'accepted')
            ->assertJsonPath('data.admin_note', 'Test passed');

        $this->getJson('/api/admin/admissions?status=accepted')->assertJsonPath('data.meta.total', 1);
    }

    public function test_students_teachers_and_visitors_cannot_open_the_admin_list(): void
    {
        $this->getJson('/api/admin/admissions')->assertUnauthorized();

        Sanctum::actingAs($this->user('student'));
        $this->getJson('/api/admin/admissions')->assertForbidden();

        Sanctum::actingAs($this->user('teacher'));
        $this->getJson('/api/admin/admissions')->assertForbidden();
    }
}

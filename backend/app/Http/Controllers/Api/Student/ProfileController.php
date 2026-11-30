<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\UpdateProfileRequest;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->payload($this->currentStudent($request))]);
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $student = $this->currentStudent($request);

        // validated() contains ONLY the four permitted fields, nothing else
        $student->update($request->validated());

        return response()->json([
            'message' => 'Profile updated successfully.',
            'data'    => $this->payload($this->currentStudent($request)),
        ]);
    }

    // The student is found from the login token, never from the URL or request body.
    private function currentStudent(Request $request): Student
    {
        return $request->user()
            ->student()
            ->with(['currentEnrollment.schoolClass', 'currentEnrollment.section', 'currentEnrollment.academicSession'])
            ->firstOrFail();
    }

    private function payload(Student $s): array
    {
        $e = $s->currentEnrollment;

        return [
            'personal' => [
                'student_code'      => $s->student_code,
                'full_name'         => $s->full_name,
                'full_name_bn'      => $s->full_name_bn,
                'date_of_birth'     => $s->date_of_birth->toDateString(),
                'gender'            => $s->gender,
                'blood_group'       => $s->blood_group,
                'phone'             => $s->phone,
                'email'             => $s->email,
                'present_address'   => $s->present_address,
                'permanent_address' => $s->permanent_address,
                'photo_url'         => $s->photo_path ? asset('storage/' . $s->photo_path) : null,
            ],
            'academic' => [
                'session'         => $e?->academicSession?->name,
                'class'           => $e?->schoolClass?->name,
                'section'         => $e?->section?->name,
                'roll_number'     => $e?->roll_number,
                'shift'           => $e?->shift,
                'group'           => $e?->group,
                'admission_date'  => $s->admission_date->toDateString(),
                'previous_school' => $s->previous_school,
                'previous_class'  => $s->previous_class,
                'previous_result' => $s->previous_result,
            ],
            'guardian' => [
                'guardian_name'           => $s->guardian_name,
                'guardian_relation'       => $s->guardian_relation,
                'guardian_phone'          => $s->guardian_phone,
                'emergency_contact_name'  => $s->emergency_contact_name,
                'emergency_contact_phone' => $s->emergency_contact_phone,
            ],
            // Tells the frontend which fields to show as editable
            'editable_fields' => ['phone', 'email', 'present_address', 'permanent_address'],
        ];
    }
}
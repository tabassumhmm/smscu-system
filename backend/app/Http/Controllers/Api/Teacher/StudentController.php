<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Models\StudentEnrollment;
use App\Services\TeacherAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q'          => ['nullable', 'string', 'max:100'],
            'section_id' => ['nullable', 'integer'],
        ]);

        $access = new TeacherAccess($request->user());

        // Start from the students this teacher is allowed to see
        $query = $access->enrollments()
            ->with(['student', 'schoolClass', 'section', 'academicSession']);

        // The filter can only NARROW the list. A section outside the teacher's
        // assignments simply returns nothing.
        if (! empty($data['section_id'])) {
            $query->where('section_id', $data['section_id']);
        }

        // Search by name (English or Bangla) or Student ID.
        // Escape % and _ so that typing them does not match everything.
        if (! empty($data['q'])) {
            $like = '%' . addcslashes($data['q'], '%_\\') . '%';

            $query->whereHas('student', fn ($s) => $s->where(fn ($w) => $w
                ->where('full_name', 'like', $like)
                ->orWhere('full_name_bn', 'like', $like)
                ->orWhere('student_code', 'like', $like)));
        }

        $students = $query->get()
            ->sortBy(fn ($e) => sprintf(
                '%03d-%s-%05d', $e->schoolClass->display_order, $e->section->name, $e->roll_number
            ))
            ->values()
            ->map(fn ($e) => $this->payload($e));

        return response()->json(['data' => ['students' => $students]]);
    }

    public function show(Request $request, string $code): JsonResponse
    {
        $access = new TeacherAccess($request->user());

        // Looked up only among the students this teacher may see
        $enrollment = $access->enrollments()
            ->whereHas('student', fn ($q) => $q->where('student_code', $code))
            ->with(['student', 'schoolClass', 'section', 'academicSession'])
            ->first();

        // Same answer for "no such student" and "not your student", so nothing leaks
        abort_unless($enrollment, 404, 'Student not found.');

        return response()->json(['data' => $this->payload($enrollment)]);
    }

    // ONLY the fields teachers are allowed to see. Home addresses, fees,
    // examination results, date of birth and the student's own phone and
    // email are not here, so they can never leave the server.
    private function payload(StudentEnrollment $e): array
    {
        $s = $e->student;

        return [
            'student_code'   => $s->student_code,
            'full_name'      => $s->full_name,
            'full_name_bn'   => $s->full_name_bn,
            'photo_url'      => $s->photo_path ? '/storage/' . $s->photo_path : null,
            'gender'         => $s->gender,
            'blood_group'    => $s->blood_group,
            'guardian_phone' => $s->guardian_phone,
            'class'          => $e->schoolClass->name,
            'section'        => $e->section->name,
            'session'        => $e->academicSession->name,
            'roll_number'    => $e->roll_number,
            'shift'          => $e->shift,
            'group'          => $e->group,
        ];
    }
}
<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Services\TeacherAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->payload($request)]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        // ONLY these three fields can ever be changed by a teacher.
        // Name, teacher ID, designation, department, role and assignments are not here.
        $data = $request->validate([
            'phone' => [
                'sometimes', 'nullable', 'string',
                // Bangladeshi mobile: 01XXXXXXXXX, optionally with +88 or 88 in front
                'regex:/^(?:\+?88)?01[3-9]\d{8}$/',
            ],
            'email' => [
                'sometimes', 'nullable', 'email', 'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'address' => ['sometimes', 'nullable', 'string', 'max:500'],
        ], [
            'phone.regex'  => 'Enter a valid Bangladeshi mobile number, for example 01712345678.',
            'email.email'  => 'Enter a valid email address.',
            'email.unique' => 'This email address is already used by another account.',
        ]);

        $access = new TeacherAccess($user);

        // validated() contains only the permitted fields. The email is kept in two
        // places (teachers and users), so both are saved together or not at all.
        DB::transaction(function () use ($data, $user, $access) {
            $access->teacher->update($data);

            if (array_key_exists('email', $data)) {
                $user->update(['email' => $data['email']]);
            }
        });

        return response()->json([
            'message' => 'Profile updated successfully.',
            'data'    => $this->payload($request),
        ]);
    }

    private function payload(Request $request): array
    {
        $user        = $request->user();
        $access      = new TeacherAccess($user);   // always built from the authenticated user
        $teacher     = $access->teacher;
        $assignments = $access->assignments();

        // One row per class + section, with the subjects taught there
        $classes = $assignments
            ->sortBy(fn ($a) => sprintf('%03d-%s', $a->schoolClass->display_order, $a->section->name))
            ->groupBy(fn ($a) => $a->academic_session_id . '-' . $a->school_class_id . '-' . $a->section_id)
            ->map(function ($group) {
                $first = $group->first();

                return [
                    'class'    => $first->schoolClass->name,
                    'section'  => $first->section->name,
                    'session'  => $first->academicSession->name,
                    'subjects' => $group->pluck('subject.name')->values(),
                ];
            })
            ->values();

        return [
            'personal' => [
                'name'         => $user->name,
                'teacher_code' => $teacher->teacher_code,
                'designation'  => $teacher->designation,
                'department'   => $teacher->department,
                'phone'        => $teacher->phone,
                'email'        => $teacher->email,
                'address'      => $teacher->address,
                'photo_url'    => $teacher->photo_path ? '/storage/' . $teacher->photo_path : null,
            ],
            'subjects'        => $assignments->pluck('subject.name')->unique()->sort()->values(),
            'classes'         => $classes,
            // Tells the frontend which fields to show as editable
            'editable_fields' => ['phone', 'email', 'address'],
        ];
    }
}
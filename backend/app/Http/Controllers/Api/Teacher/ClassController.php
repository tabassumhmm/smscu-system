<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Services\TeacherAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClassController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // The teacher is found from the authenticated user, never from the request
        $access = new TeacherAccess($request->user());

        // One row per assignment: class + section + subject
        $classes = $access->assignments()
            ->sortBy(fn ($a) => sprintf(
                '%03d-%s-%s', $a->schoolClass->display_order, $a->section->name, $a->subject->name
            ))
            ->map(fn ($a) => [
                'section_id'    => $a->section_id,
                'class'         => $a->schoolClass->name,
                'section'       => $a->section->name,
                'session'       => $a->academicSession->name,
                'subject'       => $a->subject->name,
                'student_count' => $access->sectionStudentCount(
                    $a->academic_session_id, $a->school_class_id, $a->section_id
                ),
            ])
            ->values();

        return response()->json(['data' => ['classes' => $classes]]);
    }
}
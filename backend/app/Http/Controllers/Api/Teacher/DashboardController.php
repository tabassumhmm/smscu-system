<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Models\ClassRoutine;
use App\Models\Notice;
use App\Services\TeacherAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // Everything starts from the authenticated user, never from the request
        $access      = new TeacherAccess($request->user());
        $teacher     = $access->teacher;
        $assignments = $access->assignments();

        // One row per class + section, with the subjects the teacher teaches there
        $classes = $assignments
            ->sortBy(fn ($a) => sprintf('%03d-%s', $a->schoolClass->display_order, $a->section->name))
            ->groupBy(fn ($a) => $a->academic_session_id . '-' . $a->school_class_id . '-' . $a->section_id)
            ->map(function ($group) use ($access) {
                $first = $group->first();

                return [
                    'class'         => $first->schoolClass->name,
                    'section'       => $first->section->name,
                    'session'       => $first->academicSession->name,
                    'subjects'      => $group->pluck('subject.name')->values(),
                    'student_count' => $access->sectionStudentCount(
                        $first->academic_session_id, $first->school_class_id, $first->section_id
                    ),
                ];
            })
            ->values();

        $subjectNames = $assignments->pluck('subject.name')->unique()->sort()->values();

        // Today's classes, linked to this teacher by relationship (teacher_id)
        $now   = now();
        $today = strtolower($now->englishDayOfWeek);

        $periods = ClassRoutine::with(['subject', 'schoolClass', 'section'])
            ->where('teacher_id', $teacher->id)
            ->where('day_of_week', $today)
            ->orderBy('start_time')
            ->get()
            ->map(fn ($r) => [
                'start_time'  => substr($r->start_time, 0, 5),
                'end_time'    => substr($r->end_time, 0, 5),
                'subject'     => $r->subject->name,
                'class'       => $r->schoolClass->name,
                'section'     => $r->section->name,
                'room_number' => $r->room_number,
            ])->values();

        // Published notices: general ones, plus ones for the teacher's own classes
        $classIds   = $assignments->pluck('school_class_id')->unique()->all();
        $sessionIds = $assignments->pluck('academic_session_id')->unique()->all();

        $notices = Notice::published()
            ->where(fn ($q) => $q->whereNull('school_class_id')->orWhereIn('school_class_id', $classIds))
            ->where(fn ($q) => $q->whereNull('academic_session_id')->orWhereIn('academic_session_id', $sessionIds))
            ->with('schoolClass')
            ->orderByDesc('published_at')
            ->limit(3)
            ->get();

        return response()->json([
            'data' => [
                'teacher' => [
                    'name'         => $request->user()->name,
                    'teacher_code' => $teacher->teacher_code,
                    'designation'  => $teacher->designation,
                    'department'   => $teacher->department,
                ],
                'summary' => [
                    'class_count'   => $classes->count(),
                    'subjects'      => $subjectNames,
                    'student_count' => $access->studentCount(),
                ],
                'classes' => $classes,
                'today'   => [
                    'day'     => $today,
                    'date'    => $now->toDateString(),
                    'periods' => $periods,
                ],
                'notices' => $notices->map(fn ($n) => [
                    'id'           => $n->id,
                    'title'        => $n->title,
                    'audience'     => $n->schoolClass?->name ?? 'All',
                    'published_on' => $n->published_at?->toDateString(),
                ])->values(),
                'includes_sample_data' => $notices->contains('is_sample', true),
            ],
        ]);
    }
}
<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Models\ClassRoutine;
use App\Services\TeacherAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoutineController extends Controller
{
    private const DAYS = [
        'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
    ];

    public function index(Request $request): JsonResponse
    {
        // The teacher is found from the authenticated user, never from the request
        $access = new TeacherAccess($request->user());

        // The teacher's assignments in the CURRENT session
        $current = $access->assignments()->filter(fn ($a) => $a->academicSession->is_current);

        $sessionIds = $current->pluck('academic_session_id')->unique()->all();

        // class + section + subject combinations this teacher is assigned to
        $assigned = $current
            ->map(fn ($a) => $a->school_class_id . '-' . $a->section_id . '-' . $a->subject_id)
            ->flip();

        // Linked to this teacher by relationship (teacher_id), not by the teacher_name text,
        // AND matching one of the teacher's assignments
        $periods = ClassRoutine::with(['subject', 'schoolClass', 'section'])
            ->where('teacher_id', $access->teacher->id)
            ->whereIn('academic_session_id', $sessionIds)
            ->orderBy('start_time')
            ->get()
            ->filter(fn ($r) => $assigned->has(
                $r->school_class_id . '-' . $r->section_id . '-' . $r->subject_id
            ));

        $byDay = $periods->groupBy('day_of_week');

        $days = collect(self::DAYS)->map(fn ($day) => [
            'day'     => $day,
            'periods' => ($byDay->get($day) ?? collect())
                ->sortBy('start_time')
                ->map(fn ($r) => [
                    'start_time'  => substr($r->start_time, 0, 5),
                    'end_time'    => substr($r->end_time, 0, 5),
                    'subject'     => $r->subject->name,
                    'class'       => $r->schoolClass->name,
                    'section'     => $r->section->name,
                    'room_number' => $r->room_number,
                ])->values(),
        ])->values();

        return response()->json([
            'data' => [
                'today'                => strtolower(now()->englishDayOfWeek),
                'total_periods'        => $periods->count(),
                'days'                 => $days,
                'includes_sample_data' => $periods->contains('is_sample', true),
            ],
        ]);
    }
}
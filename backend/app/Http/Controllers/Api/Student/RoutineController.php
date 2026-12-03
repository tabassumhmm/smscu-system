<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\ClassRoutine;
use App\Models\ExamRoutine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoutineController extends Controller
{
    // Order in which days are shown
    private const DAY_ORDER = [
        'sunday' => 1, 'monday' => 2, 'tuesday' => 3, 'wednesday' => 4,
        'thursday' => 5, 'friday' => 6, 'saturday' => 7,
    ];

    public function classRoutine(Request $request): JsonResponse
    {
        $enrollment = $this->currentEnrollment($request);

        // Only this student's own class, section and session
        $routines = ClassRoutine::with('subject')
            ->where('academic_session_id', $enrollment->academic_session_id)
            ->where('school_class_id', $enrollment->school_class_id)
            ->where('section_id', $enrollment->section_id)
            ->orderBy('start_time')
            ->get();

        $days = $routines->groupBy('day_of_week')
            ->sortBy(fn ($items, $day) => self::DAY_ORDER[$day] ?? 99)
            ->map(fn ($items, $day) => [
                'day'     => $day,
                'periods' => $items->map(fn ($r) => [
                    'start_time'   => substr($r->start_time, 0, 5),
                    'end_time'     => substr($r->end_time, 0, 5),
                    'subject'      => $r->subject->name,
                    'subject_bn'   => $r->subject->name_bn,
                    'teacher_name' => $r->teacher_name,
                    'room_number'  => $r->room_number,
                ])->values(),
            ])
            ->values();

        return response()->json([
            'data' => [
                'class'                => $enrollment->schoolClass->name,
                'section'              => $enrollment->section->name,
                'session'              => $enrollment->academicSession->name,
                'days'                 => $days,
                'includes_sample_data' => $routines->contains('is_sample', true),
            ],
        ]);
    }

    public function examRoutine(Request $request): JsonResponse
    {
        $enrollment = $this->currentEnrollment($request);

        // Schedules for exams of this student's class and session.
        // (is_published is about RESULTS, so it does not hide an upcoming exam's schedule.)
        $routines = ExamRoutine::with(['exam', 'subject'])
            ->whereHas('exam', fn ($q) => $q
                ->where('school_class_id', $enrollment->school_class_id)
                ->where('academic_session_id', $enrollment->academic_session_id))
            ->orderBy('exam_date')
            ->orderBy('start_time')
            ->get();

        $exams = $routines->groupBy('exam_id')->map(function ($items) {
            $exam = $items->first()->exam;

            return [
                'exam_id'    => $exam->id,
                'exam_name'  => $exam->name,
                'start_date' => $exam->start_date?->toDateString(),
                'end_date'   => $exam->end_date?->toDateString(),
                'entries'    => $items->map(fn ($r) => [
                    'date'        => $r->exam_date->toDateString(),
                    'start_time'  => substr($r->start_time, 0, 5),
                    'end_time'    => substr($r->end_time, 0, 5),
                    'subject'     => $r->subject->name,
                    'subject_bn'  => $r->subject->name_bn,
                    'room_number' => $r->room_number,
                ])->values(),
            ];
        })->values();

        return response()->json([
            'data' => [
                'class'                => $enrollment->schoolClass->name,
                'session'              => $enrollment->academicSession->name,
                'exams'                => $exams,
                'includes_sample_data' => $routines->contains('is_sample', true),
            ],
        ]);
    }

    // The student's most recent enrollment, found from the login token
    private function currentEnrollment(Request $request)
    {
        return $request->user()
            ->student()->firstOrFail()
            ->enrollments()
            ->with(['schoolClass', 'section', 'academicSession'])
            ->orderByDesc('academic_session_id')
            ->firstOrFail();
    }
}
<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ResultController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // The student is found from the login token, never from the URL
        $student = $request->user()->student()->firstOrFail();

        // Only PUBLISHED exams. This filter is the rule; React cannot bypass it.
        $results = $student->results()
            ->whereHas('exam', fn ($q) => $q->published())
            ->with('exam.academicSession')
            ->get()
            ->sortByDesc(fn ($r) => $r->exam->start_date?->timestamp ?? 0)
            ->values();

        $marksByExam = $student->marks()
            ->whereHas('exam', fn ($q) => $q->published())
            ->with('subject')
            ->orderBy('subject_id')
            ->get()
            ->groupBy('exam_id');

        $exams = $results->map(function ($result) use ($marksByExam) {
            $marks = $marksByExam->get($result->exam_id, collect());

            return [
                'exam_id'      => $result->exam_id,
                'exam_name'    => $result->exam->name,
                'session'      => $result->exam->academicSession?->name,
                'published_on' => $result->exam->published_at?->toDateString(),
                'is_sample'    => $result->is_sample,
                'result'       => [
                    'total_marks'    => (float) $result->total_marks,
                    'obtained_marks' => (float) $result->obtained_marks,
                    'gpa'            => $result->gpa === null ? null : (float) $result->gpa,
                    'grade'          => $result->grade,
                    'status'         => $result->status,
                ],
                'subjects' => $marks->map(fn ($m) => [
                    'subject'        => $m->subject->name,
                    'subject_bn'     => $m->subject->name_bn,
                    'total_marks'    => (float) $m->total_marks,
                    'obtained_marks' => (float) $m->obtained_marks,
                    'grade'          => $m->grade,
                    'grade_point'    => $m->grade_point === null ? null : (float) $m->grade_point,
                ])->values(),
            ];
        })->values();

        return response()->json([
            'data' => [
                'exams'                => $exams,
                'includes_sample_data' => $exams->contains('is_sample', true),
            ],
        ]);
    }
}
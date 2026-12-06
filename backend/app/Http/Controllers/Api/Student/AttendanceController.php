<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // The student is found from the login token, never from the URL
        $student = $request->user()->student()->firstOrFail();

        $records = $student->attendance()
            ->orderByDesc('date')
            ->get(['date', 'status', 'remarks', 'is_sample', 'marked_by']);

        $total   = $records->count();
        $present = $records->where('status', 'present')->count();
        $absent  = $records->where('status', 'absent')->count();
        $late    = $records->where('status', 'late')->count();

        return response()->json([
            'data' => [
                'summary' => [
                    'total_days'   => $total,
                    'present_days' => $present,
                    'absent_days'  => $absent,
                    'late_days'    => $late,
                    // Rule: late counts as attended. Confirm with the school.
                    'percentage'   => $total > 0 ? round(($present + $late) / $total * 100, 1) : null,
                ],
                'records' => $records->map(fn ($r) => [
                    'date'      => $r->date->toDateString(),
                    'status'    => $r->status,
                    'remarks'   => $r->remarks,
                    'is_sample' => $r->is_sample,
                    // sample = demonstration data, teacher = recorded by a teacher, school = other
                    'source'    => $r->is_sample ? 'sample' : ($r->marked_by ? 'teacher' : 'school'),
                ])->values(),
                'includes_sample_data' => $records->contains('is_sample', true),
            ],
        ]);
    }
}
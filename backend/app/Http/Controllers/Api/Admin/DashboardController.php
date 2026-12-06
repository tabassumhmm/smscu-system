<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicSession;
use App\Models\Notice;
use App\Models\SchoolClass;
use App\Models\Section;
use App\Models\Student;
use App\Models\StudentAttendance;
use App\Models\StudentEnrollment;
use App\Models\Teacher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $today   = today();
        $session = AcademicSession::where('is_current', true)->first();

        // Today's attendance, counted by status
        $byStatus = StudentAttendance::where('date', $today->toDateString())
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $present = (int) $byStatus->get('present', 0);
        $absent  = (int) $byStatus->get('absent', 0);
        $late    = (int) $byStatus->get('late', 0);

        // How many active students should have attendance today
        $expected = StudentEnrollment::where('status', 'active')
            ->when($session, fn ($q) => $q->where('academic_session_id', $session->id))
            ->distinct()
            ->count('student_id');

        $recentStudents = Student::with(['currentEnrollment.schoolClass', 'currentEnrollment.section'])
            ->orderByDesc('created_at')->orderByDesc('id')
            ->limit(5)->get()
            ->map(fn ($s) => [
                'student_code' => $s->student_code,
                'full_name'    => $s->full_name,
                'photo_url'    => $s->photo_path ? '/storage/' . $s->photo_path : null,
                'class'        => $s->currentEnrollment?->schoolClass?->name,
                'section'      => $s->currentEnrollment?->section?->name,
                'registered'   => $s->created_at?->toDateString(),
            ])->values();

        $recentTeachers = Teacher::with('user')
            ->orderByDesc('created_at')->orderByDesc('id')
            ->limit(5)->get()
            ->map(fn ($t) => [
                'teacher_code' => $t->teacher_code,
                'name'         => $t->user->name,
                'photo_url'    => $t->photo_path ? '/storage/' . $t->photo_path : null,
                'designation'  => $t->designation,
                'department'   => $t->department,
                'added'        => $t->created_at?->toDateString(),
            ])->values();

        // Admins see drafts too, so the status is part of the answer
        $recentNotices = Notice::with('schoolClass')
            ->orderByDesc('created_at')->orderByDesc('id')
            ->limit(5)->get()
            ->map(fn ($n) => [
                'id'           => $n->id,
                'title'        => $n->title,
                'audience'     => $n->schoolClass?->name ?? 'All students',
                'status'       => $n->is_published ? 'published' : 'draft',
                'published_on' => $n->published_at?->toDateString(),
                'created_on'   => $n->created_at?->toDateString(),
            ])->values();

        return response()->json([
            'data' => [
                'admin' => [
                    'name'     => $request->user()->name,
                    'login_id' => $request->user()->login_id,
                ],
                'summary' => [
                    'students'        => Student::count(),
                    'teachers'        => Teacher::count(),
                    'classes'         => SchoolClass::count(),
                    'sections'        => Section::count(),
                    // A student is active when the login account is active
                    'active_students' => Student::whereHas('user', fn ($q) => $q->where('is_active', true))->count(),
                ],
                'attendance_today' => [
                    'date'         => $today->toDateString(),
                    'is_weekend'   => $today->isFriday() || $today->isSaturday(),
                    'expected'     => $expected,
                    'present'      => $present,
                    'absent'       => $absent,
                    'late'         => $late,
                    'not_recorded' => max(0, $expected - ($present + $absent + $late)),
                ],
                'recent_students' => $recentStudents,
                'recent_teachers' => $recentTeachers,
                'recent_notices'  => $recentNotices,
            ],
        ]);
    }
}
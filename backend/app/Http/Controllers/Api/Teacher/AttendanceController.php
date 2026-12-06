<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Models\StudentAttendance;
use App\Models\StudentAttendanceLog;
use App\Models\StudentEnrollment;
use App\Models\TeacherAssignment;
use App\Services\TeacherAccess;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AttendanceController extends Controller
{
    // The classes and sections this teacher may take attendance for, and the date window
    public function options(Request $request): JsonResponse
    {
        $access = new TeacherAccess($request->user());

        $classes = $access->attendanceSections()
            ->sortBy(fn ($a) => sprintf('%03d-%s', $a->schoolClass->display_order, $a->section->name))
            ->groupBy('school_class_id')
            ->map(fn ($group) => [
                'school_class_id' => $group->first()->school_class_id,
                'class'           => $group->first()->schoolClass->name,
                'sections'        => $group->map(fn ($a) => [
                    'section_id' => $a->section_id,
                    'section'    => $a->section->name,
                ])->values(),
            ])
            ->values();

        return response()->json(['data' => [
            'today'       => today()->toDateString(),
            'earliest'    => $this->earliestEditable()->toDateString(),
            'window_days' => $this->windowDays(),
            'classes'     => $classes,
        ]]);
    }

    // The attendance sheet for one class, section and date
    public function show(Request $request): JsonResponse
    {
        [$assignment, $date] = $this->resolveSheet($request);
        $dateString = $date->toDateString();

        $enrollments = $this->sectionEnrollments($assignment);
        $studentIds  = $enrollments->pluck('student_id');

        $records = StudentAttendance::whereIn('student_id', $studentIds)
            ->where('date', $dateString)
            ->get()
            ->keyBy('student_id');

        $logs = StudentAttendanceLog::with('changedBy')
            ->whereIn('student_id', $studentIds)
            ->where('date', $dateString)
            ->orderByDesc('changed_at')
            ->orderByDesc('id')
            ->get()
            ->groupBy('student_id');

        $students = $enrollments->map(function ($e) use ($records, $logs) {
            $record = $records->get($e->student_id);
            $last   = $logs->get($e->student_id)?->first();

            return [
                'student_code'    => $e->student->student_code,
                'full_name'       => $e->student->full_name,
                'full_name_bn'    => $e->student->full_name_bn,
                'roll_number'     => $e->roll_number,
                'status'          => $record?->status,
                'remarks'         => $record?->remarks,
                // sample = seeded demonstration data, teacher = saved by a teacher
                'source'          => $record
                    ? ($record->is_sample ? 'sample' : ($record->marked_by ? 'teacher' : 'school'))
                    : null,
                'last_updated_by' => $last?->changedBy
                    ? $last->changedBy->name . ' (' . $last->changedBy->login_id . ')'
                    : null,
                'last_updated_at' => $last?->changed_at->toIso8601String(),
            ];
        })->values();

        return response()->json(['data' => [
            'date'            => $dateString,
            'editable'        => $date->gte($this->earliestEditable()),
            'weekend_warning' => $date->isFriday() || $date->isSaturday(),
            'earliest'        => $this->earliestEditable()->toDateString(),
            'window_days'     => $this->windowDays(),
            'students'        => $students,
        ]]);
    }

    // Save attendance for one class, section and date
    public function store(Request $request): JsonResponse
    {
        $days     = $this->windowDays();
        $earliest = $this->earliestEditable()->toDateString();
        $latest   = today()->toDateString();

        $data = $request->validate([
            'school_class_id'         => ['required', 'integer'],
            'section_id'              => ['required', 'integer'],
            'date'                    => ['required', 'date_format:Y-m-d', "after_or_equal:$earliest", "before_or_equal:$latest"],
            'records'                 => ['required', 'array', 'min:1', 'max:200'],
            'records.*.student_code'  => ['required', 'string', 'max:50', 'distinct'],
            'records.*.status'        => ['required', 'in:present,absent,late'],
            'records.*.remarks'       => ['nullable', 'string', 'max:255'],
        ], [
            'date.after_or_equal'              => "Attendance can only be recorded for today and the previous {$days} days (from {$earliest}).",
            'date.before_or_equal'             => 'You cannot record attendance for a future date.',
            'records.required'                 => 'There are no students to record.',
            'records.*.status.required'        => 'Please choose Present, Absent or Late for every student.',
            'records.*.status.in'              => 'Status must be Present, Absent or Late.',
            'records.*.student_code.distinct'  => 'A student appears more than once in the list.',
        ]);

        // The teacher comes from the token. The class and section must be assigned to them.
        $access     = new TeacherAccess($request->user());
        $assignment = $this->authorizedAssignment(
            $access, (int) $data['school_class_id'], (int) $data['section_id']
        );

        // Every submitted student must belong to this class and section
        $students = $this->sectionEnrollments($assignment)
            ->keyBy(fn ($e) => $e->student->student_code);

        foreach ($data['records'] as $row) {
            if (! $students->has($row['student_code'])) {
                throw ValidationException::withMessages([
                    'records' => 'One or more students are not in the selected class and section.',
                ]);
            }
        }

        $userId = $request->user()->id;   // always from the authenticated user
        $now    = now();

        // All or nothing: if anything fails, nothing is saved
        [$created, $updated, $unchanged] = DB::transaction(function () use ($data, $students, $userId, $now) {
            $created = $updated = $unchanged = 0;

            foreach ($data['records'] as $row) {
                $student = $students[$row['student_code']]->student;

                $remarks = isset($row['remarks']) && trim($row['remarks']) !== ''
                    ? trim($row['remarks'])
                    : null;

                $existing = StudentAttendance::where('student_id', $student->id)
                    ->where('date', $data['date'])
                    ->lockForUpdate()
                    ->first();

                // Nothing changed: no update and no history entry
                if ($existing && $existing->status === $row['status'] && $existing->remarks === $remarks) {
                    $unchanged++;
                    continue;
                }

                $oldStatus  = $existing?->status;
                $oldRemarks = $existing?->remarks;

                if ($existing) {
                    $existing->update([
                        'status'    => $row['status'],
                        'remarks'   => $remarks,
                        'marked_by' => $userId,
                        'is_sample' => false,   // a teacher's change is a real record
                    ]);
                    $updated++;
                } else {
                    StudentAttendance::create([
                        'student_id' => $student->id,
                        'date'       => $data['date'],
                        'status'     => $row['status'],
                        'remarks'    => $remarks,
                        'marked_by'  => $userId,
                        'is_sample'  => false,
                    ]);
                    $created++;
                }

                // The update history: who changed what, and when
                StudentAttendanceLog::create([
                    'student_id'  => $student->id,
                    'date'        => $data['date'],
                    'old_status'  => $oldStatus,
                    'new_status'  => $row['status'],
                    'old_remarks' => $oldRemarks,
                    'new_remarks' => $remarks,
                    'changed_by'  => $userId,
                    'changed_at'  => $now,
                ]);
            }

            return [$created, $updated, $unchanged];
        });

        return response()->json([
            'message'   => "Attendance saved: {$created} added, {$updated} updated, {$unchanged} unchanged.",
            'created'   => $created,
            'updated'   => $updated,
            'unchanged' => $unchanged,
        ]);
    }

    // The update history for one class, section and date
    public function history(Request $request): JsonResponse
    {
        [$assignment, $date] = $this->resolveSheet($request);

        $studentIds = $this->sectionEnrollments($assignment)->pluck('student_id');

        $logs = StudentAttendanceLog::with(['student', 'changedBy'])
            ->whereIn('student_id', $studentIds)
            ->where('date', $date->toDateString())
            ->orderByDesc('changed_at')
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(fn ($l) => [
                'student_code'  => $l->student->student_code,
                'full_name'     => $l->student->full_name,
                'old_status'    => $l->old_status,
                'new_status'    => $l->new_status,
                'old_remarks'   => $l->old_remarks,
                'new_remarks'   => $l->new_remarks,
                'changed_by'    => $l->changedBy?->name,
                'changed_by_id' => $l->changedBy?->login_id,
                'changed_at'    => $l->changed_at->toIso8601String(),
            ])
            ->values();

        return response()->json(['data' => ['logs' => $logs]]);
    }

    // ---------- Helpers ----------

    private function windowDays(): int
    {
        return (int) config('attendance.edit_window_days', 7);
    }

    private function earliestEditable(): Carbon
    {
        return today()->subDays($this->windowDays());
    }

    // Shared by show() and history(): validate the query, check permission, parse the date
    private function resolveSheet(Request $request): array
    {
        $data = $request->validate([
            'school_class_id' => ['required', 'integer'],
            'section_id'      => ['required', 'integer'],
            'date'            => ['required', 'date_format:Y-m-d'],
        ]);

        $access     = new TeacherAccess($request->user());
        $assignment = $this->authorizedAssignment(
            $access, (int) $data['school_class_id'], (int) $data['section_id']
        );

        $date = Carbon::createFromFormat('!Y-m-d', $data['date']);

        if ($date->gt(today())) {
            throw ValidationException::withMessages([
                'date' => 'You cannot view or record attendance for a future date.',
            ]);
        }

        return [$assignment, $date];
    }

    private function authorizedAssignment(TeacherAccess $access, int $classId, int $sectionId): TeacherAssignment
    {
        $assignment = $access->attendanceAssignment($classId, $sectionId);

        abort_unless($assignment, 403, 'You are not assigned to this class and section.');

        return $assignment;
    }

    // Active students of the assigned class and section in the assignment's session
    private function sectionEnrollments(TeacherAssignment $assignment): Collection
    {
        return StudentEnrollment::with('student')
            ->where('status', 'active')
            ->where('academic_session_id', $assignment->academic_session_id)
            ->where('school_class_id', $assignment->school_class_id)
            ->where('section_id', $assignment->section_id)
            ->orderBy('roll_number')
            ->get();
    }
}
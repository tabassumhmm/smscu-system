<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicSession;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentEnrollment;
use App\Models\StudentEnrollmentLog;
use App\Support\SchoolRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class EnrollmentController extends Controller
{
    private const PER_PAGE = 15;
    private const STATUSES = ['active', 'promoted', 'transferred'];

    // ---------- List ----------

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'q'                   => ['nullable', 'string', 'max:100'],
            'school_class_id'     => ['nullable', 'integer'],
            'section_id'          => ['nullable', 'integer'],
            'academic_session_id' => ['nullable', 'integer'],
            'status'              => ['nullable', Rule::in(self::STATUSES)],
            'page'                => ['nullable', 'integer', 'min:1'],
        ]);

        $query = StudentEnrollment::query()->with(['student.user', 'schoolClass', 'section', 'academicSession']);

        foreach (['school_class_id', 'section_id', 'academic_session_id'] as $column) {
            if (! empty($filters[$column])) {
                $query->where($column, $filters[$column]);
            }
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        // Search by name (English or Bangla) or Student ID. Escape % and _ so that
        // typing them does not match everything.
        if (! empty($filters['q'])) {
            $like = '%' . addcslashes($filters['q'], '%_\\') . '%';

            $query->whereHas('student', fn ($s) => $s->where(fn ($w) => $w
                ->where('full_name', 'like', $like)
                ->orWhere('full_name_bn', 'like', $like)
                ->orWhere('student_code', 'like', $like)));
        }

        // Recently changed first, so an enrollment you just edited is at the top
        $page    = $query->orderByDesc('updated_at')->orderByDesc('id')->paginate(self::PER_PAGE);
        $current = $this->currentSessionId();

        return response()->json(['data' => [
            'statuses'    => self::STATUSES,
            'enrollments' => $page->getCollection()->map(fn ($e) => $this->payload($e, $current))->values(),
            'meta'        => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
                'per_page'     => $page->perPage(),
            ],
        ]]);
    }

    // ---------- Students who can be enrolled ----------

    // Students with no enrollment in the current session
    public function availableStudents(Request $request): JsonResponse
    {
        $data      = $request->validate(['q' => ['nullable', 'string', 'max:100']]);
        $sessionId = $this->currentSessionId();

        if (! $sessionId) {
            return response()->json(['data' => ['students' => []]]);
        }

        $query = Student::query()
            ->whereDoesntHave('enrollments', fn ($q) => $q->where('academic_session_id', $sessionId));

        if (! empty($data['q'])) {
            $like = '%' . addcslashes($data['q'], '%_\\') . '%';

            $query->where(fn ($w) => $w
                ->where('full_name', 'like', $like)
                ->orWhere('full_name_bn', 'like', $like)
                ->orWhere('student_code', 'like', $like));
        }

        return response()->json(['data' => [
            'students' => $query->orderBy('full_name')->limit(20)->get()
                ->map(fn ($s) => [
                    'student_code' => $s->student_code,
                    'full_name'    => $s->full_name,
                ])->values(),
        ]]);
    }

    // ---------- One enrollment, with the student's history ----------

    public function show(int $id): JsonResponse
    {
        $enrollment = StudentEnrollment::with(['student.user', 'schoolClass', 'section', 'academicSession'])
            ->findOrFail($id);

        $enrollments = StudentEnrollment::with(['schoolClass', 'section', 'academicSession'])
            ->where('student_id', $enrollment->student_id)
            ->orderByDesc('academic_session_id')
            ->get()
            ->map(fn ($e) => [
                'session'     => $e->academicSession->name,
                'class'       => $e->schoolClass->name,
                'section'     => $e->section->name,
                'roll_number' => $e->roll_number,
                'shift'       => $e->shift,
                'group'       => $e->group,
                'status'      => $e->status,
            ])->values();

        $history = StudentEnrollmentLog::with(['changedBy', 'enrollment.academicSession'])
            ->where('student_id', $enrollment->student_id)
            ->orderByDesc('changed_at')
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->map(fn ($log) => [
                'action'      => $log->action,
                'session'     => $log->enrollment?->academicSession?->name,
                'changes'     => $log->changes,
                'changed_at'  => $log->changed_at->toIso8601String(),
                'changed_by'  => $log->changedBy?->name,
                'changed_by_id' => $log->changedBy?->login_id,
            ])->values();

        return response()->json(['data' => [
            'enrollment'  => $this->payload($enrollment, $this->currentSessionId()),
            'enrollments' => $enrollments,
            'history'     => $history,
        ]]);
    }

    // ---------- Enroll a student in the current session ----------

    public function store(Request $request): JsonResponse
    {
        $sessionId = $this->currentSessionId();

        if (! $sessionId) {
            throw ValidationException::withMessages(['student_code' => 'There is no current academic session.']);
        }

        $data = $request->validate([
            'student_code'    => ['required', 'string', 'exists:students,student_code'],
            'school_class_id' => ['required', 'integer', 'exists:school_classes,id'],
            'section_id'      => [
                'required', 'integer',
                Rule::exists('sections', 'id')->where('school_class_id', $request->input('school_class_id')),
            ],
            // The roll number must be free in this section and session
            'roll_number'     => [
                'required', 'integer', 'min:1', 'max:9999',
                Rule::unique('student_enrollments', 'roll_number')->where(fn ($q) => $q
                    ->where('academic_session_id', $sessionId)
                    ->where('section_id', $request->input('section_id'))),
            ],
            'shift'           => ['required', Rule::in(SchoolRules::SHIFTS)],
            'group'           => ['nullable', Rule::in(SchoolRules::GROUPS)],
        ], $this->messages());

        $student = Student::where('student_code', $data['student_code'])->firstOrFail();

        // One enrollment per student per session
        if ($student->enrollments()->where('academic_session_id', $sessionId)->exists()) {
            throw ValidationException::withMessages([
                'student_code' => 'This student is already enrolled in the current session. Edit the existing enrollment instead.',
            ]);
        }

        $group = $this->resolveGroup(SchoolClass::findOrFail($data['school_class_id']), $data['group'] ?? null);

        $enrollment = DB::transaction(fn () => StudentEnrollment::create([
            'student_id'          => $student->id,
            'academic_session_id' => $sessionId,   // always the current session
            'school_class_id'     => $data['school_class_id'],
            'section_id'          => $data['section_id'],
            'roll_number'         => $data['roll_number'],
            'shift'               => $data['shift'],
            'group'               => $group,
            'status'              => 'active',
        ]));

        return response()->json([
            'message' => 'Student enrolled. The class now appears in their portal.',
            'data'    => $this->payload(
                $enrollment->load(['student.user', 'schoolClass', 'section', 'academicSession']),
                $sessionId
            ),
        ], 201);
    }

    // ---------- Change class, section, roll, shift, group or status ----------

    public function update(Request $request, int $id): JsonResponse
    {
        $enrollment = StudentEnrollment::with('student.user')->findOrFail($id);

        // An enrollment from a past session is history and is never changed
        if ((int) $enrollment->academic_session_id !== (int) $this->currentSessionId()) {
            abort(409, 'This enrollment belongs to a past academic session. It is kept as history and cannot be changed.');
        }

        // The session and the student are not in the rules, so they can never be
        // changed here, even if they are sent.
        $data = $request->validate([
            'school_class_id' => ['required', 'integer', 'exists:school_classes,id'],
            'section_id'      => [
                'required', 'integer',
                Rule::exists('sections', 'id')->where('school_class_id', $request->input('school_class_id')),
            ],
            'roll_number'     => [
                'required', 'integer', 'min:1', 'max:9999',
                Rule::unique('student_enrollments', 'roll_number')
                    ->where(fn ($q) => $q
                        ->where('academic_session_id', $enrollment->academic_session_id)
                        ->where('section_id', $request->input('section_id')))
                    ->ignore($enrollment->id),
            ],
            'shift'           => ['required', Rule::in(SchoolRules::SHIFTS)],
            'group'           => ['nullable', Rule::in(SchoolRules::GROUPS)],
            'status'          => ['required', Rule::in(self::STATUSES)],
        ], $this->messages());

        $group = $this->resolveGroup(SchoolClass::findOrFail($data['school_class_id']), $data['group'] ?? null);

        $changed = DB::transaction(function () use ($enrollment, $data, $group) {
            $enrollment->fill([
                'school_class_id' => $data['school_class_id'],
                'section_id'      => $data['section_id'],
                'roll_number'     => $data['roll_number'],
                'shift'           => $data['shift'],
                'group'           => $group,
                'status'          => $data['status'],
            ]);

            if (! $enrollment->isDirty()) {
                return false;
            }

            // The model writes the history entry (who, what and when) as part of saving
            $enrollment->save();

            return true;
        });

        return response()->json([
            'message' => $changed
                ? 'Enrollment updated. The change is visible in the Student and Teacher portals now.'
                : 'No changes were made.',
            'data'    => $this->payload(
                $enrollment->fresh(['student.user', 'schoolClass', 'section', 'academicSession']),
                $this->currentSessionId()
            ),
        ]);
    }

    // ---------- Helpers ----------

    private function messages(): array
    {
        return [
            'student_code.exists' => 'Please choose a student from the list.',
            'section_id.exists'   => 'This section does not belong to the selected class.',
            'roll_number.unique'  => 'This roll number is already used in the selected section.',
            'status.in'           => 'The status must be active, promoted or transferred.',
        ];
    }

    private function currentSessionId(): ?int
    {
        return AcademicSession::where('is_current', true)->value('id');
    }

    // A group is required from Class Nine upwards, and not used below that
    private function resolveGroup(SchoolClass $class, ?string $group): ?string
    {
        if (! SchoolRules::groupRequired($class)) {
            return null;
        }

        if (! $group) {
            throw ValidationException::withMessages([
                'group' => 'Please choose a group for ' . $class->name . '.',
            ]);
        }

        return $group;
    }

    private function payload(StudentEnrollment $e, ?int $currentSessionId): array
    {
        $s = $e->student;

        return [
            'id'                  => $e->id,
            'student_code'        => $s->student_code,
            'full_name'           => $s->full_name,
            'photo_url'           => $s->photo_path ? '/storage/' . $s->photo_path : null,
            'account_active'      => (bool) $s->user->is_active,
            'academic_session_id' => $e->academic_session_id,
            'session'             => $e->academicSession->name,
            'school_class_id'     => $e->school_class_id,
            'class'               => $e->schoolClass->name,
            'section_id'          => $e->section_id,
            'section'             => $e->section->name,
            'roll_number'         => $e->roll_number,
            'shift'               => $e->shift,
            'group'               => $e->group,
            'status'              => $e->status,
            // Only current-session enrollments can be changed
            'editable'            => (int) $e->academic_session_id === (int) $currentSessionId,
        ];
    }
}
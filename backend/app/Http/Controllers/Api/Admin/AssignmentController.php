<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\StudentEnrollment;
use App\Models\Teacher;
use App\Models\TeacherAssignment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AssignmentController extends Controller
{
    private const PER_PAGE = 20;

    // ---------- List ----------

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'teacher_code'        => ['nullable', 'string', 'max:50'],
            'school_class_id'     => ['nullable', 'integer'],
            'section_id'          => ['nullable', 'integer'],
            'academic_session_id' => ['nullable', 'integer'],
            'page'                => ['nullable', 'integer', 'min:1'],
        ]);

        $query = TeacherAssignment::query()->with([
            'teacher.user', 'schoolClass', 'section', 'subject', 'academicSession',
        ]);

        if (! empty($filters['teacher_code'])) {
            $query->whereHas('teacher', fn ($q) => $q->where('teacher_code', $filters['teacher_code']));
        }

        foreach (['school_class_id', 'section_id', 'academic_session_id'] as $column) {
            if (! empty($filters[$column])) {
                $query->where($column, $filters[$column]);
            }
        }

        // Newest first, so an assignment you just made is at the top
        $page   = $query->orderByDesc('id')->paginate(self::PER_PAGE);
        $counts = $this->studentCounts($page->getCollection());

        return response()->json(['data' => [
            'assignments' => $page->getCollection()
                ->map(fn ($a) => $this->payload($a, $counts))->values(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
                'per_page'     => $page->perPage(),
            ],
        ]]);
    }

    // ---------- Create ----------

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(array_merge($this->rules($request), [
            // New assignments can only be made in the CURRENT session
            'academic_session_id' => [
                'required', 'integer',
                Rule::exists('academic_sessions', 'id')->where('is_current', true),
            ],
        ]), $this->messages());

        $teacher = Teacher::with('user')->where('teacher_code', $data['teacher_code'])->firstOrFail();

        $this->requireActive($teacher);
        $this->ensureFree(
            $teacher, (int) $data['academic_session_id'],
            (int) $data['section_id'], (int) $data['subject_id'], null
        );

        $assignment = TeacherAssignment::create([
            'teacher_id'          => $teacher->id,
            'academic_session_id' => $data['academic_session_id'],
            'school_class_id'     => $data['school_class_id'],
            'section_id'          => $data['section_id'],
            'subject_id'          => $data['subject_id'],
        ]);

        return response()->json([
            'message' => 'Assignment created. The teacher can see this class in the Teacher Portal now.',
            'data'    => $this->single($assignment->id),
        ], 201);
    }

    // ---------- Edit ----------

    public function update(Request $request, int $id): JsonResponse
    {
        $assignment = TeacherAssignment::findOrFail($id);

        // The session is not in the rules, so it can never be changed here
        $data = $request->validate($this->rules($request), $this->messages());

        $teacher = Teacher::with('user')->where('teacher_code', $data['teacher_code'])->firstOrFail();

        // Only a NEWLY chosen teacher must have an active account
        if ($teacher->id !== $assignment->teacher_id) {
            $this->requireActive($teacher);
        }

        $this->ensureFree(
            $teacher, (int) $assignment->academic_session_id,
            (int) $data['section_id'], (int) $data['subject_id'], $assignment->id
        );

        $assignment->update([
            'teacher_id'      => $teacher->id,
            'school_class_id' => $data['school_class_id'],
            'section_id'      => $data['section_id'],
            'subject_id'      => $data['subject_id'],
        ]);

        return response()->json([
            'message' => 'Assignment updated. The change is visible in the Teacher Portal now.',
            'data'    => $this->single($assignment->id),
        ]);
    }

    // ---------- Remove ----------

    public function destroy(int $id): JsonResponse
    {
        // Attendance that was already recorded is kept. It belongs to the students.
        TeacherAssignment::findOrFail($id)->delete();

        return response()->json([
            'message' => 'Assignment removed. The teacher no longer sees this class through this assignment.',
        ]);
    }

    // ---------- Rules ----------

    private function rules(Request $request): array
    {
        $classId = $request->input('school_class_id');

        return [
            'teacher_code'    => ['required', 'string', 'exists:teachers,teacher_code'],
            'school_class_id' => ['required', 'integer', 'exists:school_classes,id'],

            // The section AND the subject must both belong to the chosen class
            'section_id' => [
                'required', 'integer',
                Rule::exists('sections', 'id')->where('school_class_id', $classId),
            ],
            'subject_id' => [
                'required', 'integer',
                Rule::exists('subjects', 'id')->where('school_class_id', $classId),
            ],
        ];
    }

    private function messages(): array
    {
        return [
            'teacher_code.exists'        => 'Please choose a teacher from the list.',
            'section_id.exists'          => 'This section does not belong to the selected class.',
            'subject_id.exists'          => 'This subject does not belong to the selected class.',
            'academic_session_id.exists' => 'Assignments can only be made in the current academic session.',
        ];
    }

    private function requireActive(Teacher $teacher): void
    {
        if (! $teacher->user->is_active) {
            throw ValidationException::withMessages([
                'teacher_code' => 'This teacher account is inactive. Activate the account before assigning classes.',
            ]);
        }
    }

    // One teacher per subject, per section, per session
    private function ensureFree(Teacher $teacher, int $sessionId, int $sectionId, int $subjectId, ?int $ignoreId): void
    {
        $existing = TeacherAssignment::with('teacher.user')
            ->where('academic_session_id', $sessionId)
            ->where('section_id', $sectionId)
            ->where('subject_id', $subjectId)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->first();

        if (! $existing) {
            return;
        }

        throw ValidationException::withMessages([
            'subject_id' => $existing->teacher_id === $teacher->id
                ? 'This teacher already teaches this subject in this section.'
                : 'This subject is already assigned to ' . $existing->teacher->user->name
                    . ' in this section. Remove that assignment first, or choose a different subject.',
        ]);
    }

    // ---------- Helpers ----------

    private function single(int $id): array
    {
        $assignment = TeacherAssignment::with([
            'teacher.user', 'schoolClass', 'section', 'subject', 'academicSession',
        ])->findOrFail($id);

        return $this->payload($assignment, $this->studentCounts(collect([$assignment])));
    }

    // Active students per session and section, in ONE query for the whole page
    private function studentCounts(Collection $assignments): Collection
    {
        if ($assignments->isEmpty()) {
            return collect();
        }

        return StudentEnrollment::where('status', 'active')
            ->whereIn('section_id', $assignments->pluck('section_id')->unique())
            ->selectRaw('academic_session_id, section_id, COUNT(*) as total')
            ->groupBy('academic_session_id', 'section_id')
            ->get()
            ->mapWithKeys(fn ($r) => [
                $r->academic_session_id . '-' . $r->section_id => (int) $r->total,
            ]);
    }

    private function payload(TeacherAssignment $a, Collection $counts): array
    {
        return [
            'id'                  => $a->id,
            'teacher_code'        => $a->teacher->teacher_code,
            'teacher_name'        => $a->teacher->user->name,
            'academic_session_id' => $a->academic_session_id,
            'session'             => $a->academicSession->name,
            'school_class_id'     => $a->school_class_id,
            'class'               => $a->schoolClass->name,
            'section_id'          => $a->section_id,
            'section'             => $a->section->name,
            'subject_id'          => $a->subject_id,
            'subject'             => $a->subject->name,
            'student_count'       => $counts->get($a->academic_session_id . '-' . $a->section_id, 0),
        ];
    }
}
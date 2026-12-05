<?php

namespace App\Services;

use App\Models\StudentEnrollment;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * The single place that decides what a teacher may see.
 * A student belongs to a teacher only if the student's enrollment matches
 * one of the teacher's assignments (session + class + section).
 */
class TeacherAccess
{
    public readonly Teacher $teacher;

    private ?Collection $assignments = null;

    public function __construct(User $user)
    {
        // The teacher is found from the authenticated user, never from the request
        $this->teacher = $user->teacher()->firstOrFail();
    }

    public function assignments(): Collection
    {
        return $this->assignments ??= $this->teacher->assignments()
            ->with(['schoolClass', 'section', 'subject', 'academicSession'])
            ->get();
    }

    // Enrollments of every student this teacher is allowed to see
    public function enrollments(): Builder
    {
        $sections = $this->assignments()->unique(
            fn ($a) => $a->academic_session_id . '-' . $a->school_class_id . '-' . $a->section_id
        );

        $query = StudentEnrollment::query()->where('status', 'active');

        if ($sections->isEmpty()) {
            return $query->whereRaw('1 = 0');
        }

        return $query->where(function (Builder $outer) use ($sections) {
            foreach ($sections as $a) {
                $outer->orWhere(function (Builder $q) use ($a) {
                    $q->where('academic_session_id', $a->academic_session_id)
                      ->where('school_class_id', $a->school_class_id)
                      ->where('section_id', $a->section_id);
                });
            }
        });
    }

    // Number of different students across all assignments (no double counting)
    public function studentCount(): int
    {
        return $this->enrollments()->distinct()->count('student_id');
    }

    public function sectionStudentCount(int $sessionId, int $classId, int $sectionId): int
    {
        return StudentEnrollment::query()
            ->where('status', 'active')
            ->where('academic_session_id', $sessionId)
            ->where('school_class_id', $classId)
            ->where('section_id', $sectionId)
            ->count();
    }
}
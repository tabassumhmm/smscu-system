<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StudentEnrollment extends Model
{
    // The fields whose changes are written to the history, with their readable names
    private const TRACKED = [
        'school_class_id' => 'Class',
        'section_id'      => 'Section',
        'roll_number'     => 'Roll number',
        'shift'           => 'Shift',
        'group'           => 'Group',
        'status'          => 'Status',
    ];

    protected $fillable = [
        'student_id', 'academic_session_id', 'school_class_id', 'section_id',
        'roll_number', 'shift', 'group', 'status',
    ];

    // Every enrollment, and every later change to it, is recorded in the history.
    // Because the model itself does this, no screen or API can forget to.
    protected static function booted(): void
    {
        static::created(function (self $enrollment) {
            $changes = ['Session' => [null, $enrollment->academicSession?->name]];

            foreach (self::TRACKED as $field => $label) {
                $changes[$label] = [null, self::display($field, $enrollment->getAttribute($field))];
            }

            self::writeHistory($enrollment, 'enrolled', $changes);
        });

        static::updated(function (self $enrollment) {
            $changes = [];

            foreach (self::TRACKED as $field => $label) {
                if ($enrollment->wasChanged($field)) {
                    $changes[$label] = [
                        self::display($field, $enrollment->getOriginal($field)),
                        self::display($field, $enrollment->getAttribute($field)),
                    ];
                }
            }

            if ($changes) {
                self::writeHistory($enrollment, 'changed', $changes);
            }
        });
    }

    // Class and section are shown by name, not by ID
    private static function display(string $field, mixed $value): mixed
    {
        if ($value === null || $value === '') {
            return null;
        }

        return match ($field) {
            'school_class_id' => SchoolClass::find($value)?->name,
            'section_id'      => Section::find($value)?->name,
            default           => $value,
        };
    }

    private static function writeHistory(self $enrollment, string $action, array $changes): void
    {
        StudentEnrollmentLog::create([
            'student_id'            => $enrollment->student_id,
            'student_enrollment_id' => $enrollment->id,
            'action'                => $action,
            'changes'               => $changes,
            // The authenticated user. Seeders and other console commands have no user.
            'changed_by'            => app()->runningInConsole() ? null : request()->user()?->id,
            'changed_at'            => now(),
        ]);
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function academicSession()
    {
        return $this->belongsTo(AcademicSession::class);
    }

    public function schoolClass()
    {
        return $this->belongsTo(SchoolClass::class);
    }

    public function section()
    {
        return $this->belongsTo(Section::class);
    }
}
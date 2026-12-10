<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StudentEnrollmentLog extends Model
{
    // The table only has changed_at, not created_at and updated_at
    public $timestamps = false;

    protected $fillable = [
        'student_id', 'student_enrollment_id', 'action', 'changes', 'changed_by', 'changed_at',
    ];

    protected function casts(): array
    {
        return [
            'changes'    => 'array',
            'changed_at' => 'datetime',
        ];
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function enrollment()
    {
        return $this->belongsTo(StudentEnrollment::class, 'student_enrollment_id');
    }

    public function changedBy()
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
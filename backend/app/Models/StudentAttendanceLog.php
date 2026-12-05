<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StudentAttendanceLog extends Model
{
    // The table only has changed_at, not created_at and updated_at
    public $timestamps = false;

    protected $fillable = [
        'student_id', 'date', 'old_status', 'new_status',
        'old_remarks', 'new_remarks', 'changed_by', 'changed_at',
    ];

    protected function casts(): array
    {
        return [
            'date'       => 'date',
            'changed_at' => 'datetime',
        ];
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function changedBy()
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StudentAttendance extends Model
{
    // Our table name is singular, so we tell Laravel explicitly
    protected $table = 'student_attendance';

    protected $fillable = [
        'student_id', 'date', 'status', 'remarks', 'marked_by', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'date'      => 'date',
            'is_sample' => 'boolean',
        ];
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }
}
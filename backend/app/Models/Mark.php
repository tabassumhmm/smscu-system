<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Mark extends Model
{
    protected $fillable = [
        'exam_id', 'student_id', 'subject_id', 'total_marks',
        'obtained_marks', 'grade', 'grade_point', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'total_marks'    => 'decimal:2',
            'obtained_marks' => 'decimal:2',
            'grade_point'    => 'decimal:2',
            'is_sample'      => 'boolean',
        ];
    }

    public function exam()
    {
        return $this->belongsTo(Exam::class);
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function subject()
    {
        return $this->belongsTo(Subject::class);
    }
}
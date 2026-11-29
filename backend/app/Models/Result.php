<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Result extends Model
{
    protected $fillable = [
        'exam_id', 'student_id', 'total_marks', 'obtained_marks',
        'gpa', 'grade', 'status', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'total_marks'    => 'decimal:2',
            'obtained_marks' => 'decimal:2',
            'gpa'            => 'decimal:2',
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
}
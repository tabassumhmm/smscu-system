<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ExamRoutine extends Model
{
    protected $fillable = [
        'exam_id', 'subject_id', 'exam_date', 'start_time',
        'end_time', 'room_number', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'exam_date' => 'date',
            'is_sample' => 'boolean',
        ];
    }

    public function exam()
    {
        return $this->belongsTo(Exam::class);
    }

    public function subject()
    {
        return $this->belongsTo(Subject::class);
    }
}

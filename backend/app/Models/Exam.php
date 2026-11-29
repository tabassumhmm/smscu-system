<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Exam extends Model
{
    protected $fillable = [
        'academic_session_id', 'school_class_id', 'name',
        'start_date', 'end_date', 'is_published', 'published_at',
    ];

    protected function casts(): array
    {
        return [
            'start_date'   => 'date',
            'end_date'     => 'date',
            'is_published' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    // Reusable filter: Exam::published()->get() returns only published exams
    public function scopePublished($query)
    {
        return $query->where('is_published', true);
    }

    public function academicSession()
    {
        return $this->belongsTo(AcademicSession::class);
    }

    public function schoolClass()
    {
        return $this->belongsTo(SchoolClass::class);
    }

    public function marks()
    {
        return $this->hasMany(Mark::class);
    }

    public function results()
    {
        return $this->hasMany(Result::class);
    }

    public function routines()
    {
        return $this->hasMany(ExamRoutine::class);
    }
}
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notice extends Model
{
    protected $fillable = [
        'title', 'body', 'school_class_id', 'academic_session_id',
        'attachment_path', 'attachment_name', 'is_published',
        'published_at', 'posted_by', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
            'published_at' => 'datetime',
            'is_sample'    => 'boolean',
        ];
    }

    public function scopePublished($query)
    {
        return $query->where('is_published', true);
    }

    // Notices a student may see: general ones, plus ones for their own class and session
    public function scopeVisibleTo($query, StudentEnrollment $enrollment)
    {
        return $query->where(function ($q) use ($enrollment) {
            $q->whereNull('school_class_id')
              ->orWhere('school_class_id', $enrollment->school_class_id);
        })->where(function ($q) use ($enrollment) {
            $q->whereNull('academic_session_id')
              ->orWhere('academic_session_id', $enrollment->academic_session_id);
        });
    }

    public function schoolClass()
    {
        return $this->belongsTo(SchoolClass::class);
    }
}
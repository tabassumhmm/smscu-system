<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

class Notice extends Model
{
    public const AUDIENCES = ['everyone', 'students', 'teachers'];

    protected $fillable = [
        'title', 'body', 'audience', 'school_class_id', 'section_id', 'academic_session_id',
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

    // A notice is visible only when it is published AND its publication date has arrived.
    // A draft, or a notice scheduled for a future date, is visible to nobody.
    public function scopePublished($query)
    {
        return $query->where('is_published', true)->where('published_at', '<=', now());
    }

    // Notices a STUDENT may see: meant for students, and for their class, section and session
    public function scopeVisibleTo($query, StudentEnrollment $enrollment)
    {
        return $query
            ->whereIn('audience', ['everyone', 'students'])
            ->where(fn ($q) => $q->whereNull('school_class_id')->orWhere('school_class_id', $enrollment->school_class_id))
            ->where(fn ($q) => $q->whereNull('section_id')->orWhere('section_id', $enrollment->section_id))
            ->where(fn ($q) => $q->whereNull('academic_session_id')->orWhere('academic_session_id', $enrollment->academic_session_id));
    }

    // Notices a TEACHER may see: meant for teachers, and for a class or section
    // they are assigned to
    public function scopeVisibleToTeacher($query, Collection $assignments)
    {
        $classIds   = $assignments->pluck('school_class_id')->unique()->values()->all();
        $sectionIds = $assignments->pluck('section_id')->unique()->values()->all();
        $sessionIds = $assignments->pluck('academic_session_id')->unique()->values()->all();

        return $query
            ->whereIn('audience', ['everyone', 'teachers'])
            ->where(fn ($q) => $q->whereNull('school_class_id')->orWhereIn('school_class_id', $classIds))
            ->where(fn ($q) => $q->whereNull('section_id')->orWhereIn('section_id', $sectionIds))
            ->where(fn ($q) => $q->whereNull('academic_session_id')->orWhereIn('academic_session_id', $sessionIds));
    }

    public function schoolClass()
    {
        return $this->belongsTo(SchoolClass::class);
    }

    public function section()
    {
        return $this->belongsTo(Section::class);
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'posted_by');
    }

    // draft, scheduled (published for a future date) or published
    public function publicationStatus(): string
    {
        if (! $this->is_published) {
            return 'draft';
        }

        return $this->published_at && $this->published_at->isFuture() ? 'scheduled' : 'published';
    }

    // A readable description of who the notice is for
    public function audienceLabel(): string
    {
        if ($this->school_class_id) {
            $where = $this->schoolClass?->name . ($this->section_id ? ', Section ' . $this->section?->name : '');

            return match ($this->audience) {
                'students' => $where . ' · Students',
                'teachers' => $where . ' · Teachers',
                default    => $where,
            };
        }

        return match ($this->audience) {
            'students' => 'All students',
            'teachers' => 'All teachers',
            default    => 'Everyone',
        };
    }
}
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Student extends Model
{
    protected $fillable = [
        'user_id', 'student_code', 'full_name', 'full_name_bn', 'date_of_birth',
        'gender', 'blood_group', 'phone', 'email', 'present_address',
        'permanent_address', 'photo_path', 'admission_date', 'previous_school',
        'previous_class', 'previous_result', 'guardian_name', 'guardian_relation',
        'guardian_phone', 'emergency_contact_name', 'emergency_contact_phone',
    ];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
            'admission_date' => 'date',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function enrollments()
    {
        return $this->hasMany(StudentEnrollment::class);
    }

    // The student's most recent enrollment (their current class, section, roll)
    public function currentEnrollment()
    {
        return $this->hasOne(StudentEnrollment::class)->latestOfMany('academic_session_id');
    }

    public function attendance()
    {
        return $this->hasMany(StudentAttendance::class);
    }

    public function marks()
    {
        return $this->hasMany(Mark::class);
    }

    public function results()
    {
        return $this->hasMany(Result::class);
    }

    public function fees()
    {
        return $this->hasMany(StudentFee::class);
    }
}

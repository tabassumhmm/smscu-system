<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class AdmissionApplication extends Model
{
    // The same choices as the website's admission form (the stored values are the English ones)
    public const CLASSES    = ['Play', 'Nursery', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4',
                               'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
    public const GENDERS    = ['Male', 'Female'];
    public const RELIGIONS  = ['Islam', 'Hinduism', 'Buddhism', 'Christianity', 'Other'];
    public const BLOOD      = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    public const SHIFTS     = ['Boys', 'Girls'];
    public const RESIDENCES = ['Residential', 'Day (non-residential)'];
    public const STATUSES   = ['pending', 'accepted', 'waitlisted', 'rejected'];

    // Photos are kept on the private disk: only an admin (or the applicant with the
    // application number AND the guardian's mobile) can see them.
    public const PHOTO_DISK = 'local';

    protected $fillable = [
        'application_no', 'admission_year',
        'student_name', 'student_name_bn', 'date_of_birth', 'gender', 'religion', 'blood_group',
        'class_name', 'shift', 'residence', 'previous_school', 'photo_path',
        'father_name', 'mother_name', 'guardian_phone', 'email', 'address',
        'status', 'admin_note', 'reviewed_by', 'reviewed_at', 'submitted_ip',
    ];

    protected function casts(): array
    {
        return [
            'date_of_birth'  => 'date',
            'reviewed_at'    => 'datetime',
            'admission_year' => 'integer',
        ];
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    // Admission-test roll number shown on the admit card
    public function rollNo(): int
    {
        return 1000 + $this->id;
    }

    // The photo as a data: URL, for the admit card (null when there is none)
    public function photoDataUrl(): ?string
    {
        if (! $this->photo_path || ! Storage::disk(self::PHOTO_DISK)->exists($this->photo_path)) {
            return null;
        }

        $disk = Storage::disk(self::PHOTO_DISK);

        return 'data:' . ($disk->mimeType($this->photo_path) ?: 'image/jpeg')
            . ';base64,' . base64_encode($disk->get($this->photo_path));
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdmissionApplication as Application;
use App\Support\PhotoRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

// PUBLIC endpoints used by the school website (no login):
//  - POST /api/admissions         the admission form
//  - POST /api/admissions/lookup  the "Download Admit Card" page
class AdmissionController extends Controller
{
    // ---------- Submit an application ----------

    public function store(Request $request): JsonResponse
    {
        // Bangla digits typed into the phone field become normal digits first
        $request->merge(['guardian_phone' => $this->normalisePhone($request->input('guardian_phone'))]);

        $data = $request->validate([
            // A hidden field that people never fill in; simple bots do
            'website'         => ['prohibited'],

            'student_name'    => ['required', 'string', 'min:3', 'max:100'],
            'student_name_bn' => ['nullable', 'string', 'max:100'],
            'date_of_birth'   => ['required', 'date_format:Y-m-d', 'before:today',
                                  'after:' . now()->subYears(20)->toDateString(),
                                  'before_or_equal:' . now()->subYears(2)->toDateString()],
            'gender'          => ['required', Rule::in(Application::GENDERS)],
            'religion'        => ['nullable', Rule::in(Application::RELIGIONS)],
            'blood_group'     => ['nullable', Rule::in(Application::BLOOD)],
            'class_name'      => ['required', Rule::in(Application::CLASSES)],
            'shift'           => ['required', Rule::in(Application::SHIFTS)],
            'residence'       => ['required', Rule::in(Application::RESIDENCES)],
            'previous_school' => ['nullable', 'string', 'max:150'],
            'photo'           => PhotoRules::rules(false),

            'father_name'     => ['required', 'string', 'min:3', 'max:100'],
            'mother_name'     => ['required', 'string', 'min:3', 'max:100'],
            'guardian_phone'  => ['required', 'regex:/^01[3-9]\d{8}$/'],
            'email'           => ['nullable', 'email', 'max:150'],
            'address'         => ['required', 'string', 'min:6', 'max:500'],
            'agree'           => ['accepted'],
        ], array_merge(PhotoRules::messages(), [
            'website.prohibited'            => 'The application could not be sent.',
            'date_of_birth.after'           => 'The date of birth does not look right for Play to Class 10.',
            'date_of_birth.before_or_equal' => 'The date of birth does not look right for Play to Class 10.',
            'guardian_phone.regex'          => 'Write an 11-digit mobile number, like 01712345678.',
            'agree.accepted'                => 'Please confirm the information is correct.',
        ]));

        $year = (int) now()->year + 1;

        // The same child sent twice (for example a double click): give back the first application
        $existing = Application::where('admission_year', $year)
            ->where('guardian_phone', $data['guardian_phone'])
            ->where('date_of_birth', $data['date_of_birth'])
            ->whereRaw('LOWER(student_name) = ?', [mb_strtolower(trim($data['student_name']))])
            ->first();

        if ($existing) {
            throw ValidationException::withMessages([
                'student_name' => 'An application for this student was already sent (Application ID '
                    . $existing->application_no . '). Use that ID to download the admit card.',
            ]);
        }

        $photoPath = $request->hasFile('photo')
            ? $request->file('photo')->store('admission-photos', Application::PHOTO_DISK)
            : null;

        try {
            $application = DB::transaction(function () use ($data, $year, $photoPath, $request) {
                $application = Application::create([
                    'application_no'  => 'TMP-' . bin2hex(random_bytes(6)),
                    'admission_year'  => $year,
                    'student_name'    => trim($data['student_name']),
                    'student_name_bn' => $this->clean($data['student_name_bn'] ?? null),
                    'date_of_birth'   => $data['date_of_birth'],
                    'gender'          => $data['gender'],
                    'religion'        => $data['religion'] ?? null,
                    'blood_group'     => $data['blood_group'] ?? null,
                    'class_name'      => $data['class_name'],
                    'shift'           => $data['shift'],
                    'residence'       => $data['residence'],
                    'previous_school' => $this->clean($data['previous_school'] ?? null),
                    'photo_path'      => $photoPath,
                    'father_name'     => trim($data['father_name']),
                    'mother_name'     => trim($data['mother_name']),
                    'guardian_phone'  => $data['guardian_phone'],
                    'email'           => $this->clean($data['email'] ?? null),
                    'address'         => trim($data['address']),
                    'status'          => 'pending',
                    'submitted_ip'    => $request->ip(),
                ]);

                // The number comes from the row id, so two applications can never share one
                $application->update([
                    'application_no' => 'SMSC' . $year . str_pad((string) $application->id, 5, '0', STR_PAD_LEFT),
                ]);

                return $application;
            });
        } catch (\Throwable $e) {
            if ($photoPath) {
                Storage::disk(Application::PHOTO_DISK)->delete($photoPath);
            }
            throw $e;
        }

        return response()->json([
            'message' => 'Application received. The school office has your application.',
            'data'    => $this->publicPayload($application, false),
        ], 201);
    }

    // ---------- Find the admit card (application number + guardian's mobile) ----------

    public function lookup(Request $request): JsonResponse
    {
        $request->merge(['guardian_phone' => $this->normalisePhone($request->input('guardian_phone'))]);

        $data = $request->validate([
            'application_no' => ['required', 'string', 'max:20'],
            'guardian_phone' => ['required', 'string', 'max:20'],
        ]);

        $application = Application::where('application_no', strtoupper(trim($data['application_no'])))->first();

        // The same answer for "no such ID" and "wrong mobile", so the IDs cannot be guessed one by one
        if (! $application || ! hash_equals($application->guardian_phone, $data['guardian_phone'])) {
            return response()->json([
                'message' => 'No application matches this Application ID and mobile number.',
            ], 404);
        }

        return response()->json(['data' => $this->publicPayload($application, true)]);
    }

    // ---------- Helpers ----------

    // What the applicant may see. The internal admin note is never included.
    private function publicPayload(Application $a, bool $withPhoto): array
    {
        return [
            'application_no'  => $a->application_no,
            'admission_year'  => $a->admission_year,
            'roll'            => $a->rollNo(),
            'student_name'    => $a->student_name,
            'student_name_bn' => $a->student_name_bn,
            'date_of_birth'   => $a->date_of_birth?->toDateString(),
            'gender'          => $a->gender,
            'class_name'      => $a->class_name,
            'shift'           => $a->shift,
            'residence'       => $a->residence,
            'father_name'     => $a->father_name,
            'mother_name'     => $a->mother_name,
            'guardian_phone'  => $a->guardian_phone,
            'address'         => $a->address,
            'status'          => $a->status,
            'submitted_at'    => $a->created_at?->toIso8601String(),
            'photo'           => $withPhoto ? $a->photoDataUrl() : null,
        ];
    }

    private function normalisePhone(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }
        $latin = strtr($value, ['০' => '0', '১' => '1', '২' => '2', '৩' => '3', '৪' => '4',
                                '৫' => '5', '৬' => '6', '৭' => '7', '৮' => '8', '৯' => '9']);
        $digits = preg_replace('/\D/', '', $latin);
        // +8801712345678 -> 01712345678
        if (strlen($digits) === 13 && str_starts_with($digits, '880')) {
            $digits = substr($digits, 2);
        }

        return $digits;
    }

    private function clean(?string $value): ?string
    {
        $value = $value === null ? null : trim($value);

        return $value === '' ? null : $value;
    }
}

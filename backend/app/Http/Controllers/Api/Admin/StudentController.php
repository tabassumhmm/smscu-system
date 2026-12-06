<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentEnrollment;
use App\Models\User;
use App\Support\PhotoRules;
use App\Support\SchoolRules;
use App\Support\TemporaryPassword;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class StudentController extends Controller
{
    private const PER_PAGE = 15;

    // The personal, contact, admission and guardian columns of the students table
    private const STUDENT_FIELDS = [
        'full_name', 'full_name_bn', 'date_of_birth', 'gender', 'blood_group',
        'phone', 'email', 'present_address', 'permanent_address',
        'admission_date', 'previous_school', 'previous_class', 'previous_result',
        'guardian_name', 'guardian_relation', 'guardian_phone',
        'emergency_contact_name', 'emergency_contact_phone',
    ];

    // ---------- List ----------

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'q'                   => ['nullable', 'string', 'max:100'],
            'school_class_id'     => ['nullable', 'integer'],
            'section_id'          => ['nullable', 'integer'],
            'academic_session_id' => ['nullable', 'integer'],
            'status'              => ['nullable', Rule::in(['active', 'inactive'])],
            'page'                => ['nullable', 'integer', 'min:1'],
        ]);

        $query = Student::query()->with([
            'user', 'enrollments.schoolClass', 'enrollments.section', 'enrollments.academicSession',
        ]);

        // Class, section and session filters must all match the SAME enrollment
        $enrollmentFilter = collect(Arr::only($filters, ['school_class_id', 'section_id', 'academic_session_id']))
            ->filter();

        if ($enrollmentFilter->isNotEmpty()) {
            $query->whereHas('enrollments', function ($q) use ($enrollmentFilter) {
                foreach ($enrollmentFilter as $column => $value) {
                    $q->where($column, $value);
                }
            });
        }

        if (($filters['status'] ?? null) !== null) {
            $query->whereHas('user', fn ($q) => $q->where('is_active', $filters['status'] === 'active'));
        }

        // Search by name (English or Bangla) or Student ID. Escape % and _ so that
        // typing them does not match everything.
        if (! empty($filters['q'])) {
            $like = '%' . addcslashes($filters['q'], '%_\\') . '%';

            $query->where(fn ($w) => $w
                ->where('full_name', 'like', $like)
                ->orWhere('full_name_bn', 'like', $like)
                ->orWhere('student_code', 'like', $like));
        }

        // Newest first, so a student you just added is at the top
        $page = $query->orderByDesc('id')->paginate(self::PER_PAGE);

        $students = $page->getCollection()->map(function ($s) use ($enrollmentFilter) {
            // Show the enrollment that matched the filters, otherwise the newest one
            $e = $enrollmentFilter->isEmpty()
                ? $this->latestEnrollment($s)
                : $s->enrollments->first(
                    fn ($e) => $enrollmentFilter->every(fn ($value, $column) => (int) $e->{$column} === (int) $value)
                );

            return [
                'student_code' => $s->student_code,
                'full_name'    => $s->full_name,
                'full_name_bn' => $s->full_name_bn,
                'photo_url'    => $s->photo_path ? '/storage/' . $s->photo_path : null,
                'class'        => $e?->schoolClass?->name,
                'section'      => $e?->section?->name,
                'session'      => $e?->academicSession?->name,
                'roll_number'  => $e?->roll_number,
                'is_active'    => (bool) $s->user->is_active,
            ];
        })->values();

        return response()->json(['data' => [
            'students' => $students,
            'meta'     => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
                'per_page'     => $page->perPage(),
            ],
        ]]);
    }

    // ---------- One student ----------

    public function show(string $code): JsonResponse
    {
        return response()->json(['data' => $this->detail($this->findStudent($code))]);
    }

    // ---------- Create ----------

    public function store(Request $request): JsonResponse
    {
        $data  = $request->validate($this->createRules($request), $this->messages());
        $class = SchoolClass::findOrFail($data['school_class_id']);
        $group = $this->resolveGroup($class, $data['group'] ?? null);

        $password  = TemporaryPassword::generate();
        $photoPath = $request->hasFile('photo')
            ? $request->file('photo')->store('student-photos', 'public')
            : null;

        try {
            // All or nothing: the login, the profile and the enrollment are created together
            $student = DB::transaction(function () use ($data, $group, $password, $photoPath) {
                $user = User::create([
                    'role_id'   => Role::where('name', 'student')->firstOrFail()->id,
                    'name'      => $data['full_name'],
                    'login_id'  => $data['student_code'],
                    'password'  => $password,   // stored as a secure hash by the 'hashed' cast
                    'is_active' => true,
                ]);

                $student = Student::create(array_merge(Arr::only($data, self::STUDENT_FIELDS), [
                    'user_id'      => $user->id,
                    'student_code' => $data['student_code'],
                    'photo_path'   => $photoPath,
                ]));

                StudentEnrollment::create([
                    'student_id'          => $student->id,
                    'academic_session_id' => $data['academic_session_id'],
                    'school_class_id'     => $data['school_class_id'],
                    'section_id'          => $data['section_id'],
                    'roll_number'         => $data['roll_number'],
                    'shift'               => $data['shift'],
                    'group'               => $group,
                    'status'              => 'active',
                ]);

                return $student;
            });
        } catch (Throwable $e) {
            // Do not leave an orphan photograph behind if the records were not saved
            if ($photoPath) {
                Storage::disk('public')->delete($photoPath);
            }
            throw $e;
        }

        return response()->json([
            'message'     => 'Student created. The login account is ready.',
            // Shown once. Only the hash is stored, so it cannot be read again.
            'credentials' => ['login_id' => $data['student_code'], 'password' => $password],
            'data'        => $this->detail($this->findStudent($student->student_code)),
        ], 201);
    }

    // ---------- Edit ----------

    public function update(Request $request, string $code): JsonResponse
    {
        $student    = $this->findStudent($code);
        $enrollment = $this->latestEnrollment($student);

        $rules = $this->personalRules();

        if ($enrollment) {
            $rules['roll_number'] = [
                'required', 'integer', 'min:1', 'max:9999',
                Rule::unique('student_enrollments', 'roll_number')
                    ->where(fn ($q) => $q
                        ->where('academic_session_id', $enrollment->academic_session_id)
                        ->where('section_id', $enrollment->section_id))
                    ->ignore($enrollment->id),
            ];
            $rules['shift'] = ['required', Rule::in(SchoolRules::SHIFTS)];
            $rules['group'] = ['nullable', Rule::in(SchoolRules::GROUPS)];
        }

        // Student ID, class, section and session are not in the rules, so they can
        // never be changed here, even if they are sent.
        $data  = $request->validate($rules, $this->messages());
        $group = $enrollment ? $this->resolveGroup($enrollment->schoolClass, $data['group'] ?? null) : null;

        DB::transaction(function () use ($student, $enrollment, $data, $group) {
            $student->update(Arr::only($data, self::STUDENT_FIELDS));

            // The name is kept in the login account too
            $student->user->update(['name' => $data['full_name']]);

            if ($enrollment) {
                $enrollment->update([
                    'roll_number' => $data['roll_number'],
                    'shift'       => $data['shift'],
                    'group'       => $group,
                ]);
            }
        });

        return response()->json([
            'message' => 'Student updated successfully.',
            'data'    => $this->detail($this->findStudent($code)),
        ]);
    }

    // ---------- Photograph ----------

    public function photo(Request $request, string $code): JsonResponse
    {
        $student = $this->findStudent($code);

        $request->validate(['photo' => PhotoRules::rules(true)], PhotoRules::messages());

        $oldPath = $student->photo_path;
        $newPath = $request->file('photo')->store('student-photos', 'public');

        $student->update(['photo_path' => $newPath]);

        if ($oldPath && $oldPath !== $newPath) {
            Storage::disk('public')->delete($oldPath);
        }

        return response()->json([
            'message' => 'Photograph updated.',
            'data'    => $this->detail($this->findStudent($code)),
        ]);
    }

    // ---------- Activate or deactivate ----------

    public function status(Request $request, string $code): JsonResponse
    {
        $data    = $request->validate(['is_active' => ['required', 'boolean']]);
        $student = $this->findStudent($code);
        $active  = (bool) $data['is_active'];

        $student->user->update(['is_active' => $active]);

        // A deactivated student is signed out everywhere immediately
        if (! $active) {
            $student->user->tokens()->delete();
        }

        return response()->json([
            'message' => $active
                ? 'Student account activated.'
                : 'Student account deactivated. The student has been signed out.',
            'data'    => $this->detail($this->findStudent($code)),
        ]);
    }

    // ---------- Reset password ----------

    public function resetPassword(string $code): JsonResponse
    {
        $student  = $this->findStudent($code);
        $password = TemporaryPassword::generate();

        DB::transaction(function () use ($student, $password) {
            $student->user->update(['password' => $password]);
            $student->user->tokens()->delete();   // sign the student out everywhere
        });

        return response()->json([
            'message'     => 'Password reset. The student has been signed out.',
            'credentials' => ['login_id' => $student->student_code, 'password' => $password],
        ]);
    }

    // ---------- Rules ----------

    private function personalRules(): array
    {
        $phone = ['string', 'regex:' . SchoolRules::PHONE_REGEX];

        return [
            'full_name'         => ['required', 'string', 'max:150'],
            'full_name_bn'      => ['nullable', 'string', 'max:150'],
            'date_of_birth'     => ['required', 'date_format:Y-m-d', 'before:today'],
            'gender'            => ['required', Rule::in(SchoolRules::GENDERS)],
            'blood_group'       => ['nullable', Rule::in(SchoolRules::BLOOD_GROUPS)],
            'phone'             => array_merge(['required'], $phone),
            'email'             => ['nullable', 'email', 'max:255'],
            'present_address'   => ['required', 'string', 'max:500'],
            'permanent_address' => ['required', 'string', 'max:500'],
            'admission_date'    => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'previous_school'   => ['nullable', 'string', 'max:150'],
            'previous_class'    => ['nullable', 'string', 'max:100'],
            'previous_result'   => ['nullable', 'string', 'max:100'],

            'guardian_name'     => ['required', 'string', 'max:150'],
            'guardian_relation' => ['required', Rule::in(SchoolRules::RELATIONS)],
            'guardian_phone'    => array_merge(['required'], $phone),

            'emergency_contact_name'  => ['nullable', 'string', 'max:150', 'required_with:emergency_contact_phone'],
            'emergency_contact_phone' => array_merge(['nullable', 'required_with:emergency_contact_name'], $phone),
        ];
    }

    private function createRules(Request $request): array
    {
        return array_merge($this->personalRules(), [
            // One ID space: it must not clash with any student, teacher or admin login ID
            'student_code' => [
                'required', 'string', 'regex:/^[A-Za-z0-9-]{4,30}$/',
                Rule::unique('students', 'student_code'),
                Rule::unique('users', 'login_id'),
            ],

            // New students can only join the CURRENT session
            'academic_session_id' => [
                'required', 'integer',
                Rule::exists('academic_sessions', 'id')->where('is_current', true),
            ],
            'school_class_id' => ['required', 'integer', 'exists:school_classes,id'],

            // The section must belong to the chosen class
            'section_id' => [
                'required', 'integer',
                Rule::exists('sections', 'id')->where('school_class_id', $request->input('school_class_id')),
            ],

            // The roll number must be free in this section and session
            'roll_number' => [
                'required', 'integer', 'min:1', 'max:9999',
                Rule::unique('student_enrollments', 'roll_number')->where(fn ($q) => $q
                    ->where('academic_session_id', $request->input('academic_session_id'))
                    ->where('section_id', $request->input('section_id'))),
            ],
            'shift' => ['required', Rule::in(SchoolRules::SHIFTS)],
            'group' => ['nullable', Rule::in(SchoolRules::GROUPS)],

            'photo' => PhotoRules::rules(false),
        ]);
    }

    private function messages(): array
    {
        $phone = 'Enter a valid Bangladeshi mobile number, for example 01712345678.';

        return array_merge(PhotoRules::messages(), [
            'phone.regex'                           => $phone,
            'guardian_phone.regex'                  => $phone,
            'emergency_contact_phone.regex'         => $phone,
            'student_code.unique'                   => 'This ID is already in use. Please choose a different Student ID.',
            'student_code.regex'                    => 'The Student ID may contain only letters, numbers and hyphens (4 to 30 characters).',
            'academic_session_id.exists'            => 'New students can only be enrolled in the current academic session.',
            'section_id.exists'                     => 'This section does not belong to the selected class.',
            'roll_number.unique'                    => 'This roll number is already used in the selected section.',
            'date_of_birth.before'                  => 'The date of birth must be in the past.',
            'admission_date.before_or_equal'        => 'The admission date cannot be in the future.',
            'emergency_contact_name.required_with'  => 'Please enter the emergency contact name as well.',
            'emergency_contact_phone.required_with' => 'Please enter the emergency contact phone as well.',
        ]);
    }

    // A group is required from Class Nine upwards, and not used below that
    private function resolveGroup(SchoolClass $class, ?string $group): ?string
    {
        if (! SchoolRules::groupRequired($class)) {
            return null;
        }

        if (! $group) {
            throw ValidationException::withMessages([
                'group' => 'Please choose a group for ' . $class->name . '.',
            ]);
        }

        return $group;
    }

    // ---------- Helpers ----------

    private function findStudent(string $code): Student
    {
        return Student::with([
            'user', 'enrollments.schoolClass', 'enrollments.section', 'enrollments.academicSession',
        ])->where('student_code', $code)->firstOrFail();
    }

    private function latestEnrollment(Student $student): ?StudentEnrollment
    {
        return $student->enrollments->sortByDesc('academic_session_id')->first();
    }

    // Admins may see everything, including addresses
    private function detail(Student $s): array
    {
        $e = $this->latestEnrollment($s);

        return [
            'account' => [
                'login_id'   => $s->user->login_id,
                'is_active'  => (bool) $s->user->is_active,
                'created_on' => $s->created_at?->toDateString(),
            ],
            'personal' => [
                'student_code'      => $s->student_code,
                'full_name'         => $s->full_name,
                'full_name_bn'      => $s->full_name_bn,
                'date_of_birth'     => $s->date_of_birth->toDateString(),
                'gender'            => $s->gender,
                'blood_group'       => $s->blood_group,
                'phone'             => $s->phone,
                'email'             => $s->email,
                'present_address'   => $s->present_address,
                'permanent_address' => $s->permanent_address,
                'photo_url'         => $s->photo_path ? '/storage/' . $s->photo_path : null,
            ],
            'academic' => [
                'session'         => $e?->academicSession?->name,
                'class'           => $e?->schoolClass?->name,
                'section'         => $e?->section?->name,
                'roll_number'     => $e?->roll_number,
                'shift'           => $e?->shift,
                'group'           => $e?->group,
                'group_required'  => $e ? SchoolRules::groupRequired($e->schoolClass) : false,
                'admission_date'  => $s->admission_date->toDateString(),
                'previous_school' => $s->previous_school,
                'previous_class'  => $s->previous_class,
                'previous_result' => $s->previous_result,
            ],
            'guardian' => [
                'guardian_name'           => $s->guardian_name,
                'guardian_relation'       => $s->guardian_relation,
                'guardian_phone'          => $s->guardian_phone,
                'emergency_contact_name'  => $s->emergency_contact_name,
                'emergency_contact_phone' => $s->emergency_contact_phone,
            ],
            'enrollments' => $s->enrollments
                ->sortByDesc('academic_session_id')
                ->map(fn ($x) => [
                    'session'     => $x->academicSession->name,
                    'class'       => $x->schoolClass->name,
                    'section'     => $x->section->name,
                    'roll_number' => $x->roll_number,
                    'shift'       => $x->shift,
                    'group'       => $x->group,
                    'status'      => $x->status,
                ])->values(),
        ];
    }
}
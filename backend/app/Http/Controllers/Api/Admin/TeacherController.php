<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Teacher;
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
use Throwable;

class TeacherController extends Controller
{
    private const PER_PAGE = 15;

    // The profile columns of the teachers table that an admin may change
    private const TEACHER_FIELDS = ['email', 'phone', 'address', 'designation', 'department'];

    // ---------- List ----------

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'q'      => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
            'page'   => ['nullable', 'integer', 'min:1'],
        ]);

        $query = Teacher::query()->with([
            'user', 'assignments.schoolClass', 'assignments.section', 'assignments.subject',
        ]);

        if (($filters['status'] ?? null) !== null) {
            $query->whereHas('user', fn ($q) => $q->where('is_active', $filters['status'] === 'active'));
        }

        // Search by name, Teacher ID, email or phone. Escape % and _ so that
        // typing them does not match everything.
        if (! empty($filters['q'])) {
            $like = '%' . addcslashes($filters['q'], '%_\\') . '%';

            $query->where(fn ($w) => $w
                ->where('teacher_code', 'like', $like)
                ->orWhere('email', 'like', $like)
                ->orWhere('phone', 'like', $like)
                ->orWhereHas('user', fn ($u) => $u->where('name', 'like', $like)));
        }

        // Newest first, so a teacher you just added is at the top
        $page = $query->orderByDesc('id')->paginate(self::PER_PAGE);

        $teachers = $page->getCollection()->map(fn ($t) => [
            'teacher_code' => $t->teacher_code,
            'name'         => $t->user->name,
            'photo_url'    => $t->photo_path ? '/storage/' . $t->photo_path : null,
            'email'        => $t->email,
            'phone'        => $t->phone,
            'designation'  => $t->designation,
            'department'   => $t->department,
            'classes'      => $t->assignments
                ->map(fn ($a) => $a->schoolClass->name . ' ' . $a->section->name)
                ->unique()->values(),
            'subjects'     => $t->assignments->pluck('subject.name')->unique()->values(),
            'is_active'    => (bool) $t->user->is_active,
        ])->values();

        return response()->json(['data' => [
            'teachers' => $teachers,
            'meta'     => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
                'per_page'     => $page->perPage(),
            ],
        ]]);
    }

    // ---------- One teacher ----------

    public function show(string $code): JsonResponse
    {
        return response()->json(['data' => $this->detail($this->findTeacher($code))]);
    }

    // ---------- Create ----------

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->createRules(), $this->messages());

        $password  = TemporaryPassword::generate();
        $photoPath = $request->hasFile('photo')
            ? $request->file('photo')->store('teacher-photos', 'public')
            : null;

        try {
            // All or nothing: the login and the profile are created together
            $teacher = DB::transaction(function () use ($data, $password, $photoPath) {
                $user = User::create([
                    'role_id'   => Role::where('name', 'teacher')->firstOrFail()->id,
                    'name'      => $data['name'],
                    'login_id'  => $data['teacher_code'],
                    'email'     => $data['email'],
                    'password'  => $password,   // stored as a secure hash by the 'hashed' cast
                    'is_active' => true,
                ]);

                return Teacher::create(array_merge(Arr::only($data, self::TEACHER_FIELDS), [
                    'user_id'      => $user->id,
                    'teacher_code' => $data['teacher_code'],
                    'photo_path'   => $photoPath,
                ]));
            });
        } catch (Throwable $e) {
            // Do not leave an orphan photograph behind if the records were not saved
            if ($photoPath) {
                Storage::disk('public')->delete($photoPath);
            }
            throw $e;
        }

        return response()->json([
            'message'     => 'Teacher created. The login account is ready.',
            // Shown once. Only the hash is stored, so it cannot be read again.
            'credentials' => ['login_id' => $data['teacher_code'], 'password' => $password],
            'data'        => $this->detail($this->findTeacher($teacher->teacher_code)),
        ], 201);
    }

    // ---------- Edit ----------

    public function update(Request $request, string $code): JsonResponse
    {
        $teacher = $this->findTeacher($code);

        // The Teacher ID is not in the rules, so it can never be changed here,
        // even if it is sent. The same is true for the role and any other field.
        $data = $request->validate($this->profileRules($teacher->user_id), $this->messages());

        DB::transaction(function () use ($teacher, $data) {
            $teacher->update(Arr::only($data, self::TEACHER_FIELDS));

            // The name and email are kept in the login account too
            $teacher->user->update(['name' => $data['name'], 'email' => $data['email']]);
        });

        return response()->json([
            'message' => 'Teacher updated successfully.',
            'data'    => $this->detail($this->findTeacher($code)),
        ]);
    }

    // ---------- Photograph ----------

    public function photo(Request $request, string $code): JsonResponse
    {
        $teacher = $this->findTeacher($code);

        $request->validate(['photo' => PhotoRules::rules(true)], PhotoRules::messages());

        $oldPath = $teacher->photo_path;
        $newPath = $request->file('photo')->store('teacher-photos', 'public');

        $teacher->update(['photo_path' => $newPath]);

        if ($oldPath && $oldPath !== $newPath) {
            Storage::disk('public')->delete($oldPath);
        }

        return response()->json([
            'message' => 'Photograph updated.',
            'data'    => $this->detail($this->findTeacher($code)),
        ]);
    }

    // ---------- Activate or deactivate ----------

    public function status(Request $request, string $code): JsonResponse
    {
        $data    = $request->validate(['is_active' => ['required', 'boolean']]);
        $teacher = $this->findTeacher($code);
        $active  = (bool) $data['is_active'];

        $teacher->user->update(['is_active' => $active]);

        // A deactivated teacher is signed out everywhere immediately
        if (! $active) {
            $teacher->user->tokens()->delete();
        }

        return response()->json([
            'message' => $active
                ? 'Teacher account activated.'
                : 'Teacher account deactivated. The teacher has been signed out.',
            'data'    => $this->detail($this->findTeacher($code)),
        ]);
    }

    // ---------- Reset password ----------

    public function resetPassword(string $code): JsonResponse
    {
        $teacher  = $this->findTeacher($code);
        $password = TemporaryPassword::generate();

        DB::transaction(function () use ($teacher, $password) {
            $teacher->user->update(['password' => $password]);
            $teacher->user->tokens()->delete();   // sign the teacher out everywhere
        });

        return response()->json([
            'message'     => 'Password reset. The teacher has been signed out.',
            'credentials' => ['login_id' => $teacher->teacher_code, 'password' => $password],
        ]);
    }

    // ---------- Rules ----------

    private function profileRules(?int $ignoreUserId = null): array
    {
        return [
            'name'        => ['required', 'string', 'max:150'],
            'email'       => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($ignoreUserId)],
            'phone'       => ['required', 'string', 'regex:' . SchoolRules::PHONE_REGEX],
            'address'     => ['nullable', 'string', 'max:500'],
            'designation' => ['required', 'string', 'max:100'],
            'department'  => ['required', 'string', 'max:100'],
        ];
    }

    private function createRules(): array
    {
        return array_merge($this->profileRules(), [
            // One ID space: it must not clash with any student, teacher or admin login ID
            'teacher_code' => [
                'required', 'string', 'regex:/^[A-Za-z0-9-]{4,30}$/',
                Rule::unique('teachers', 'teacher_code'),
                Rule::unique('users', 'login_id'),
            ],
            'photo' => PhotoRules::rules(false),
        ]);
    }

    private function messages(): array
    {
        return array_merge(PhotoRules::messages(), [
            'phone.regex'          => 'Enter a valid Bangladeshi mobile number, for example 01712345678.',
            'email.unique'         => 'This email address is already used by another account.',
            'teacher_code.unique'  => 'This ID is already in use. Please choose a different Teacher ID.',
            'teacher_code.regex'   => 'The Teacher ID may contain only letters, numbers and hyphens (4 to 30 characters).',
        ]);
    }

    // ---------- Helpers ----------

    private function findTeacher(string $code): Teacher
    {
        return Teacher::with([
            'user', 'assignments.schoolClass', 'assignments.section',
            'assignments.subject', 'assignments.academicSession',
        ])->where('teacher_code', $code)->firstOrFail();
    }

    // Admins may see everything about a teacher
    private function detail(Teacher $t): array
    {
        return [
            'account' => [
                'login_id'   => $t->user->login_id,
                'is_active'  => (bool) $t->user->is_active,
                'created_on' => $t->created_at?->toDateString(),
            ],
            'personal' => [
                'teacher_code' => $t->teacher_code,
                'name'         => $t->user->name,
                'email'        => $t->email,
                'phone'        => $t->phone,
                'address'      => $t->address,
                'designation'  => $t->designation,
                'department'   => $t->department,
                'photo_url'    => $t->photo_path ? '/storage/' . $t->photo_path : null,
            ],
            'assignments' => $t->assignments
                ->sortBy(fn ($a) => sprintf(
                    '%03d-%s-%s', $a->schoolClass->display_order, $a->section->name, $a->subject->name
                ))
                ->map(fn ($a) => [
                    'session' => $a->academicSession->name,
                    'class'   => $a->schoolClass->name,
                    'section' => $a->section->name,
                    'subject' => $a->subject->name,
                ])->values(),
        ];
    }
}
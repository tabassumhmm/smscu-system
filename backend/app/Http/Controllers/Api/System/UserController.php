<?php

namespace App\Http\Controllers\Api\System;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\User;
use App\Support\TemporaryPassword;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

// System Admin: User & Role Management.
//
// Rules (all checked here on the server, not only hidden in the page):
// - Only School Admin accounts are created here. Students and teachers are created in the School Admin portal.
// - Roles can only be switched between School Admin and Super Admin, and only for administrator accounts.
//   Student and teacher accounts keep their role (they are linked to a student or teacher record).
// - Nobody can change their own role or deactivate themselves.
// - The last active Super Admin can never be demoted or deactivated.
// - Changing a role and resetting a password need the Super Admin's own password.
// - Passwords are hashed by the User model and never shown; a reset makes a new one-time password.
class UserController extends Controller
{
    private const PORTAL_ROLES = ['student', 'teacher', 'school_admin', 'super_admin'];

    private const ADMIN_ROLES = ['school_admin', 'super_admin'];

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q'      => ['nullable', 'string', 'max:100'],
            'role'   => ['nullable', Rule::in(self::PORTAL_ROLES)],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
            'page'   => ['nullable', 'integer', 'min:1'],
        ]);

        $users = User::with('role')
            ->when($data['q'] ?? null, function ($query, $q) {
                $like = '%' . $q . '%';
                $query->where(fn ($w) => $w->where('name', 'like', $like)
                    ->orWhere('login_id', 'like', $like)
                    ->orWhere('email', 'like', $like));
            })
            ->when($data['role'] ?? null, fn ($query, $role) => $query->whereHas('role', fn ($r) => $r->where('name', $role)))
            ->when($data['status'] ?? null, fn ($query, $status) => $query->where('is_active', $status === 'active'))
            ->orderBy('name')->orderBy('id')
            ->paginate(15);

        $lastSuperAdminId = $this->lastActiveSuperAdminId();

        return response()->json([
            'data' => [
                'users' => collect($users->items())
                    ->map(fn (User $u) => $this->row($u, $request->user(), $lastSuperAdminId))->values(),
                'roles'          => Role::whereIn('name', self::PORTAL_ROLES)->orderBy('id')->get(['name', 'display_name']),
                'assignable'     => Role::whereIn('name', self::ADMIN_ROLES)->orderBy('id')->get(['name', 'display_name']),
                'meta'  => [
                    'current_page' => $users->currentPage(),
                    'last_page'    => $users->lastPage(),
                    'total'        => $users->total(),
                    'from'         => $users->firstItem(),
                    'to'           => $users->lastItem(),
                ],
            ],
        ]);
    }

    // ---------- Create a School Admin ----------

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name'  => ['required', 'string', 'max:150'],
            'email' => ['nullable', 'email', 'max:255', 'unique:users,email'],
        ], [
            'email.unique' => 'An account with this email already exists.',
        ]);

        // Duplicate guard: the same name as an existing administrator (for example a double click)
        $duplicate = User::whereRaw('LOWER(name) = ?', [mb_strtolower(trim($data['name']))])
            ->whereHas('role', fn ($r) => $r->whereIn('name', self::ADMIN_ROLES))
            ->first();
        if ($duplicate) {
            throw ValidationException::withMessages([
                'name' => "An administrator with this name already exists ({$duplicate->login_id}).",
            ]);
        }

        $role     = Role::where('name', 'school_admin')->firstOrFail();
        $password = TemporaryPassword::generate();

        $user = DB::transaction(fn () => User::create([
            'role_id'   => $role->id,
            'name'      => trim($data['name']),
            'login_id'  => $this->nextAdminLoginId(),
            'email'     => $data['email'] ?? null,
            'password'  => $password,             // hashed by the User model's "hashed" cast
            'is_active' => true,
        ]));

        ActivityLog::record($request, 'admin.created', "Created School Admin account {$user->login_id} for {$user->name}.", $user, $this->label($user));

        return response()->json([
            'message'     => 'School Admin account created.',
            'data'        => $this->row($user->load('role'), $request->user(), $this->lastActiveSuperAdminId()),
            'credentials' => ['login_id' => $user->login_id, 'password' => $password],
        ], 201);
    }

    // ---------- Edit an administrator's name and email ----------

    public function update(Request $request, int $id): JsonResponse
    {
        $user = User::with('role')->findOrFail($id);

        if (! in_array($user->role?->name, self::ADMIN_ROLES, true)) {
            abort(422, 'Only administrator accounts are edited here. Students and teachers are edited in the School Admin portal.');
        }

        $data = $request->validate([
            'name'  => ['required', 'string', 'max:150'],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
        ], [
            'email.unique' => 'An account with this email already exists.',
        ]);

        $before = $user->only(['name', 'email']);
        $user->update(['name' => trim($data['name']), 'email' => $data['email'] ?? null]);

        if ($before !== $user->only(['name', 'email'])) {
            ActivityLog::record($request, 'user.updated', "Edited the details of {$user->login_id}.", $user, $this->label($user), [
                'from' => $before, 'to' => $user->only(['name', 'email']),
            ]);
        }

        return response()->json([
            'message' => 'Account updated.',
            'data'    => $this->row($user->fresh('role'), $request->user(), $this->lastActiveSuperAdminId()),
        ]);
    }

    // ---------- Change role: School Admin <-> Super Admin ----------

    public function role(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'role'             => ['required', Rule::in(self::ADMIN_ROLES)],
            'current_password' => ['required', 'string'],
        ]);
        $this->confirmPassword($request, $data['current_password']);

        $user = DB::transaction(function () use ($request, $id, $data) {
            $user = User::with('role')->lockForUpdate()->findOrFail($id);
            $from = $user->role?->name;

            if ($user->id === $request->user()->id) {
                throw ValidationException::withMessages(['role' => 'You cannot change your own role.']);
            }
            if (! in_array($from, self::ADMIN_ROLES, true)) {
                throw ValidationException::withMessages(['role' => 'Only administrator accounts can change role. Student and teacher accounts keep their role.']);
            }
            if ($from === $data['role']) {
                throw ValidationException::withMessages(['role' => 'This account already has that role.']);
            }
            if ($from === 'super_admin' && $this->isLastActiveSuperAdmin($user)) {
                throw ValidationException::withMessages(['role' => 'This is the last active Super Admin. Make another Super Admin first.']);
            }

            $user->update(['role_id' => Role::where('name', $data['role'])->value('id')]);
            $user->tokens()->delete(); // signs the user out, so the new role starts at the next login

            return $user->fresh('role');
        });

        $label = $user->role?->display_name ?? $data['role'];
        ActivityLog::record($request, 'user.role_changed', "Changed the role of {$user->login_id} to {$label}.", $user, $this->label($user), [
            'to' => $data['role'],
        ]);

        return response()->json([
            'message' => "Role changed to {$label}. The user has been signed out.",
            'data'    => $this->row($user, $request->user(), $this->lastActiveSuperAdminId()),
        ]);
    }

    // ---------- Activate / deactivate ----------

    public function status(Request $request, int $id): JsonResponse
    {
        $data   = $request->validate(['is_active' => ['required', 'boolean']]);
        $active = (bool) $data['is_active'];

        $user = DB::transaction(function () use ($request, $id, $active) {
            $user = User::with('role')->lockForUpdate()->findOrFail($id);

            if ($user->id === $request->user()->id) {
                throw ValidationException::withMessages(['account' => 'You cannot deactivate your own account.']);
            }
            if (! $active && $this->isLastActiveSuperAdmin($user)) {
                throw ValidationException::withMessages(['account' => 'This is the last active Super Admin and cannot be deactivated.']);
            }

            $user->update(['is_active' => $active]);
            if (! $active) {
                $user->tokens()->delete(); // signed out everywhere immediately
            }

            return $user;
        });

        ActivityLog::record(
            $request, $active ? 'user.activated' : 'user.deactivated',
            ($active ? 'Activated' : 'Deactivated') . " the account {$user->login_id}.",
            $user, $this->label($user),
        );

        return response()->json([
            'message' => $active ? 'Account activated.' : 'Account deactivated. The user has been signed out.',
            'data'    => $this->row($user->fresh('role'), $request->user(), $this->lastActiveSuperAdminId()),
        ]);
    }

    // ---------- Reset password (one-time password, shown once) ----------

    public function resetPassword(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['current_password' => ['required', 'string']]);
        $this->confirmPassword($request, $data['current_password']);

        $user = User::findOrFail($id);
        if ($user->id === $request->user()->id) {
            throw ValidationException::withMessages(['account' => 'Use Change Password for your own account.']);
        }

        $password = TemporaryPassword::generate();
        DB::transaction(function () use ($user, $password) {
            $user->update(['password' => $password]);  // hashed by the model
            $user->tokens()->delete();
        });

        // The new password is NOT written to the log
        ActivityLog::record($request, 'user.password_reset', "Reset the password of {$user->login_id}.", $user, $this->label($user));

        return response()->json([
            'message'     => 'Password reset. The user has been signed out.',
            'credentials' => ['login_id' => $user->login_id, 'password' => $password],
        ]);
    }

    // ---------- Helpers ----------

    private function confirmPassword(Request $request, string $password): void
    {
        if (! Hash::check($password, $request->user()->password)) {
            throw ValidationException::withMessages(['current_password' => 'Your password is not correct.']);
        }
    }

    private function lastActiveSuperAdminId(): ?int
    {
        $ids = User::where('is_active', true)
            ->whereHas('role', fn ($r) => $r->where('name', 'super_admin'))
            ->limit(2)->pluck('id');

        return $ids->count() === 1 ? $ids->first() : null;
    }

    private function isLastActiveSuperAdmin(User $user): bool
    {
        return $user->role?->name === 'super_admin'
            && $user->is_active
            && $this->lastActiveSuperAdminId() === $user->id;
    }

    private function nextAdminLoginId(): string
    {
        $prefix = 'ADM-' . now()->year . '-';
        $last   = User::where('login_id', 'like', $prefix . '%')->lockForUpdate()->pluck('login_id')
            ->map(fn ($loginId) => (int) substr($loginId, strlen($prefix)))
            ->max() ?? 0;

        return $prefix . str_pad((string) ($last + 1), 3, '0', STR_PAD_LEFT);
    }

    private function label(User $user): string
    {
        return $user->login_id . ' (' . $user->name . ')';
    }

    private function row(User $user, User $me, ?int $lastSuperAdminId): array
    {
        $role    = $user->role?->name;
        $isMe    = $user->id === $me->id;
        $isAdmin = in_array($role, self::ADMIN_ROLES, true);
        $isLast  = $user->id === $lastSuperAdminId;

        return [
            'id'         => $user->id,
            'name'       => $user->name,
            'login_id'   => $user->login_id,
            'email'      => $user->email,
            'role'       => $role,
            'role_label' => $user->role?->display_name ?? 'No role',
            'is_active'  => (bool) $user->is_active,
            'is_me'      => $isMe,
            'is_last_super_admin' => $isLast,
            'created_on' => $user->created_at?->toDateString(),
            // The page uses these to show buttons; the server checks the same rules again
            'can_edit'        => $isAdmin,
            'can_change_role' => $isAdmin && ! $isMe && ! $isLast,
            'can_toggle'      => ! $isMe && ! ($isLast && $user->is_active),
            'can_reset'       => ! $isMe,
        ];
    }
}

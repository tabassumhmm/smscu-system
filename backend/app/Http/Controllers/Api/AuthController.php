<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'login_id' => ['required', 'string', 'max:50'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ]);

        $user = User::with('role')->where('login_id', $data['login_id'])->first();

        // Same message for "no such ID" and "wrong password" on purpose
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Invalid Student ID or password.'], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'message' => 'This account is disabled. Please contact the school office.',
            ], 403);
        }

        // "Remember me" = a longer-lived token
        $expiresAt = ($data['remember'] ?? false) ? now()->addDays(30) : now()->addHours(8);

        $token = $user->createToken('student-portal', ['*'], $expiresAt);

        return response()->json([
            'token'      => $token->plainTextToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'user'       => $this->userPayload($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $this->userPayload($request->user()->load('role')),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        // Delete only the token used for this request
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }

    // Only send what the frontend needs. Never the password hash.
    private function userPayload(User $user): array
    {
        return [
            'id'         => $user->id,
            'name'       => $user->name,
            'login_id'   => $user->login_id,
            'role'       => $user->role?->name,
            'role_label' => $user->role?->display_name,
        ];
    }
}
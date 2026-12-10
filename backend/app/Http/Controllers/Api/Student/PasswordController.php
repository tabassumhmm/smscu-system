<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class PasswordController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => [
                'required', 'string', 'confirmed', 'different:current_password',
                Password::min(8)->letters()->mixedCase()->numbers(),
            ],
        ], [
            'password.different' => 'The new password must be different from your current password.',
            'password.confirmed' => 'The two new passwords do not match.',
        ]);

        $user = $request->user();

        // Check the current password. 422 (not 401), so the page shows the error
        // instead of treating it as an expired login.
        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => 'Your current password is incorrect.',
            ]);
        }

        // The 'hashed' cast in the User model stores this securely
        $user->password = $data['password'];
        $user->save();

        // Log out every OTHER device. The current session stays signed in.
        $user->tokens()
            ->where('id', '!=', $request->user()->currentAccessToken()->id)
            ->delete();

        return response()->json([
            'message' => 'Your password was changed. Other devices have been signed out.',
        ]);
    }
}

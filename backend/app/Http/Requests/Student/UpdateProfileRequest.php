<?php

namespace App\Http\Requests\Student;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        // The route is already protected by auth and the student role middleware
        return true;
    }

    // ONLY these four fields can ever be changed by a student.
    public function rules(): array
    {
        return [
            'phone' => [
                'sometimes', 'nullable', 'string',
                // Bangladeshi mobile: 01XXXXXXXXX, optionally with +88 or 88 in front
                'regex:/^(?:\+?88)?01[3-9]\d{8}$/',
            ],
            'email'             => ['sometimes', 'nullable', 'email', 'max:255'],
            'present_address'   => ['sometimes', 'nullable', 'string', 'max:500'],
            'permanent_address' => ['sometimes', 'nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex' => 'Enter a valid Bangladeshi mobile number, for example 01712345678.',
            'email.email' => 'Enter a valid email address.',
        ];
    }
}
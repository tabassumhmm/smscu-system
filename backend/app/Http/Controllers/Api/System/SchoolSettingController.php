<?php

namespace App\Http\Controllers\Api\System;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\SchoolSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

// System Admin: School Information page
class SchoolSettingController extends Controller
{
    private const FIELDS = [
        'name', 'name_bn', 'address', 'address_bn', 'contact_number',
        'email', 'website_url', 'description',
    ];

    public function show(): JsonResponse
    {
        $setting = SchoolSetting::current();

        return response()->json(['data' => $this->payload($setting)]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name'           => ['required', 'string', 'max:150'],
            'name_bn'        => ['nullable', 'string', 'max:150'],
            'address'        => ['required', 'string', 'max:255'],
            'address_bn'     => ['nullable', 'string', 'max:255'],
            // Bangladeshi numbers, separated by commas, e.g. "01309-136253, 01712-638307"
            'contact_number' => ['required', 'string', 'max:100', 'regex:/^[0-9+\-\s,()]+$/'],
            'email'          => ['nullable', 'email', 'max:255'],
            'website_url'    => ['nullable', 'url:http,https', 'max:255'],
            'description'    => ['nullable', 'string', 'max:2000'],
        ], [
            'contact_number.regex' => 'Use only digits, spaces, + - ( ) and commas between numbers.',
        ]);

        $setting = SchoolSetting::current();
        $before  = $setting->exists ? $setting->only(self::FIELDS) : [];

        $setting->fill($data);
        $setting->updated_by = $request->user()->id;
        $setting->save();

        // Record only the fields that really changed
        $changed = [];
        foreach (self::FIELDS as $field) {
            if (($before[$field] ?? null) !== ($setting->{$field} ?? null)) {
                $changed[$field] = ['from' => $before[$field] ?? null, 'to' => $setting->{$field}];
            }
        }

        if ($changed) {
            ActivityLog::record(
                $request, 'school.updated',
                'Updated school information: ' . implode(', ', array_keys($changed)) . '.',
                $setting, $setting->name, ['changes' => $changed],
            );
        }

        return response()->json([
            'message' => $changed ? 'School information saved.' : 'Nothing was changed.',
            'data'    => $this->payload($setting->fresh('updatedBy')),
        ]);
    }

    // Logo: JPG, PNG or WEBP only (no SVG, which can carry scripts), at most 1 MB
    public function logo(Request $request): JsonResponse
    {
        $request->validate([
            'logo' => [
                'required', 'file',
                'mimes:jpg,jpeg,png,webp',     // checked against the real file content
                'max:1024',                     // kilobytes
                'dimensions:min_width=64,min_height=64,max_width=2000,max_height=2000',
            ],
        ], [
            'logo.mimes'      => 'The logo must be a JPG, PNG or WEBP image.',
            'logo.max'        => 'The logo must not be larger than 1 MB.',
            'logo.dimensions' => 'The logo must be between 64 x 64 and 2000 x 2000 pixels.',
            'logo.uploaded'   => 'The logo could not be uploaded. Please choose a file smaller than 1 MB.',
        ]);

        $setting = SchoolSetting::current();
        $oldPath = $setting->logo_path;

        // A random file name is chosen by Laravel; the user's file name is never used
        $setting->logo_path  = $request->file('logo')->store('school', 'public');
        $setting->updated_by = $request->user()->id;
        $setting->save();

        if ($oldPath && $oldPath !== $setting->logo_path) {
            Storage::disk('public')->delete($oldPath);
        }

        ActivityLog::record($request, 'school.logo_updated', 'Uploaded a new school logo.', $setting, $setting->name);

        return response()->json([
            'message' => 'Logo uploaded.',
            'data'    => $this->payload($setting->fresh('updatedBy')),
        ]);
    }

    public function removeLogo(Request $request): JsonResponse
    {
        $setting = SchoolSetting::current();

        if ($setting->exists && $setting->logo_path) {
            Storage::disk('public')->delete($setting->logo_path);
            $setting->update(['logo_path' => null, 'updated_by' => $request->user()->id]);
            ActivityLog::record($request, 'school.logo_updated', 'Removed the uploaded logo (the default logo is shown again).', $setting, $setting->name);
        }

        return response()->json([
            'message' => 'The default logo is used again.',
            'data'    => $this->payload($setting->fresh('updatedBy') ?? $setting),
        ]);
    }

    private function payload(SchoolSetting $setting): array
    {
        return $setting->toPublicArray() + [
            'saved'      => $setting->exists,
            'updated_at' => $setting->updated_at?->toDateTimeString(),
            'updated_by' => $setting->updatedBy?->name,
        ];
    }
}

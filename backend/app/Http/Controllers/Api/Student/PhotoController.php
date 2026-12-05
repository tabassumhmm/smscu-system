<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PhotoController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $request->validate([
            'photo' => [
                'required', 'file',
                'mimes:jpg,jpeg,png',   // checked against the real file content
                'max:2048',             // kilobytes, so 2 MB
                'dimensions:min_width=150,min_height=150,max_width=5000,max_height=5000',
            ],
        ], [
            'photo.required'   => 'Please choose a photo to upload.',
            'photo.uploaded'   => 'The photo could not be uploaded. Please choose a file smaller than 2 MB.',
            'photo.mimes'      => 'The photo must be a JPG or PNG image.',
            'photo.max'        => 'The photo must not be larger than 2 MB.',
            'photo.dimensions' => 'The photo must be at least 150 x 150 pixels and no larger than 5000 x 5000 pixels.',
        ]);

        // The student is found from the login token, never from the request
        $student = $request->user()->student()->firstOrFail();
        $oldPath = $student->photo_path;

        // Laravel generates a random file name. The student's own file name is never used.
        $newPath = $request->file('photo')->store('student-photos', 'public');

        $student->update(['photo_path' => $newPath]);

        // Remove the previous photo so old files do not pile up
        if ($oldPath && $oldPath !== $newPath) {
            Storage::disk('public')->delete($oldPath);
        }

        return response()->json([
            'message' => 'Your photograph was updated.',
            'data'    => ['photo_url' => '/storage/' . $newPath],
        ]);
    }
}
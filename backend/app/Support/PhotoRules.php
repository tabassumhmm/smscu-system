<?php

namespace App\Support;

// The same photograph rules everywhere a photo is uploaded by an admin
final class PhotoRules
{
    public static function rules(bool $required): array
    {
        return [
            $required ? 'required' : 'nullable',
            'file',
            'mimes:jpg,jpeg,png',   // checked against the real file content
            'max:2048',             // kilobytes, so 2 MB
            'dimensions:min_width=150,min_height=150,max_width=5000,max_height=5000',
        ];
    }

    public static function messages(): array
    {
        return [
            'photo.required'   => 'Please choose a photo to upload.',
            'photo.uploaded'   => 'The photo could not be uploaded. Please choose a file smaller than 2 MB.',
            'photo.mimes'      => 'The photo must be a JPG or PNG image.',
            'photo.max'        => 'The photo must not be larger than 2 MB.',
            'photo.dimensions' => 'The photo must be at least 150 x 150 pixels and no larger than 5000 x 5000 pixels.',
        ];
    }
}
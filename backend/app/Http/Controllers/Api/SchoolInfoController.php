<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SchoolSetting;
use Illuminate\Http\JsonResponse;

// Public (no login): the website and the portals read the school's name, logo and contact details here.
class SchoolInfoController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json(['data' => SchoolSetting::current()->toPublicArray()]);
    }
}

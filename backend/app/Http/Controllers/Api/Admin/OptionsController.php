<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicSession;
use App\Models\SchoolClass;
use App\Support\SchoolRules;
use Illuminate\Http\JsonResponse;

class OptionsController extends Controller
{
    // Reference data for the admin forms and filters
    public function index(): JsonResponse
    {
        $sessions = AcademicSession::orderByDesc('name')->get()
            ->map(fn ($s) => [
                'id'         => $s->id,
                'name'       => $s->name,
                'is_current' => (bool) $s->is_current,
            ])->values();

        $classes = SchoolClass::with(['sections' => fn ($q) => $q->orderBy('name')])
            ->orderBy('display_order')->get()
            ->map(fn ($c) => [
                'id'             => $c->id,
                'name'           => $c->name,
                'display_order'  => $c->display_order,
                'group_required' => SchoolRules::groupRequired($c),
                'sections'       => $c->sections->map(fn ($s) => [
                    'id'   => $s->id,
                    'name' => $s->name,
                ])->values(),
            ])->values();

        return response()->json(['data' => [
            'sessions'     => $sessions,
            'classes'      => $classes,
            'shifts'       => SchoolRules::SHIFTS,
            'groups'       => SchoolRules::GROUPS,
            'genders'      => SchoolRules::GENDERS,
            'blood_groups' => SchoolRules::BLOOD_GROUPS,
            'relations'    => SchoolRules::RELATIONS,
        ]]);
    }
}
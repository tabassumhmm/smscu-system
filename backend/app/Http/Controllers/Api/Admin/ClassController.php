<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\SchoolClass;
use App\Support\SchoolRules;
use App\Support\SectionCounts;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ClassController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => [
            'session' => SectionCounts::currentSession()?->name,
            'classes' => $this->payloads(SchoolClass::query()),
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $data  = $request->validate($this->rules(null), $this->messages());
        $class = SchoolClass::create([
            'name'          => $data['name'],
            'display_order' => $data['display_order'],
        ]);

        return response()->json([
            'message' => 'Class created. It is now available in the student and assignment forms.',
            'data'    => $this->payloads(SchoolClass::whereKey($class->id))->first(),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $class = SchoolClass::findOrFail($id);
        $data  = $request->validate($this->rules($class->id), $this->messages());

        $class->update([
            'name'          => $data['name'],
            'display_order' => $data['display_order'],
        ]);

        return response()->json([
            'message' => 'Class updated successfully.',
            'data'    => $this->payloads(SchoolClass::whereKey($class->id))->first(),
        ]);
    }

    private function rules(?int $ignoreId): array
    {
        return [
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('school_classes', 'name')->ignore($ignoreId),
            ],
            // The display order controls how classes are sorted in every list
            'display_order' => [
                'required', 'integer', 'min:1', 'max:30',
                Rule::unique('school_classes', 'display_order')->ignore($ignoreId),
            ],
        ];
    }

    private function messages(): array
    {
        return [
            'name.unique'          => 'A class with this name already exists.',
            'display_order.unique' => 'Another class already uses this display order. Choose a different number.',
            'display_order.min'    => 'The display order must be between 1 and 30.',
            'display_order.max'    => 'The display order must be between 1 and 30.',
        ];
    }

    // Classes with their sections, subjects and student counts
    private function payloads($query)
    {
        $counts = SectionCounts::forCurrentSession();

        return $query
            ->with([
                'sections' => fn ($q) => $q->orderBy('name'),
                'subjects' => fn ($q) => $q->orderBy('id'),
            ])
            ->orderBy('display_order')
            ->get()
            ->map(function ($c) use ($counts) {
                $sections = $c->sections->map(fn ($s) => [
                    'id'            => $s->id,
                    'name'          => $s->name,
                    'student_count' => $counts->get($s->id, 0),
                ])->values();

                return [
                    'id'             => $c->id,
                    'name'           => $c->name,
                    'display_order'  => $c->display_order,
                    'group_required' => SchoolRules::groupRequired($c),
                    'student_count'  => $sections->sum('student_count'),
                    'sections'       => $sections,
                    'subjects'       => $c->subjects->map(fn ($s) => [
                        'id'      => $s->id,
                        'name'    => $s->name,
                        'name_bn' => $s->name_bn,
                        'code'    => $s->code,
                    ])->values(),
                ];
            })
            ->values();
    }
}
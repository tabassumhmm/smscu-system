<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Section;
use App\Support\SectionCounts;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;

class SectionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate(['school_class_id' => ['nullable', 'integer']]);
        $counts  = SectionCounts::forCurrentSession();

        $sections = Section::with('schoolClass')
            ->when(! empty($filters['school_class_id']), fn ($q) => $q->where('school_class_id', $filters['school_class_id']))
            ->get()
            ->sortBy(fn ($s) => sprintf('%03d-%s', $s->schoolClass->display_order, $s->name))
            ->map(fn ($s) => $this->payload($s, $counts))
            ->values();

        return response()->json(['data' => [
            'session'  => SectionCounts::currentSession()?->name,
            'sections' => $sections,
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'school_class_id' => ['required', 'integer', 'exists:school_classes,id'],
            'name'            => $this->nameRules($request->input('school_class_id'), null),
        ], $this->messages());

        $section = Section::create($data);

        return response()->json([
            'message' => 'Section created. It is now available in the student and assignment forms.',
            'data'    => $this->payload($section->load('schoolClass'), SectionCounts::forCurrentSession()),
        ], 201);
    }

    // Only the name can change. A section can never move to another class,
    // because students, teachers and routines depend on that link.
    public function update(Request $request, int $id): JsonResponse
    {
        $section = Section::with('schoolClass')->findOrFail($id);

        $data = $request->validate([
            'name' => $this->nameRules($section->school_class_id, $section->id),
        ], $this->messages());

        $section->update(['name' => $data['name']]);

        return response()->json([
            'message' => 'Section updated successfully.',
            'data'    => $this->payload($section->fresh('schoolClass'), SectionCounts::forCurrentSession()),
        ]);
    }

    private function nameRules($classId, ?int $ignoreId): array
    {
        return [
            'required', 'string', 'max:20',
            'regex:/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u',
            // Unique within the class, so "A" can exist in many classes
            Rule::unique('sections', 'name')->where('school_class_id', $classId)->ignore($ignoreId),
        ];
    }

    private function messages(): array
    {
        return [
            'name.unique' => 'This class already has a section with this name.',
            'name.regex'  => 'The section name may contain letters, numbers, spaces, dots, hyphens and underscores.',
            'name.max'    => 'The section name may not be longer than 20 characters.',
        ];
    }

    private function payload(Section $s, Collection $counts): array
    {
        return [
            'id'              => $s->id,
            'school_class_id' => $s->school_class_id,
            'class'           => $s->schoolClass->name,
            'name'            => $s->name,
            'student_count'   => $counts->get($s->id, 0),
        ];
    }
}
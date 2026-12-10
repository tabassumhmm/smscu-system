<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Subject;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SubjectController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $this->normalizeCode($request);

        $data = $request->validate(
            array_merge(
                ['school_class_id' => ['required', 'integer', 'exists:school_classes,id']],
                $this->rules($request->input('school_class_id'), null),
            ),
            $this->messages()
        );

        $subject = Subject::create([
            'school_class_id' => $data['school_class_id'],
            'name'            => $data['name'],
            'name_bn'         => $data['name_bn'] ?? null,
            'code'            => $data['code'],
        ]);

        return response()->json([
            'message' => 'Subject added. Teachers can now be assigned to it.',
            'data'    => $this->payload($subject),
        ], 201);
    }

    // The class cannot change, because assignments and marks depend on it
    public function update(Request $request, int $id): JsonResponse
    {
        $subject = Subject::findOrFail($id);

        $this->normalizeCode($request);

        $data = $request->validate($this->rules($subject->school_class_id, $subject->id), $this->messages());

        $subject->update([
            'name'    => $data['name'],
            'name_bn' => $data['name_bn'] ?? null,
            'code'    => $data['code'],
        ]);

        return response()->json([
            'message' => 'Subject updated successfully.',
            'data'    => $this->payload($subject->fresh()),
        ]);
    }

    // Subject codes are stored in capital letters
    private function normalizeCode(Request $request): void
    {
        $request->merge(['code' => strtoupper((string) $request->input('code'))]);
    }

    private function rules($classId, ?int $ignoreId): array
    {
        return [
            'name'    => ['required', 'string', 'max:100'],
            'name_bn' => ['nullable', 'string', 'max:100'],
            'code'    => [
                'required', 'regex:/^[A-Z0-9]{2,10}$/',
                // Unique within the class
                Rule::unique('subjects', 'code')->where('school_class_id', $classId)->ignore($ignoreId),
            ],
        ];
    }

    private function messages(): array
    {
        return [
            'code.unique' => 'This class already has a subject with this code.',
            'code.regex'  => 'The subject code must be 2 to 10 letters or numbers, for example MATH.',
        ];
    }

    private function payload(Subject $s): array
    {
        return [
            'id'              => $s->id,
            'school_class_id' => $s->school_class_id,
            'name'            => $s->name,
            'name_bn'         => $s->name_bn,
            'code'            => $s->code,
        ];
    }
}
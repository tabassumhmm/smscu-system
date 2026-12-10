<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdmissionApplication as Application;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

// Admin portal: the admission applications sent from the website
class AdmissionController extends Controller
{
    private const PER_PAGE = 20;

    // ---------- List ----------

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'q'          => ['nullable', 'string', 'max:100'],
            'status'     => ['nullable', Rule::in(Application::STATUSES)],
            'class_name' => ['nullable', Rule::in(Application::CLASSES)],
            'year'       => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'page'       => ['nullable', 'integer', 'min:1'],
        ]);

        $query = Application::query();

        // Search by application ID, student name or guardian's mobile.
        // Escape % and _ so typing them does not match everything.
        if (! empty($filters['q'])) {
            $term = '%' . addcslashes(trim($filters['q']), '%_\\') . '%';
            $query->where(fn ($q) => $q
                ->where('application_no', 'like', $term)
                ->orWhere('student_name', 'like', $term)
                ->orWhere('student_name_bn', 'like', $term)
                ->orWhere('guardian_phone', 'like', $term));
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['class_name'])) {
            $query->where('class_name', $filters['class_name']);
        }
        if (! empty($filters['year'])) {
            $query->where('admission_year', $filters['year']);
        }

        // Newest first
        $page = $query->orderByDesc('created_at')->orderByDesc('id')->paginate(self::PER_PAGE);

        // How many applications have each status (for the counters above the list)
        $counts = Application::query()
            ->when(! empty($filters['year']), fn ($q) => $q->where('admission_year', $filters['year']))
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return response()->json(['data' => [
            'applications' => $page->getCollection()->map(fn ($a) => $this->summary($a))->values(),
            'counts'       => collect(Application::STATUSES)->mapWithKeys(fn ($s) => [$s => (int) ($counts[$s] ?? 0)]),
            'classes'      => Application::CLASSES,
            'years'        => Application::query()->distinct()->orderByDesc('admission_year')->pluck('admission_year'),
            'meta'         => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
                'per_page'     => $page->perPage(),
            ],
        ]]);
    }

    // ---------- One application ----------

    public function show(int $id): JsonResponse
    {
        $application = Application::with('reviewer')->findOrFail($id);

        return response()->json(['data' => $this->detail($application)]);
    }

    // The photo, only for a logged-in admin (the files are on the private disk)
    public function photo(int $id)
    {
        $application = Application::findOrFail($id);
        $disk        = Storage::disk(Application::PHOTO_DISK);

        if (! $application->photo_path || ! $disk->exists($application->photo_path)) {
            return response()->json(['message' => 'This application has no photo.'], 404);
        }

        return $disk->response($application->photo_path, null, [
            'Cache-Control' => 'private, no-store',
        ]);
    }

    // ---------- Decide: accept, waitlist, reject (or back to pending) ----------

    public function status(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'status'     => ['required', Rule::in(Application::STATUSES)],
            'admin_note' => ['nullable', 'string', 'max:2000'],
        ]);

        $application = Application::findOrFail($id);

        $application->update([
            'status'      => $data['status'],
            'admin_note'  => array_key_exists('admin_note', $data) ? ($data['admin_note'] ?: null) : $application->admin_note,
            'reviewed_by' => $request->user()->id,      // always the logged-in admin
            'reviewed_at' => now(),
        ]);

        $messages = [
            'pending'    => 'The application is back to pending.',
            'accepted'   => 'Application accepted.',
            'waitlisted' => 'Application put on the waiting list.',
            'rejected'   => 'Application rejected.',
        ];

        return response()->json([
            'message' => $messages[$data['status']],
            'data'    => $this->detail($application->fresh('reviewer')),
        ]);
    }

    // ---------- Delete (for spam or test entries) ----------

    public function destroy(int $id): JsonResponse
    {
        $application = Application::findOrFail($id);

        if ($application->photo_path) {
            Storage::disk(Application::PHOTO_DISK)->delete($application->photo_path);
        }

        $application->delete();

        return response()->json(['message' => 'Application ' . $application->application_no . ' deleted.']);
    }

    // ---------- Payloads ----------

    private function summary(Application $a): array
    {
        return [
            'id'             => $a->id,
            'application_no' => $a->application_no,
            'student_name'   => $a->student_name,
            'class_name'     => $a->class_name,
            'shift'          => $a->shift,
            'residence'      => $a->residence,
            'guardian_phone' => $a->guardian_phone,
            'status'         => $a->status,
            'has_photo'      => (bool) $a->photo_path,
            'submitted_at'   => $a->created_at?->toIso8601String(),
        ];
    }

    private function detail(Application $a): array
    {
        return $this->summary($a) + [
            'admission_year'  => $a->admission_year,
            'roll'            => $a->rollNo(),
            'student_name_bn' => $a->student_name_bn,
            'date_of_birth'   => $a->date_of_birth?->toDateString(),
            'gender'          => $a->gender,
            'religion'        => $a->religion,
            'blood_group'     => $a->blood_group,
            'previous_school' => $a->previous_school,
            'father_name'     => $a->father_name,
            'mother_name'     => $a->mother_name,
            'email'           => $a->email,
            'address'         => $a->address,
            'admin_note'      => $a->admin_note,
            'reviewed_by'     => $a->reviewer?->name,
            'reviewed_at'     => $a->reviewed_at?->toIso8601String(),
        ];
    }
}

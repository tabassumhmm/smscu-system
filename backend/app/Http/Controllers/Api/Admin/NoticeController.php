<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicSession;
use App\Models\Notice;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class NoticeController extends Controller
{
    private const PER_PAGE = 15;

    // ---------- List ----------

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'q'               => ['nullable', 'string', 'max:100'],
            'status'          => ['nullable', Rule::in(['draft', 'scheduled', 'published'])],
            'audience'        => ['nullable', Rule::in(Notice::AUDIENCES)],
            'school_class_id' => ['nullable', 'integer'],
            'page'            => ['nullable', 'integer', 'min:1'],
        ]);

        $query = Notice::query()->with(['schoolClass', 'section', 'author']);

        // Search by title. Escape % and _ so that typing them does not match everything.
        if (! empty($filters['q'])) {
            $query->where('title', 'like', '%' . addcslashes($filters['q'], '%_\\') . '%');
        }

        if (($filters['status'] ?? null) === 'draft') {
            $query->where('is_published', false);
        } elseif (($filters['status'] ?? null) === 'scheduled') {
            $query->where('is_published', true)->where('published_at', '>', now());
        } elseif (($filters['status'] ?? null) === 'published') {
            $query->where('is_published', true)->where('published_at', '<=', now());
        }

        if (! empty($filters['audience'])) {
            $query->where('audience', $filters['audience']);
        }

        if (! empty($filters['school_class_id'])) {
            $query->where('school_class_id', $filters['school_class_id']);
        }

        // Newest first, so a notice you just wrote is at the top
        $page = $query->orderByDesc('created_at')->orderByDesc('id')->paginate(self::PER_PAGE);

        return response()->json(['data' => [
            'notices' => $page->getCollection()->map(fn ($n) => $this->payload($n))->values(),
            'meta'    => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
                'per_page'     => $page->perPage(),
            ],
        ]]);
    }

    public function show(int $id): JsonResponse
    {
        $notice = Notice::with(['schoolClass', 'section', 'author'])->findOrFail($id);

        return response()->json(['data' => $this->payload($notice)]);
    }

    // ---------- Create ----------

    public function store(Request $request): JsonResponse
    {
        $data        = $request->validate($this->rules($request), $this->messages());
        $publishedAt = $this->resolvePublishedAt($data['status'], $data['published_on'] ?? null, null);

        $notice = Notice::create([
            'title'               => $data['title'],
            'body'                => $data['body'],
            'audience'            => $data['audience'],
            'school_class_id'     => $data['school_class_id'] ?? null,
            'section_id'          => $data['section_id'] ?? null,
            'academic_session_id' => AcademicSession::where('is_current', true)->value('id'),
            'is_published'        => $data['status'] === 'published',
            'published_at'        => $publishedAt,
            'posted_by'           => $request->user()->id,   // always the logged-in admin
            'is_sample'           => false,
        ]);

        return response()->json([
            'message' => $this->savedMessage($notice),
            'data'    => $this->payload($notice->load(['schoolClass', 'section', 'author'])),
        ], 201);
    }

    // ---------- Edit ----------

    public function update(Request $request, int $id): JsonResponse
    {
        $notice = Notice::findOrFail($id);

        // The author, the session and the sample flag are not in the rules,
        // so they can never be changed here, even if they are sent.
        $data        = $request->validate($this->rules($request), $this->messages());
        $publishedAt = $this->resolvePublishedAt($data['status'], $data['published_on'] ?? null, $notice);

        $notice->update([
            'title'           => $data['title'],
            'body'            => $data['body'],
            'audience'        => $data['audience'],
            'school_class_id' => $data['school_class_id'] ?? null,
            'section_id'      => $data['section_id'] ?? null,
            'is_published'    => $data['status'] === 'published',
            'published_at'    => $publishedAt,
        ]);

        return response()->json([
            'message' => $this->savedMessage($notice),
            'data'    => $this->payload($notice->fresh(['schoolClass', 'section', 'author'])),
        ]);
    }

    // ---------- Publish now, or back to draft ----------

    public function status(Request $request, int $id): JsonResponse
    {
        $data   = $request->validate(['status' => ['required', Rule::in(['published', 'draft'])]]);
        $notice = Notice::findOrFail($id);

        if ($data['status'] === 'published') {
            // Already visible: nothing to do. A draft or a scheduled notice goes live now.
            if ($notice->publicationStatus() !== 'published') {
                $notice->update(['is_published' => true, 'published_at' => now()]);
            }
        } else {
            $notice->update(['is_published' => false, 'published_at' => null]);
        }

        return response()->json([
            'message' => $data['status'] === 'published'
                ? 'Notice published. It is visible to its audience now.'
                : 'Notice unpublished and saved as a draft.',
            'data'    => $this->payload($notice->fresh(['schoolClass', 'section', 'author'])),
        ]);
    }

    // ---------- Delete ----------

    public function destroy(int $id): JsonResponse
    {
        $notice = Notice::findOrFail($id);

        // An attachment file belongs to the notice, so it is removed with it
        if ($notice->attachment_path) {
            Storage::disk('local')->delete($notice->attachment_path);
        }

        $notice->delete();

        return response()->json(['message' => 'Notice deleted.']);
    }

    // ---------- Rules ----------

    private function rules(Request $request): array
    {
        return [
            'title'    => ['required', 'string', 'max:200'],
            'body'     => ['required', 'string', 'max:5000'],
            'audience' => ['required', Rule::in(Notice::AUDIENCES)],

            // A section needs its class, and the two must match
            'school_class_id' => ['nullable', 'integer', 'exists:school_classes,id', 'required_with:section_id'],
            'section_id'      => [
                'nullable', 'integer',
                Rule::exists('sections', 'id')->where('school_class_id', $request->input('school_class_id')),
            ],

            'status'       => ['required', Rule::in(['published', 'draft'])],
            'published_on' => ['nullable', 'date_format:Y-m-d'],
        ];
    }

    private function messages(): array
    {
        return [
            'school_class_id.required_with' => 'Choose a class before choosing a section.',
            'section_id.exists'             => 'This section does not belong to the selected class.',
            'audience.in'                   => 'The audience must be everyone, students or teachers.',
            'published_on.date_format'      => 'Enter a valid publication date.',
        ];
    }

    // The moment the notice becomes visible (null for a draft)
    private function resolvePublishedAt(string $status, ?string $date, ?Notice $existing): ?Carbon
    {
        if ($status === 'draft') {
            return null;
        }

        $wasLive = $existing && $existing->is_published && $existing->published_at;

        if (! $date) {
            return $wasLive ? $existing->published_at : now();
        }

        // An already published notice with an unchanged date keeps its exact time
        if ($wasLive && $existing->published_at->toDateString() === $date) {
            return $existing->published_at;
        }

        $day = Carbon::createFromFormat('!Y-m-d', $date);

        if ($day->lt(today())) {
            throw ValidationException::withMessages([
                'published_on' => 'The publication date cannot be in the past.',
            ]);
        }

        // Today means now. A future date means it appears from that day.
        return $day->isSameDay(today()) ? now() : $day;
    }

    private function savedMessage(Notice $notice): string
    {
        return match ($notice->publicationStatus()) {
            'draft'     => 'Notice saved as a draft. Nobody can see it until you publish it.',
            'scheduled' => 'Notice scheduled. It will appear from ' . $notice->published_at->format('j F Y') . '.',
            default     => 'Notice published. It is visible to its audience now.',
        };
    }

    private function payload(Notice $n): array
    {
        return [
            'id'              => $n->id,
            'title'           => $n->title,
            'body'            => $n->body,
            'audience'        => $n->audience,
            'audience_label'  => $n->audienceLabel(),
            'school_class_id' => $n->school_class_id,
            'section_id'      => $n->section_id,
            'class'           => $n->schoolClass?->name,
            'section'         => $n->section?->name,
            'status'          => $n->publicationStatus(),
            'published_on'    => $n->published_at?->toDateString(),
            'created_on'      => $n->created_at?->toDateString(),
            'posted_by'       => $n->author?->name,
            'is_sample'       => $n->is_sample,
            'has_attachment'  => (bool) $n->attachment_path,
        ];
    }
}
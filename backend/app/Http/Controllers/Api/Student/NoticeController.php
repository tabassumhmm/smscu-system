<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Notice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class NoticeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $enrollment = $this->currentEnrollment($request);

        // Published, meant for students, and for this student's class and section
        $notices = Notice::published()
            ->visibleTo($enrollment)
            ->with(['schoolClass', 'section'])
            ->orderByDesc('published_at')
            ->get();

        return response()->json([
            'data' => [
                'notices' => $notices->map(fn ($n) => [
                    'id'              => $n->id,
                    'title'           => $n->title,
                    'body'            => $n->body,
                    'audience'        => $n->audienceLabel(),
                    'is_targeted'     => $n->school_class_id !== null,
                    'published_on'    => $n->published_at?->toDateString(),
                    // True only when a real file exists on disk
                    'has_attachment'  => $n->attachment_path
                        && Storage::disk('local')->exists($n->attachment_path),
                    'attachment_name' => $n->attachment_name,
                    'is_sample'       => $n->is_sample,
                ])->values(),
                'includes_sample_data' => $notices->contains('is_sample', true),
            ],
        ]);
    }

    public function attachment(Request $request, int $id)
    {
        $enrollment = $this->currentEnrollment($request);

        // The student can only reach notices they are allowed to see.
        // Anything else is a 404, exactly like a notice that does not exist.
        $notice = Notice::published()->visibleTo($enrollment)->findOrFail($id);

        if (! $notice->attachment_path
            || ! Storage::disk('local')->exists($notice->attachment_path)) {
            return response()->json(['message' => 'This notice has no attachment.'], 404);
        }

        return Storage::disk('local')->download(
            $notice->attachment_path,
            $notice->attachment_name ?? basename($notice->attachment_path),
        );
    }

    // The student's most recent enrollment, found from the login token
    private function currentEnrollment(Request $request)
    {
        return $request->user()
            ->student()->firstOrFail()
            ->enrollments()
            ->orderByDesc('academic_session_id')
            ->firstOrFail();
    }
}
<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Notice;
use App\Services\TeacherAccess;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class NoticeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // The teacher is found from the authenticated user, never from the request
        $access = new TeacherAccess($request->user());

        $notices = $this->visibleNotices($access)
            ->with('schoolClass')
            ->orderByDesc('published_at')
            ->get();

        return response()->json([
            'data' => [
                'notices' => $notices->map(fn ($n) => [
                    'id'              => $n->id,
                    'title'           => $n->title,
                    'body'            => $n->body,
                    'audience'        => $n->schoolClass?->name ?? 'All students',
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
        $access = new TeacherAccess($request->user());

        // Only notices this teacher may see. Anything else is a 404,
        // exactly like a notice that does not exist.
        $notice = $this->visibleNotices($access)->findOrFail($id);

        abort_unless(
            $notice->attachment_path && Storage::disk('local')->exists($notice->attachment_path),
            404,
            'This notice has no attachment.'
        );

        return Storage::disk('local')->download(
            $notice->attachment_path,
            $notice->attachment_name ?? basename($notice->attachment_path),
        );
    }

    // Published notices that are general, or for a class this teacher is assigned to
    private function visibleNotices(TeacherAccess $access): Builder
    {
        $assignments = $access->assignments();
        $classIds    = $assignments->pluck('school_class_id')->unique()->all();
        $sessionIds  = $assignments->pluck('academic_session_id')->unique()->all();

        return Notice::published()
            ->where(fn ($q) => $q->whereNull('school_class_id')->orWhereIn('school_class_id', $classIds))
            ->where(fn ($q) => $q->whereNull('academic_session_id')->orWhereIn('academic_session_id', $sessionIds));
    }
}
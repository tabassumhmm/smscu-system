<?php

namespace App\Http\Controllers\Api\System;

use App\Http\Controllers\Controller;
use App\Models\AcademicSession;
use App\Models\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

// System Admin: Academic Sessions page.
// Sessions are never deleted, and changing the current session never changes
// any student, result, attendance, fee or enrollment record.
class AcademicSessionController extends Controller
{
    public function index(): JsonResponse
    {
        $sessions = AcademicSession::withCount('enrollments')
            ->orderByDesc('start_date')->orderByDesc('id')
            ->get()
            ->map(fn (AcademicSession $s) => $this->row($s));

        return response()->json(['data' => $sessions]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        $session = DB::transaction(function () use ($data) {
            $session = AcademicSession::create([
                'name'       => $data['name'],
                'start_date' => $data['start_date'],
                'end_date'   => $data['end_date'],
                'is_current' => false,
            ]);

            // Nothing is current yet (a fresh system): make this one current
            if (! AcademicSession::where('is_current', true)->exists()) {
                $session->update(['is_current' => true]);
            }

            return $session;
        });

        ActivityLog::record(
            $request, 'session.created',
            "Added academic session {$session->name} ({$data['start_date']} to {$data['end_date']}).",
            $session, $session->name,
        );

        return response()->json([
            'message' => 'Academic session added.' . ($session->is_current ? ' It is now the current session.' : ''),
            'data'    => $this->row($session->loadCount('enrollments')),
        ], 201);
    }

    // Correct the name or dates of a session (is_current is changed only by setCurrent)
    public function update(Request $request, int $id): JsonResponse
    {
        $session = AcademicSession::findOrFail($id);
        $data    = $this->validated($request, $session);
        $before  = [
            'name'       => $session->name,
            'start_date' => $session->start_date?->toDateString(),
            'end_date'   => $session->end_date?->toDateString(),
        ];

        $session->update($data);

        ActivityLog::record(
            $request, 'session.updated',
            "Edited academic session {$session->name}.",
            $session, $session->name, ['from' => $before, 'to' => $data],
        );

        return response()->json([
            'message' => 'Academic session saved.',
            'data'    => $this->row($session->loadCount('enrollments')),
        ]);
    }

    // Make one session current. Only the is_current flags change, inside one transaction,
    // so there is never a moment with two current sessions.
    public function setCurrent(Request $request, int $id): JsonResponse
    {
        [$session, $previous] = DB::transaction(function () use ($id) {
            // Lock every session row so two admins cannot switch at the same moment
            $all      = AcademicSession::lockForUpdate()->get();
            $session  = $all->firstWhere('id', $id) ?? abort(404, 'This academic session was not found.');
            $previous = $all->firstWhere('is_current', true);

            if ($previous?->id === $session->id) {
                return [$session, $previous];
            }

            AcademicSession::where('id', '!=', $session->id)->where('is_current', true)->update(['is_current' => false]);
            $session->update(['is_current' => true]);

            return [$session, $previous];
        });

        if ($previous?->id !== $session->id) {
            ActivityLog::record(
                $request, 'session.current_changed',
                'Changed the current academic session from ' . ($previous?->name ?? 'none') . " to {$session->name}.",
                $session, $session->name, ['from' => $previous?->name, 'to' => $session->name],
            );
        }

        return response()->json([
            'message' => "{$session->name} is now the current academic session. No student records were changed.",
            'data'    => AcademicSession::withCount('enrollments')->orderByDesc('start_date')->orderByDesc('id')
                ->get()->map(fn (AcademicSession $s) => $this->row($s)),
        ]);
    }

    // ---------- Helpers ----------

    private function validated(Request $request, ?AcademicSession $session = null): array
    {
        $validator = validator($request->all(), [
            // e.g. "2027" or "2026-2027"
            'name'       => ['required', 'string', 'max:20', 'regex:/^\d{4}(-\d{4})?$/',
                Rule::unique('academic_sessions', 'name')->ignore($session?->id)],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date'   => ['required', 'date_format:Y-m-d', 'after:start_date'],
        ], [
            'name.regex'     => 'Write the session as a year (2027) or a range (2026-2027).',
            'name.unique'    => 'This session already exists.',
            'end_date.after' => 'The end date must be after the start date.',
        ]);

        // Two sessions must not cover the same days
        $validator->after(function (Validator $v) use ($request, $session) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }
            $overlap = AcademicSession::query()
                ->when($session, fn ($q) => $q->where('id', '!=', $session->id))
                ->where('start_date', '<=', $request->input('end_date'))
                ->where('end_date', '>=', $request->input('start_date'))
                ->first();
            if ($overlap) {
                $v->errors()->add('start_date', "These dates overlap with session {$overlap->name}.");
            }
        });

        return $validator->validate();
    }

    private function row(AcademicSession $s): array
    {
        return [
            'id'          => $s->id,
            'name'        => $s->name,
            'start_date'  => $s->start_date?->toDateString(),
            'end_date'    => $s->end_date?->toDateString(),
            'is_current'  => (bool) $s->is_current,
            'enrollments' => (int) ($s->enrollments_count ?? 0),
        ];
    }
}

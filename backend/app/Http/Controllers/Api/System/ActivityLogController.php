<?php

namespace App\Http\Controllers\Api\System;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

// System Admin: System Activity Logs page. Read-only: there is no route to edit or delete a log.
class ActivityLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q'      => ['nullable', 'string', 'max:100'],
            'action' => ['nullable', Rule::in(array_keys(ActivityLog::ACTIONS))],
            'from'   => ['nullable', 'date_format:Y-m-d'],
            'to'     => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'page'   => ['nullable', 'integer', 'min:1'],
        ]);

        $logs = ActivityLog::with('user:id,name,login_id')
            ->when($data['q'] ?? null, function ($query, $q) {
                $like = '%' . $q . '%';
                $query->where(fn ($w) => $w->where('description', 'like', $like)
                    ->orWhere('subject_label', 'like', $like)
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', $like)->orWhere('login_id', 'like', $like)));
            })
            ->when($data['action'] ?? null, fn ($query, $action) => $query->where('action', $action))
            ->when($data['from'] ?? null, fn ($query, $from) => $query->where('created_at', '>=', $from . ' 00:00:00'))
            ->when($data['to'] ?? null, fn ($query, $to) => $query->where('created_at', '<=', $to . ' 23:59:59'))
            ->orderByDesc('created_at')->orderByDesc('id')
            ->paginate(20);

        return response()->json([
            'data' => [
                'logs'    => collect($logs->items())->map(fn (ActivityLog $log) => self::row($log))->values(),
                'actions' => collect(ActivityLog::ACTIONS)->map(fn ($label, $key) => ['value' => $key, 'label' => $label])->values(),
                'meta'    => [
                    'current_page' => $logs->currentPage(),
                    'last_page'    => $logs->lastPage(),
                    'total'        => $logs->total(),
                    'from'         => $logs->firstItem(),
                    'to'           => $logs->lastItem(),
                ],
            ],
        ]);
    }

    // Also used by the dashboard's "Recent system activities"
    public static function row(ActivityLog $log): array
    {
        return [
            'id'           => $log->id,
            'action'       => $log->action,
            'action_label' => ActivityLog::ACTIONS[$log->action] ?? $log->action,
            'description'  => $log->description,
            'record'       => $log->subject_label,
            'record_type'  => $log->subject_type,
            'user'         => $log->user ? $log->user->name . ' (' . $log->user->login_id . ')' : 'System',
            'ip_address'   => $log->ip_address,
            'created_at'   => $log->created_at?->toDateTimeString(),
        ];
    }
}

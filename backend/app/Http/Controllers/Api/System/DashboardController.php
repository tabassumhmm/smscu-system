<?php

namespace App\Http\Controllers\Api\System;

use App\Http\Controllers\Controller;
use App\Models\AcademicSession;
use App\Models\ActivityLog;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Http\JsonResponse;

// System Administration dashboard. Every number comes from the database.
class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $today   = today();
        $session = AcademicSession::where('is_current', true)->first();

        // ---- Accounts, counted per role ----
        $byRole = User::query()
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->selectRaw('roles.name as role, COUNT(*) as total, SUM(CASE WHEN users.is_active = 1 THEN 1 ELSE 0 END) as active')
            ->groupBy('roles.name')
            ->get()
            ->keyBy('role');

        $count = fn (string $role) => (int) ($byRole[$role]->total ?? 0);

        $total  = User::count();                        // includes any account without a role
        $active = User::where('is_active', true)->count();

        // ---- Fee collections for the last 6 months (confirmed payments only) ----
        $start  = $today->copy()->startOfMonth()->subMonths(5);
        $months = [];
        for ($i = 0; $i < 6; $i++) {
            $month = $start->copy()->addMonths($i);
            $months[$month->format('Y-m')] = ['month' => $month->format('M Y'), 'amount' => 0.0];
        }
        Payment::where('status', Payment::CONFIRMED)
            ->whereDate('paid_on', '>=', $start->toDateString())
            ->get(['amount', 'paid_on'])
            ->each(function ($payment) use (&$months) {
                $key = $payment->paid_on?->format('Y-m');
                if ($key && isset($months[$key])) {
                    $months[$key]['amount'] += (float) $payment->amount;
                }
            });

        // ---- Recent system activities ----
        $activities = ActivityLog::with('user:id,name,login_id')
            ->orderByDesc('created_at')->orderByDesc('id')
            ->limit(8)->get()
            ->map(fn (ActivityLog $log) => ActivityLogController::row($log))
            ->values();

        return response()->json([
            'data' => [
                'today'   => $today->toDateString(),
                'session' => $session ? [
                    'name'       => $session->name,
                    'start_date' => $session->start_date?->toDateString(),
                    'end_date'   => $session->end_date?->toDateString(),
                ] : null,
                'accounts' => [
                    'total'          => $total,
                    'administrators' => $count('school_admin') + $count('super_admin'),
                    'school_admins'  => $count('school_admin'),
                    'super_admins'   => $count('super_admin'),
                    'teachers'       => $count('teacher'),
                    'students'       => $count('student'),
                    'active'         => $active,
                    'inactive'       => $total - $active,
                ],
                'collections_by_month' => array_values($months),
                'recent_activities'    => $activities,
            ],
        ]);
    }
}

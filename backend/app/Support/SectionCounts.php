<?php

namespace App\Support;

use App\Models\AcademicSession;
use App\Models\StudentEnrollment;
use Illuminate\Support\Collection;

// Counts of active students per section, in the CURRENT academic session
final class SectionCounts
{
    public static function currentSession(): ?AcademicSession
    {
        return AcademicSession::where('is_current', true)->first();
    }

    // [section_id => number of active students]
    public static function forCurrentSession(): Collection
    {
        $session = self::currentSession();

        if (! $session) {
            return collect();
        }

        return StudentEnrollment::where('status', 'active')
            ->where('academic_session_id', $session->id)
            ->selectRaw('section_id, COUNT(*) as total')
            ->groupBy('section_id')
            ->pluck('total', 'section_id')
            ->map(fn ($n) => (int) $n);
    }
}

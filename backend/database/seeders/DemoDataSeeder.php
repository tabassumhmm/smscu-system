<?php

namespace Database\Seeders;

use App\Models\AcademicSession;
use App\Models\ClassRoutine;
use App\Models\Exam;
use App\Models\ExamRoutine;
use App\Models\Mark;
use App\Models\Notice;
use App\Models\Payment;
use App\Models\Result;
use App\Models\SchoolClass;
use App\Models\Section;
use App\Models\Student;
use App\Models\StudentAttendance;
use App\Models\StudentFee;
use App\Models\Subject;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

// Everything created here is DEMONSTRATION data (is_sample = true).
class DemoDataSeeder extends Seeder
{
    private AcademicSession $session;

    public function run(): void
    {
        $this->session = AcademicSession::where('is_current', true)->firstOrFail();

        $this->seedAttendance();
        $this->seedExamsAndResults();
        $this->seedExamRoutines();
        $this->seedClassRoutines();
        $this->seedNotices();
        $this->seedFees();
    }

    private function seedAttendance(): void
    {
        // [absent every N school days, late every M school days]
        $patterns = [
            'SMS-2026-0701' => [13, 9],
            'SMS-2026-0702' => [11, 7],
            'SMS-2026-0703' => [15, 8],
            'SMS-2026-0905' => [8, 6],
            'SMS-2026-0906' => [9, 5],
            'SMS-2026-0907' => [12, 10],
        ];

        foreach ($patterns as $code => [$absentEvery, $lateEvery]) {
            $student = Student::where('student_code', $code)->firstOrFail();
            $day     = Carbon::parse('2026-09-01');
            $end     = Carbon::parse('2026-11-29');
            $count   = 0;

            while ($day->lte($end)) {
                // School week: Sunday to Thursday (Friday and Saturday are closed)
                if (! $day->isFriday() && ! $day->isSaturday()) {
                    $count++;
                    $status = 'present';

                    if ($count % $absentEvery === 0) {
                        $status = 'absent';
                    } elseif ($count % $lateEvery === 0) {
                        $status = 'late';
                    }

                    StudentAttendance::create([
                        'student_id' => $student->id,
                        'date'       => $day->toDateString(),
                        'status'     => $status,
                        'is_sample'  => true,
                    ]);
                }
                $day->addDay();
            }
        }
    }

    private function seedExamsAndResults(): void
    {
        $examDefs = [
            ['name' => 'Half Yearly Examination', 'start' => '2026-06-15', 'end' => '2026-06-25', 'published' => true],
            // Has marks but is NOT published: students must not see it
            ['name' => 'Pre-Test Examination',    'start' => '2026-10-12', 'end' => '2026-10-20', 'published' => false],
            // Upcoming: only has an exam routine, no marks yet
            ['name' => 'Annual Examination',      'start' => '2026-12-14', 'end' => '2026-12-24', 'published' => false],
        ];

        foreach (['Class Seven', 'Class Nine'] as $className) {
            $class = SchoolClass::where('name', $className)->firstOrFail();

            foreach ($examDefs as $def) {
                Exam::create([
                    'academic_session_id' => $this->session->id,
                    'school_class_id'     => $class->id,
                    'name'                => $def['name'],
                    'start_date'          => $def['start'],
                    'end_date'            => $def['end'],
                    'is_published'        => $def['published'],
                    'published_at'        => $def['published'] ? '2026-07-05 10:00:00' : null,
                ]);
            }
        }

        // Obtained marks out of 100, per student, per exam, per subject code
        $scores = [
            'SMS-2026-0701' => [
                'Half Yearly Examination' => ['BAN' => 78, 'ENG' => 72, 'MATH' => 85, 'SCI' => 69, 'BGS' => 74, 'REL' => 81],
                'Pre-Test Examination'    => ['BAN' => 80, 'ENG' => 70, 'MATH' => 88, 'SCI' => 72, 'BGS' => 76, 'REL' => 84],
            ],
            'SMS-2026-0905' => [
                'Half Yearly Examination' => ['BAN' => 66, 'ENG' => 71, 'MATH' => 58, 'PHY' => 63, 'CHE' => 70, 'BIO' => 76],
                'Pre-Test Examination'    => ['BAN' => 69, 'ENG' => 74, 'MATH' => 61, 'PHY' => 66, 'CHE' => 73, 'BIO' => 79],
            ],
        ];

        foreach ($scores as $code => $exams) {
            $student = Student::where('student_code', $code)->with('currentEnrollment')->firstOrFail();
            $classId = $student->currentEnrollment->school_class_id;

            foreach ($exams as $examName => $subjectScores) {
                $exam = Exam::where('school_class_id', $classId)->where('name', $examName)->firstOrFail();

                $totalObtained = 0;
                $totalMax      = 0;
                $points        = [];

                foreach ($subjectScores as $subjectCode => $obtained) {
                    $subject = Subject::where('school_class_id', $classId)
                                      ->where('code', $subjectCode)->firstOrFail();

                    [$grade, $point] = $this->demoGrade($obtained);

                    Mark::create([
                        'exam_id'        => $exam->id,
                        'student_id'     => $student->id,
                        'subject_id'     => $subject->id,
                        'total_marks'    => 100,
                        'obtained_marks' => $obtained,
                        'grade'          => $grade,
                        'grade_point'    => $point,
                        'is_sample'      => true,
                    ]);

                    $totalObtained += $obtained;
                    $totalMax      += 100;
                    $points[]       = $point;
                }

                // Any failed subject means GPA 0 and a failed result
                $gpa = min($points) <= 0 ? 0 : round(array_sum($points) / count($points), 2);
                [$overallGrade] = $this->demoGrade($totalObtained / $totalMax * 100);

                Result::create([
                    'exam_id'        => $exam->id,
                    'student_id'     => $student->id,
                    'total_marks'    => $totalMax,
                    'obtained_marks' => $totalObtained,
                    'gpa'            => $gpa,
                    'grade'          => $overallGrade,
                    'status'         => $gpa > 0 ? 'passed' : 'failed',
                    'is_sample'      => true,
                ]);
            }
        }
    }

    // DEMONSTRATION ONLY: replace with the school's confirmed grading rules.
    private function demoGrade(float $marks): array
    {
        return match (true) {
            $marks >= 80 => ['A+', 5.00],
            $marks >= 70 => ['A',  4.00],
            $marks >= 60 => ['A-', 3.50],
            $marks >= 50 => ['B',  3.00],
            $marks >= 40 => ['C',  2.00],
            $marks >= 33 => ['D',  1.00],
            default      => ['F',  0.00],
        };
    }

    private function seedExamRoutines(): void
    {
        foreach (['Class Seven', 'Class Nine'] as $className) {
            $class = SchoolClass::where('name', $className)->firstOrFail();
            $exam  = Exam::where('school_class_id', $class->id)
                         ->where('name', 'Annual Examination')->firstOrFail();

            $subjects = Subject::where('school_class_id', $class->id)->orderBy('id')->get();
            $date     = Carbon::parse('2026-12-14');

            foreach ($subjects as $subject) {
                ExamRoutine::create([
                    'exam_id'     => $exam->id,
                    'subject_id'  => $subject->id,
                    'exam_date'   => $date->toDateString(),
                    'start_time'  => '10:00',
                    'end_time'    => '13:00',
                    'room_number' => 'Exam Hall',
                    'is_sample'   => true,
                ]);

                // Next exam day: skip Friday, Saturday and 16 December (Victory Day)
                do {
                    $date->addDay();
                } while ($date->isFriday() || $date->isSaturday() || $date->toDateString() === '2026-12-16');
            }
        }
    }

        private function seedClassRoutines(): void
    {
        // 'offset' shifts the subject rotation, so a teacher who teaches in two
        // sections (Mr. Imran Hossain) is never in two classrooms at the same time.
        $setups = [
            [
                'class' => 'Class Seven', 'section' => 'A', 'room' => 'Room 12', 'offset' => 0,
                'teachers' => [
                    'BAN' => 'Mrs. Farzana Akter', 'ENG' => 'Mr. Imran Hossain',
                    'MATH' => 'Mr. Shafiqul Islam', 'SCI' => 'Mrs. Rokeya Sultana',
                    'BGS' => 'Mr. Mahbub Alam', 'REL' => 'Mr. Abdul Karim',
                ],
            ],
            [
                'class' => 'Class Nine', 'section' => 'B', 'room' => 'Room 21', 'offset' => 2,
                'teachers' => [
                    'BAN' => 'Mrs. Nasrin Parvin', 'ENG' => 'Mr. Imran Hossain',
                    'MATH' => 'Mr. Sohel Rana', 'PHY' => 'Mr. Anwar Hossain',
                    'CHE' => 'Mrs. Shirin Akter', 'BIO' => 'Mrs. Lutfun Nahar',
                ],
            ],
        ];

        $days    = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'];
        $periods = [['09:00', '09:45'], ['09:50', '10:35'], ['10:40', '11:25'], ['11:45', '12:30']];

        foreach ($setups as $setup) {
            $class   = SchoolClass::where('name', $setup['class'])->firstOrFail();
            $section = Section::where('school_class_id', $class->id)
                              ->where('name', $setup['section'])->firstOrFail();
            $subjects = Subject::where('school_class_id', $class->id)->orderBy('id')->get()->values();

            foreach ($days as $d => $day) {
                foreach ($periods as $p => [$start, $end]) {
                    // Rotate through the subjects so each day looks different
                    $subject = $subjects[($d * count($periods) + $p + $setup['offset']) % $subjects->count()];

                    ClassRoutine::create([
                        'academic_session_id' => $this->session->id,
                        'school_class_id'     => $class->id,
                        'section_id'          => $section->id,
                        'subject_id'          => $subject->id,
                        'day_of_week'         => $day,
                        'start_time'          => $start,
                        'end_time'            => $end,
                        'teacher_name'        => $setup['teachers'][$subject->code],
                        'room_number'         => $setup['room'],
                        'is_sample'           => true,
                    ]);
                }
            }
        }
    }
    private function seedNotices(): void
    {
        $seven = SchoolClass::where('name', 'Class Seven')->firstOrFail();
        $eight = SchoolClass::where('name', 'Class Eight')->firstOrFail();
        $nine  = SchoolClass::where('name', 'Class Nine')->firstOrFail();

        $notices = [
            // General notices: visible to every student
            ['Victory Day Holiday', 'The school will remain closed on 16 December 2026 for Victory Day. Classes resume on the next working day. (Sample notice for demonstration.)', null, true, '2026-11-25 09:00:00'],
            ['Winter Uniform Instructions', 'Students may wear the school sweater from the first week of December. (Sample notice for demonstration.)', null, true, '2026-11-20 09:00:00'],

            // Class-specific notices
            ['Class Seven Annual Examination Routine', 'The Annual Examination routine for Class Seven has been published. Please check the Class Routine section. (Sample notice for demonstration.)', $seven->id, true, '2026-11-27 11:00:00'],
            ['Class Nine Science Practical Schedule', 'Science practical classes will be held every Wednesday in the school laboratory. (Sample notice for demonstration.)', $nine->id, true, '2026-11-28 11:00:00'],

            // Neither demo student is in Class Eight, so neither should ever see this
            ['Class Eight Parents Meeting', 'A parents meeting for Class Eight will be held next week. (Sample notice for demonstration.)', $eight->id, true, '2026-11-26 10:00:00'],

            // Draft: not published, so nobody should see it
            ['Draft: Annual Prize Giving Ceremony', 'Draft notice, not yet approved for publication. (Sample notice for demonstration.)', null, false, null],
        ];

        foreach ($notices as [$title, $body, $classId, $published, $publishedAt]) {
            Notice::create([
                'title'               => $title,
                'body'                => $body,
                'school_class_id'     => $classId,
                'academic_session_id' => $this->session->id,
                'is_published'        => $published,
                'published_at'        => $publishedAt,
                'is_sample'           => true,
            ]);
        }
    }

    private function seedFees(): void
    {
        // [fee category, total amount (BDT), due date, [[amount, paid on, method, reference], ...]]
        $plans = [
            'SMS-2026-0701' => [
                ['Tuition Fee - October',   1500, '2026-10-10', [[1500, '2026-10-08', 'cash',  'RCPT-DEMO-0001']]],
                ['Tuition Fee - November',  1500, '2026-11-10', [[800,  '2026-11-09', 'bKash', 'TRX-DEMO-0002']]],
                ['Tuition Fee - December',  1500, '2026-12-10', []],
                ['Annual Examination Fee',   500, '2026-12-05', []],
            ],
            'SMS-2026-0905' => [
                ['Tuition Fee - October',   1800, '2026-10-10', [[1800, '2026-10-09', 'cash', 'RCPT-DEMO-0003']]],
                ['Tuition Fee - November',  1800, '2026-11-10', [[1800, '2026-11-10', 'bank', 'RCPT-DEMO-0004']]],
                ['Tuition Fee - December',  1800, '2026-12-10', []],
                ['Science Practical Fee',    600, '2026-11-30', [[300,  '2026-11-18', 'cash', 'RCPT-DEMO-0005']]],
            ],
        ];

        foreach ($plans as $code => $fees) {
            $student = Student::where('student_code', $code)->firstOrFail();

            foreach ($fees as [$category, $total, $dueDate, $payments]) {
                $fee = StudentFee::create([
                    'student_id'          => $student->id,
                    'academic_session_id' => $this->session->id,
                    'fee_category'        => $category,
                    'total_amount'        => $total,
                    'due_date'            => $dueDate,
                    'is_sample'           => true,
                ]);

                foreach ($payments as [$amount, $paidOn, $method, $reference]) {
                    Payment::create([
                        'student_fee_id' => $fee->id,
                        'amount'         => $amount,
                        'paid_on'        => $paidOn,
                        'method'         => $method,
                        'source'         => $method === 'cash' ? 'cash' : 'manual',
                        'reference_no'   => $reference,
                        'status'         => 'confirmed',
                        'is_sample'      => true,
                    ]);
                }
            }
        }
    }
}
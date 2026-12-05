<?php

namespace Database\Seeders;

use App\Models\AcademicSession;
use App\Models\ClassRoutine;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Section;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\TeacherAssignment;
use App\Models\User;
use Illuminate\Database\Seeder;

// Everything here is fictional demonstration data.
class TeacherSeeder extends Seeder
{
    public function run(): void
    {
        $teacherRole = Role::where('name', 'teacher')->firstOrFail();
        $session     = AcademicSession::where('is_current', true)->firstOrFail();

        $demoTeachers = [
            [
                'login_id'    => 'TCH-2026-001',
                'name'        => 'Mrs. Farzana Akter',
                'designation' => 'Senior Teacher',
                'department'  => 'Bangla',
                'phone'       => '01700000101',
                'email'       => 'farzana.demo@example.com',
                'address'     => 'House 7, Sample Road, Uttara, Dhaka (demo address)',
                // Farzana teaches Bangla in Seven A only
                'assignments' => [
                    ['class' => 'Class Seven', 'section' => 'A', 'subject' => 'BAN'],
                ],
            ],
            [
                'login_id'    => 'TCH-2026-002',
                'name'        => 'Mr. Imran Hossain',
                'designation' => 'Assistant Teacher',
                'department'  => 'English',
                'phone'       => '01700000102',
                'email'       => 'imran.demo@example.com',
                'address'     => 'Flat 3B, Sample Heights, Turag, Dhaka (demo address)',
                // Imran teaches English in Seven A and Nine B
                'assignments' => [
                    ['class' => 'Class Seven', 'section' => 'A', 'subject' => 'ENG'],
                    ['class' => 'Class Nine',  'section' => 'B', 'subject' => 'ENG'],
                ],
            ],
        ];

        foreach ($demoTeachers as $data) {
            // The login account. The 'hashed' cast stores this password securely.
            $user = User::create([
                'role_id'   => $teacherRole->id,
                'name'      => $data['name'],
                'login_id'  => $data['login_id'],
                'email'     => $data['email'],
                'password'  => 'Teacher@2026',
                'is_active' => true,
            ]);

            $teacher = Teacher::create([
                'user_id'      => $user->id,
                'teacher_code' => $data['login_id'],
                'designation'  => $data['designation'],
                'department'   => $data['department'],
                'phone'        => $data['phone'],
                'email'        => $data['email'],
                'address'      => $data['address'],
            ]);

            foreach ($data['assignments'] as $a) {
                $class   = SchoolClass::where('name', $a['class'])->firstOrFail();
                $section = Section::where('school_class_id', $class->id)
                                  ->where('name', $a['section'])->firstOrFail();
                $subject = Subject::where('school_class_id', $class->id)
                                  ->where('code', $a['subject'])->firstOrFail();

                TeacherAssignment::create([
                    'teacher_id'          => $teacher->id,
                    'academic_session_id' => $session->id,
                    'school_class_id'     => $class->id,
                    'section_id'          => $section->id,
                    'subject_id'          => $subject->id,
                ]);

                // Link the routine periods of this class, section and subject to the
                // teacher by relationship (the text teacher_name stays as it is).
                ClassRoutine::where('academic_session_id', $session->id)
                    ->where('school_class_id', $class->id)
                    ->where('section_id', $section->id)
                    ->where('subject_id', $subject->id)
                    ->update(['teacher_id' => $teacher->id]);
            }
        }
    }
}
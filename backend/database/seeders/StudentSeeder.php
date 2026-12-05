<?php

namespace Database\Seeders;

use App\Models\AcademicSession;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Section;
use App\Models\Student;
use App\Models\StudentEnrollment;
use App\Models\User;
use Illuminate\Database\Seeder;

class StudentSeeder extends Seeder
{
    public function run(): void
    {
        $studentRole = Role::where('name', 'student')->firstOrFail();
        $session     = AcademicSession::where('is_current', true)->firstOrFail();

        // All people and addresses below are fictional.
        $demoStudents = [
            // ---------- Class Seven, Section A ----------
            [
                'login_id' => 'SMS-2026-0701', 'class' => 'Class Seven', 'section' => 'A',
                'roll' => 5, 'shift' => 'morning', 'group' => null,
                'student' => [
                    'full_name' => 'Tahmid Rahman', 'full_name_bn' => 'তাহমিদ রহমান',
                    'date_of_birth' => '2013-03-14', 'gender' => 'male', 'blood_group' => 'B+',
                    'phone' => '01700000001', 'email' => 'tahmid.demo@example.com',
                    'present_address' => 'House 12, Road 3, Mirpur, Dhaka (demo address)',
                    'permanent_address' => 'Demo Para, Sample Upazila, Cumilla (demo address)',
                    'admission_date' => '2023-01-05',
                    'previous_school' => 'Sample Primary School', 'previous_class' => 'Class Three',
                    'previous_result' => 'Passed (demo)',
                    'guardian_name' => 'Abdur Rahman', 'guardian_relation' => 'Father',
                    'guardian_phone' => '01700000011',
                    'emergency_contact_name' => 'Shirin Akter', 'emergency_contact_phone' => '01700000012',
                ],
            ],
            [
                'login_id' => 'SMS-2026-0702', 'class' => 'Class Seven', 'section' => 'A',
                'roll' => 2, 'shift' => 'morning', 'group' => null,
                'student' => [
                    'full_name' => 'Rafiq Hasan', 'full_name_bn' => 'রফিক হাসান',
                    'date_of_birth' => '2013-06-02', 'gender' => 'male', 'blood_group' => 'A+',
                    'phone' => '01700000003', 'email' => 'rafiq.demo@example.com',
                    'present_address' => 'Flat 2A, Sample Lane, Uttara, Dhaka (demo address)',
                    'permanent_address' => 'Demo Gram, Sample Upazila, Bogura (demo address)',
                    'admission_date' => '2023-01-05',
                    'previous_school' => 'Sample Primary School', 'previous_class' => 'Class Six',
                    'previous_result' => 'Passed (demo)',
                    'guardian_name' => 'Mizanur Hasan', 'guardian_relation' => 'Father',
                    'guardian_phone' => '01700000031',
                    'emergency_contact_name' => 'Nazma Hasan', 'emergency_contact_phone' => '01700000032',
                ],
            ],
            [
                'login_id' => 'SMS-2026-0703', 'class' => 'Class Seven', 'section' => 'A',
                'roll' => 11, 'shift' => 'morning', 'group' => null,
                'student' => [
                    'full_name' => 'Sadia Islam', 'full_name_bn' => 'সাদিয়া ইসলাম',
                    'date_of_birth' => '2013-11-19', 'gender' => 'female', 'blood_group' => 'O-',
                    'phone' => '01700000004', 'email' => 'sadia.demo@example.com',
                    'present_address' => 'House 5, Sample Road, Turag, Dhaka (demo address)',
                    'permanent_address' => 'Demo Para, Sample Upazila, Mymensingh (demo address)',
                    'admission_date' => '2023-01-05',
                    'previous_school' => 'Sample Girls Primary School', 'previous_class' => 'Class Six',
                    'previous_result' => 'Passed (demo)',
                    'guardian_name' => 'Rashida Islam', 'guardian_relation' => 'Mother',
                    'guardian_phone' => '01700000041',
                    'emergency_contact_name' => 'Jahangir Islam', 'emergency_contact_phone' => '01700000042',
                ],
            ],

            // ---------- Class Nine, Section B ----------
            [
                'login_id' => 'SMS-2026-0905', 'class' => 'Class Nine', 'section' => 'B',
                'roll' => 12, 'shift' => 'day', 'group' => 'science',
                'student' => [
                    'full_name' => 'Nusrat Jahan Mim', 'full_name_bn' => 'নুসরাত জাহান মিম',
                    'date_of_birth' => '2011-08-22', 'gender' => 'female', 'blood_group' => 'O+',
                    'phone' => '01700000002', 'email' => 'nusrat.demo@example.com',
                    'present_address' => 'Flat 4B, Sample Tower, Dhanmondi, Dhaka (demo address)',
                    'permanent_address' => 'Demo Village, Sample Upazila, Rajshahi (demo address)',
                    'admission_date' => '2021-01-04',
                    'previous_school' => 'Sample Girls Primary School', 'previous_class' => 'Class Five',
                    'previous_result' => 'Passed (demo)',
                    'guardian_name' => 'Kamal Hossain', 'guardian_relation' => 'Father',
                    'guardian_phone' => '01700000021',
                    'emergency_contact_name' => 'Rehana Begum', 'emergency_contact_phone' => '01700000022',
                ],
            ],
            [
                'login_id' => 'SMS-2026-0906', 'class' => 'Class Nine', 'section' => 'B',
                'roll' => 3, 'shift' => 'day', 'group' => 'science',
                'student' => [
                    'full_name' => 'Arif Chowdhury', 'full_name_bn' => 'আরিফ চৌধুরী',
                    'date_of_birth' => '2011-02-10', 'gender' => 'male', 'blood_group' => 'AB+',
                    'phone' => '01700000005', 'email' => 'arif.demo@example.com',
                    'present_address' => 'House 21, Sample Road, Gazipur (demo address)',
                    'permanent_address' => 'Demo Gram, Sample Upazila, Sylhet (demo address)',
                    'admission_date' => '2021-01-04',
                    'previous_school' => 'Sample Primary School', 'previous_class' => 'Class Eight',
                    'previous_result' => 'Passed (demo)',
                    'guardian_name' => 'Shafiq Chowdhury', 'guardian_relation' => 'Father',
                    'guardian_phone' => '01700000051',
                    'emergency_contact_name' => 'Farida Chowdhury', 'emergency_contact_phone' => '01700000052',
                ],
            ],
            [
                'login_id' => 'SMS-2026-0907', 'class' => 'Class Nine', 'section' => 'B',
                'roll' => 8, 'shift' => 'day', 'group' => 'science',
                'student' => [
                    'full_name' => 'Maliha Tabassum', 'full_name_bn' => 'মালিহা তাবাসসুম',
                    'date_of_birth' => '2011-09-05', 'gender' => 'female', 'blood_group' => 'B+',
                    'phone' => '01700000006', 'email' => 'maliha.demo@example.com',
                    'present_address' => 'Flat 3C, Sample Heights, Mirpur, Dhaka (demo address)',
                    'permanent_address' => 'Demo Para, Sample Upazila, Khulna (demo address)',
                    'admission_date' => '2021-01-04',
                    'previous_school' => 'Sample Girls Primary School', 'previous_class' => 'Class Eight',
                    'previous_result' => 'Passed (demo)',
                    'guardian_name' => 'Anwar Tabassum', 'guardian_relation' => 'Father',
                    'guardian_phone' => '01700000061',
                    'emergency_contact_name' => 'Sufia Tabassum', 'emergency_contact_phone' => '01700000062',
                ],
            ],
        ];

        foreach ($demoStudents as $d) {
            // The login account. The 'hashed' cast in the User model
            // stores this password as a secure hash, never as plain text.
            $user = User::create([
                'role_id'   => $studentRole->id,
                'name'      => $d['student']['full_name'],
                'login_id'  => $d['login_id'],
                'password'  => 'Student@2026',
                'is_active' => true,
            ]);

            $class   = SchoolClass::where('name', $d['class'])->firstOrFail();
            $section = Section::where('school_class_id', $class->id)
                              ->where('name', $d['section'])->firstOrFail();

            $student = Student::create(array_merge($d['student'], [
                'user_id'      => $user->id,
                'student_code' => $d['login_id'],
            ]));

            StudentEnrollment::create([
                'student_id'          => $student->id,
                'academic_session_id' => $session->id,
                'school_class_id'     => $class->id,
                'section_id'          => $section->id,
                'roll_number'         => $d['roll'],
                'shift'               => $d['shift'],
                'group'               => $d['group'],
                'status'              => 'active',
            ]);
        }
    }
}
<?php

namespace Database\Seeders;

use App\Models\AcademicSession;
use App\Models\SchoolClass;
use App\Models\Section;
use App\Models\Subject;
use Illuminate\Database\Seeder;

class SchoolStructureSeeder extends Seeder
{
    public function run(): void
    {
        AcademicSession::create([
            'name'       => '2026',
            'start_date' => '2026-01-01',
            'end_date'   => '2026-12-31',
            'is_current' => true,
        ]);

        $classes = [
            6  => 'Class Six',
            7  => 'Class Seven',
            8  => 'Class Eight',
            9  => 'Class Nine',
            10 => 'Class Ten',
        ];

        foreach ($classes as $order => $name) {
            $class = SchoolClass::create(['name' => $name, 'display_order' => $order]);

            foreach (['A', 'B'] as $sectionName) {
                Section::create(['school_class_id' => $class->id, 'name' => $sectionName]);
            }
        }

        // Subjects only for the two classes used in the demonstration
        $subjects = [
            'Class Seven' => [
                ['Bangla', 'বাংলা', 'BAN'],
                ['English', 'ইংরেজি', 'ENG'],
                ['Mathematics', 'গণিত', 'MATH'],
                ['General Science', 'সাধারণ বিজ্ঞান', 'SCI'],
                ['Bangladesh and Global Studies', 'বাংলাদেশ ও বিশ্বপরিচয়', 'BGS'],
                ['Religion and Moral Education', 'ধর্ম ও নৈতিক শিক্ষা', 'REL'],
            ],
            'Class Nine' => [
                ['Bangla', 'বাংলা', 'BAN'],
                ['English', 'ইংরেজি', 'ENG'],
                ['Mathematics', 'গণিত', 'MATH'],
                ['Physics', 'পদার্থবিজ্ঞান', 'PHY'],
                ['Chemistry', 'রসায়ন', 'CHE'],
                ['Biology', 'জীববিজ্ঞান', 'BIO'],
            ],
        ];

        foreach ($subjects as $className => $list) {
            $class = SchoolClass::where('name', $className)->firstOrFail();

            foreach ($list as [$name, $nameBn, $code]) {
                Subject::create([
                    'school_class_id' => $class->id,
                    'name'            => $name,
                    'name_bn'         => $nameBn,
                    'code'            => $code,
                ]);
            }
        }
    }
}
<?php

namespace Tests\Unit;

use App\Models\AdmissionApplication;
use App\Models\Notice;
use Tests\TestCase;

// UNIT tests: each one checks a single method on its own.
// No HTTP request and no database: the models are built in memory only.
// Run with:  php artisan test --filter=ModelLogicTest
class ModelLogicTest extends TestCase
{
    // ---------- Notice::publicationStatus() ----------

    public function test_an_unpublished_notice_is_a_draft(): void
    {
        $notice = new Notice(['is_published' => false, 'published_at' => null]);

        $this->assertSame('draft', $notice->publicationStatus());
    }

    public function test_a_published_notice_with_a_future_date_is_scheduled(): void
    {
        $notice = new Notice(['is_published' => true, 'published_at' => now()->addDays(3)]);

        $this->assertSame('scheduled', $notice->publicationStatus());
    }

    public function test_a_published_notice_with_a_past_date_is_published(): void
    {
        $notice = new Notice(['is_published' => true, 'published_at' => now()->subDay()]);

        $this->assertSame('published', $notice->publicationStatus());
    }

    // ---------- Notice::audienceLabel() ----------

    public function test_a_school_wide_notice_describes_its_audience(): void
    {
        $this->assertSame('Everyone', (new Notice(['audience' => 'everyone']))->audienceLabel());
        $this->assertSame('All students', (new Notice(['audience' => 'students']))->audienceLabel());
        $this->assertSame('All teachers', (new Notice(['audience' => 'teachers']))->audienceLabel());
    }

    // ---------- AdmissionApplication ----------

    public function test_the_admission_test_roll_number_follows_the_application(): void
    {
        $application = new AdmissionApplication();
        $application->id = 7;

        $this->assertSame(1007, $application->rollNo());
    }

    public function test_an_application_without_a_photo_has_no_photo_for_the_admit_card(): void
    {
        $application = new AdmissionApplication(['photo_path' => null]);

        $this->assertNull($application->photoDataUrl());
    }

    public function test_the_website_classes_run_from_play_to_class_10(): void
    {
        $classes = AdmissionApplication::CLASSES;

        $this->assertSame('Play', $classes[0]);
        $this->assertSame('Class 10', $classes[array_key_last($classes)]);
        $this->assertCount(13, $classes);
    }
}
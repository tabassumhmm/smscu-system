<?php

namespace App\Support;

use App\Models\SchoolClass;

// The allowed values and rules shared by several admin screens
final class SchoolRules
{
    public const SHIFTS       = ['morning', 'day'];
    public const GROUPS       = ['science', 'commerce', 'arts'];
    public const GENDERS      = ['male', 'female', 'other'];
    public const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    public const RELATIONS    = [
        'Father', 'Mother', 'Brother', 'Sister', 'Grandfather', 'Grandmother', 'Uncle', 'Aunt', 'Other',
    ];

    // Bangladeshi mobile: 01XXXXXXXXX, optionally with +88 or 88 in front
    public const PHONE_REGEX = '/^(?:\+?88)?01[3-9]\d{8}$/';

    // A group (Science, Commerce, Arts) is used from this class level upwards
    public const GROUP_FROM_ORDER = 9;

    public static function groupRequired(SchoolClass $class): bool
    {
        return $class->display_order >= self::GROUP_FROM_ORDER;
    }
}
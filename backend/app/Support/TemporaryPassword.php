<?php

namespace App\Support;

// Secure temporary passwords. They always contain upper case, lower case and a digit,
// and leave out look-alike characters (0 O 1 l I) so they are easy to read out.
final class TemporaryPassword
{
    public static function generate(int $length = 10): string
    {
        $upper  = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        $lower  = 'abcdefghijkmnpqrstuvwxyz';
        $digits = '23456789';

        $chars = [self::pick($upper), self::pick($lower), self::pick($digits)];
        $all   = $upper . $lower . $digits;

        while (count($chars) < $length) {
            $chars[] = self::pick($all);
        }

        // Secure shuffle, so the first three characters are not always upper, lower, digit
        for ($i = count($chars) - 1; $i > 0; $i--) {
            $j = random_int(0, $i);
            [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]];
        }

        return implode('', $chars);
    }

    private static function pick(string $set): string
    {
        return $set[random_int(0, strlen($set) - 1)];
    }
}
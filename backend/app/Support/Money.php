<?php

namespace App\Support;

// Money is calculated in whole paisa (integers), never in floating-point,
// so amounts can never drift by a fraction of a paisa.
final class Money
{
    // "1500.00" or 1500 -> 150000
    public static function toPaisa(string|int|float|null $amount): int
    {
        return (int) str_replace('.', '', number_format((float) $amount, 2, '.', ''));
    }

    // 150000 -> "1500.00"
    public static function format(int $paisa): string
    {
        return sprintf('%s%d.%02d', $paisa < 0 ? '-' : '', intdiv(abs($paisa), 100), abs($paisa) % 100);
    }

    // 150000 -> 1500.0 (for JSON answers)
    public static function toFloat(int $paisa): float
    {
        return round($paisa / 100, 2);
    }
}
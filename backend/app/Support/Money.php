<?php

namespace App\Support;

use InvalidArgumentException;

final class Money
{
    public static function toPaisa(int|float|string $amount): int
    {
        $text = trim((string) $amount);

        if (! preg_match('/^\d+(?:\.\d+)?$/D', $text)) {
            throw new InvalidArgumentException('Money amounts must be non-negative decimal values.');
        }

        [$rupees, $fraction] = array_pad(explode('.', $text, 2), 2, '');
        $fraction = str_pad($fraction, 3, '0');
        $paisa = ((int) $rupees * 100) + (int) substr($fraction, 0, 2);

        if ((int) $fraction[2] >= 5) {
            $paisa++;
        }

        return $paisa;
    }

    public static function toFloat(int $paisa): float
    {
        return $paisa / 100;
    }

    public static function format(int $paisa): string
    {
        return intdiv($paisa, 100).'.'.str_pad((string) ($paisa % 100), 2, '0', STR_PAD_LEFT);
    }
}

<?php

namespace Tests\Unit;

use App\Support\Money;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class MoneyTest extends TestCase
{
    public function test_it_converts_taka_and_paisa_without_float_arithmetic(): void
    {
        self::assertSame(120, Money::toPaisa('1.2'));
        self::assertSame(101, Money::toPaisa('1.005'));
        self::assertSame('500.05', Money::format(50005));
        self::assertSame(500.05, Money::toFloat(50005));
    }

    public function test_it_rejects_non_decimal_money_values(): void
    {
        $this->expectException(InvalidArgumentException::class);

        Money::toPaisa('not-an-amount');
    }
}

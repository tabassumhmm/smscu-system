<?php

namespace App\Models;

use App\Support\Money;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

class StudentFee extends Model
{
    public const ACTIVE = 'active';

    protected $fillable = [
        'student_id', 'academic_session_id', 'fee_category',
        'total_amount', 'due_date', 'is_sample', 'status', 'allows_partial',
    ];

    protected function casts(): array
    {
        return [
            'total_amount' => 'decimal:2',
            'due_date' => 'date',
            'is_sample' => 'boolean',
            'allows_partial' => 'boolean',
        ];
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    // Calculated, never stored: add up the payments
    protected function paidAmount(): Attribute
    {
        return Attribute::get(fn () => Money::toFloat($this->paidPaisa()));
    }

    protected function outstandingAmount(): Attribute
    {
        return Attribute::get(fn () => max(0, (float) $this->total_amount - $this->paid_amount));
    }

    protected function paymentStatus(): Attribute
    {
        return Attribute::get(function () {
            if ($this->paid_amount <= 0) {
                return 'unpaid';
            }
            if ($this->outstanding_amount > 0) {
                return 'partial';
            }

            return 'paid';
        });
    }

    public function paidPaisa(): int
    {
        return $this->payments
            ->where('status', Payment::CONFIRMED)
            ->sum(fn ($payment) => Money::toPaisa($payment->amount));
    }

    // Money waiting for the school: manual submissions and payments under review
    public function pendingPaisa(): int
    {
        return $this->payments
            ->whereIn('status', [Payment::PENDING, Payment::REVIEW])
            ->sum(fn ($p) => Money::toPaisa($p->amount));
    }

    // Online sessions that are open right now
    public function processingPaisa(): int
    {
        return $this->payments
            ->filter(fn ($p) => $p->status === Payment::PROCESSING && $p->expires_at && $p->expires_at->isFuture())
            ->sum(fn ($p) => Money::toPaisa($p->amount));
    }
}

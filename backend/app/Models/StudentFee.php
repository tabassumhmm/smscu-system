<?php

namespace App\Models;

use App\Support\Money;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

class StudentFee extends Model
{
    public const ACTIVE    = 'active';
    public const CANCELLED = 'cancelled';
    public const WAIVED    = 'waived';

    protected $fillable = [
        'student_id', 'academic_session_id', 'fee_category', 'total_amount', 'due_date',
        'status', 'allows_partial', 'billing_period',
        'cancel_reason', 'cancelled_by', 'cancelled_at', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'total_amount'   => 'decimal:2',
            'due_date'       => 'date',
            'allows_partial' => 'boolean',
            'cancelled_at'   => 'datetime',
            'is_sample'      => 'boolean',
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

    // ---------- Calculated, never stored ----------

    // Only CONFIRMED payments count as paid. Pending, rejected and reversed never do.
    public function paidPaisa(): int
    {
        return $this->payments
            ->where('status', Payment::CONFIRMED)
            ->sum(fn ($p) => Money::toPaisa($p->amount));
    }

    // Money submitted but not yet verified by the school
    public function pendingPaisa(): int
    {
        return $this->payments
            ->where('status', Payment::PENDING)
            ->sum(fn ($p) => Money::toPaisa($p->amount));
    }

    protected function paidAmount(): Attribute
    {
        return Attribute::get(fn () => Money::toFloat($this->paidPaisa()));
    }

    protected function pendingAmount(): Attribute
    {
        return Attribute::get(fn () => Money::toFloat($this->pendingPaisa()));
    }

    protected function outstandingAmount(): Attribute
    {
        return Attribute::get(fn () => Money::toFloat(
            max(0, Money::toPaisa($this->total_amount) - $this->paidPaisa())
        ));
    }

    protected function paymentStatus(): Attribute
    {
        return Attribute::get(function () {
            $paid        = $this->paidPaisa();
            $outstanding = max(0, Money::toPaisa($this->total_amount) - $paid);

            if ($paid <= 0) return 'unpaid';
            if ($outstanding > 0) return 'partial';
            return 'paid';
        });
    }
}
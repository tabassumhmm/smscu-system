<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

class StudentFee extends Model
{
    protected $fillable = [
        'student_id', 'academic_session_id', 'fee_category',
        'total_amount', 'due_date', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'total_amount' => 'decimal:2',
            'due_date'     => 'date',
            'is_sample'    => 'boolean',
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
        return Attribute::get(fn () => (float) $this->payments->sum('amount'));
    }

    protected function outstandingAmount(): Attribute
    {
        return Attribute::get(fn () => max(0, (float) $this->total_amount - $this->paid_amount));
    }

    protected function paymentStatus(): Attribute
    {
        return Attribute::get(function () {
            if ($this->paid_amount <= 0) return 'unpaid';
            if ($this->outstanding_amount > 0) return 'partial';
            return 'paid';
        });
    }
}
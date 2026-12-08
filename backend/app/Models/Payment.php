<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    public const PENDING   = 'pending';
    public const CONFIRMED = 'confirmed';
    public const REJECTED  = 'rejected';
    public const REVERSED  = 'reversed';

    protected $fillable = [
        'student_fee_id', 'amount', 'paid_on', 'method', 'reference_no',
        'status', 'note', 'received_by', 'submitted_by', 'verified_by',
        'verified_at', 'rejection_reason', 'receipt_no', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'amount'      => 'decimal:2',
            'paid_on'     => 'date',
            'verified_at' => 'datetime',
            'is_sample'   => 'boolean',
        ];
    }

    public function fee()
    {
        return $this->belongsTo(StudentFee::class, 'student_fee_id');
    }

    public function submitter()
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    public function verifier()
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function logs()
    {
        return $this->hasMany(PaymentLog::class);
    }

    public function methodLabel(): ?string
    {
        if (! $this->method) {
            return null;
        }

        return config('payments.method_labels')[strtolower($this->method)] ?? ucfirst($this->method);
    }
}
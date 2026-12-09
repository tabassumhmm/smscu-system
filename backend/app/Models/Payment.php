<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    public const PENDING    = 'pending';      // a manual submission waiting for staff
    public const PROCESSING = 'processing';   // an online session is open
    public const REVIEW     = 'review';       // money received, an admin must decide
    public const CONFIRMED  = 'confirmed';    // verified successful: the only status that counts as paid
    public const REJECTED   = 'rejected';
    public const FAILED     = 'failed';
    public const CANCELLED  = 'cancelled';
    public const EXPIRED    = 'expired';
    public const REVERSED   = 'reversed';
    public const REFUNDED   = 'refunded';

    public const SOURCE_MANUAL  = 'manual';
    public const SOURCE_CASH    = 'cash';
    public const SOURCE_GATEWAY = 'gateway';

    protected $fillable = [
        'student_fee_id', 'amount', 'paid_on', 'method', 'source', 'is_test', 'expires_at',
        'reference_no', 'status', 'note', 'received_by', 'submitted_by', 'verified_by',
        'verified_at', 'rejection_reason', 'receipt_no', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'amount'      => 'decimal:2',
            'paid_on'     => 'date',
            'verified_at' => 'datetime',
            'expires_at'  => 'datetime',
            'is_test'     => 'boolean',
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

    // Present only for online payments
    public function gatewayTransaction()
    {
        return $this->hasOne(PaymentGatewayTransaction::class);
    }

    public function methodLabel(): ?string
    {
        if (! $this->method) {
            return null;
        }

        return config('payments.method_labels')[strtolower($this->method)] ?? ucfirst($this->method);
    }
}
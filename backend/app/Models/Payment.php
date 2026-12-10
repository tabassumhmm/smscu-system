<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    public const PENDING = 'pending';

    public const PROCESSING = 'processing';

    public const REVIEW = 'review';

    public const CONFIRMED = 'confirmed';

    public const REJECTED = 'rejected';

    public const FAILED = 'failed';

    public const CANCELLED = 'cancelled';

    public const EXPIRED = 'expired';

    public const REVERSED = 'reversed';

    public const REFUNDED = 'refunded';

    public const SOURCE_MANUAL = 'manual';

    public const SOURCE_GATEWAY = 'gateway';

    protected $fillable = [
        'student_fee_id', 'amount', 'paid_on', 'method', 'reference_no',
        'received_by', 'is_sample', 'source', 'status', 'is_test', 'expires_at',
        'note', 'submitted_by', 'verified_by', 'verified_at', 'receipt_no',
        'rejection_reason',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'paid_on' => 'date',
            'is_sample' => 'boolean',
            'is_test' => 'boolean',
            'expires_at' => 'datetime',
            'verified_at' => 'datetime',
        ];
    }

    public function fee()
    {
        return $this->belongsTo(StudentFee::class, 'student_fee_id');
    }

    public function methodLabel(): string
    {
        if ($this->source === self::SOURCE_GATEWAY) {
            return $this->method ? 'Online ('.$this->method.')' : 'Online';
        }

        return $this->method ?: '-';
    }

    public function logs()
    {
        return $this->hasMany(PaymentLog::class);
    }
}

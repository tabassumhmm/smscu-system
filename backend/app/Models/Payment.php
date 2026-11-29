<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $fillable = [
        'student_fee_id', 'amount', 'paid_on', 'method',
        'reference_no', 'received_by', 'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'amount'    => 'decimal:2',
            'paid_on'   => 'date',
            'is_sample' => 'boolean',
        ];
    }

    public function fee()
    {
        return $this->belongsTo(StudentFee::class, 'student_fee_id');
    }
}
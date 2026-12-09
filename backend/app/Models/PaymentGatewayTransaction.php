<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaymentGatewayTransaction extends Model
{
    protected $fillable = [
        'payment_id', 'gateway', 'tran_id', 'session_key', 'amount', 'currency',
        'gateway_status', 'val_id', 'bank_tran_id', 'card_type', 'card_brand',
        'validated_amount', 'store_amount', 'risk_level', 'risk_title',
        'gateway_tran_date', 'validated_at', 'failure_reason',
    ];

    protected function casts(): array
    {
        return [
            'amount'            => 'decimal:2',
            'validated_amount'  => 'decimal:2',
            'store_amount'      => 'decimal:2',
            'risk_level'        => 'integer',
            'gateway_tran_date' => 'datetime',
            'validated_at'      => 'datetime',
        ];
    }

    public function payment()
    {
        return $this->belongsTo(Payment::class);
    }

    public function events()
    {
        return $this->hasMany(PaymentGatewayEvent::class, 'gateway_transaction_id');
    }
}
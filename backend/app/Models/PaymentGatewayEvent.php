<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaymentGatewayEvent extends Model
{
    // The table only has created_at, and rows are never updated
    public $timestamps = false;

    protected $fillable = [
        'gateway_transaction_id', 'source', 'tran_id', 'gateway_status',
        'outcome', 'message', 'payload', 'ip_address', 'created_at',
    ];

    protected function casts(): array
    {
        return [
            'payload'    => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function transaction()
    {
        return $this->belongsTo(PaymentGatewayTransaction::class, 'gateway_transaction_id');
    }
}
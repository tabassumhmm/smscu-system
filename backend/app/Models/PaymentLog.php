<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaymentLog extends Model
{
    // The table only has performed_at, not created_at and updated_at
    public $timestamps = false;

    protected $fillable = [
        'payment_id', 'action', 'old_status', 'new_status',
        'amount', 'note', 'performed_by', 'performed_at',
    ];

    protected function casts(): array
    {
        return [
            'amount'       => 'decimal:2',
            'performed_at' => 'datetime',
        ];
    }

    public function payment()
    {
        return $this->belongsTo(Payment::class);
    }

    public function performer()
    {
        return $this->belongsTo(User::class, 'performed_by');
    }
}
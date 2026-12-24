<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RestaurantPayment extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'table_session_id',
        'order_id',
        'amount',
        'payment_method',
        'status',
        'transaction_ref',
        'recorded_by',
        'reversed_by',
        'reversed_at',
        'reversal_reason',
        'notes',
    ];

    protected $casts = [
        'amount' => 'float',
        'reversed_at' => 'datetime',
    ];

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function session()
    {
        return $this->belongsTo(TableSession::class, 'table_session_id');
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function recordedByUser()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'table_id',
        'table_session_id',
        'order_number',
        'order_source',
        'customer_name',
        'customer_phone',
        'subtotal',
        'tax_amount',
        'service_charge',
        'total_amount',
        'payment_status',
        'fulfillment_status',
        'notes',
        'idempotency_key',
    ];

    protected $casts = [
        'subtotal' => 'float',
        'tax_amount' => 'float',
        'service_charge' => 'float',
        'total_amount' => 'float',
    ];

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function table()
    {
        return $this->belongsTo(RestaurantTable::class, 'table_id');
    }

    public function session()
    {
        return $this->belongsTo(TableSession::class, 'table_session_id');
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }

    public function statusHistory()
    {
        return $this->hasMany(OrderStatusHistory::class)->orderBy('created_at', 'asc');
    }

    public function kitchenTicket()
    {
        return $this->hasOne(KitchenTicket::class);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TableSession extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'table_id',
        'session_code',
        'status',
        'started_at',
        'closed_at',
        'total_orders_count',
        'total_amount',
    ];

    protected $casts = [
        'started_at' => 'datetime',
        'closed_at' => 'datetime',
        'total_orders_count' => 'integer',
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

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function waiterRequests()
    {
        return $this->hasMany(WaiterRequest::class);
    }

    public function payments()
    {
        return $this->hasMany(RestaurantPayment::class);
    }
}

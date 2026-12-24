<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class OrderItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'menu_item_id',
        'item_name',
        'base_price',
        'quantity',
        'variant_name',
        'variant_price',
        'addons_total',
        'subtotal',
        'notes',
        'kitchen_status',
        'kitchen_station',
    ];

    protected $casts = [
        'base_price' => 'float',
        'quantity' => 'integer',
        'variant_price' => 'float',
        'addons_total' => 'float',
        'subtotal' => 'float',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function menuItem()
    {
        return $this->belongsTo(MenuItem::class);
    }

    public function addons()
    {
        return $this->hasMany(OrderItemAddon::class);
    }
}

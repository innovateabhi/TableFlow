<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Ingredient extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'restaurant_id',
        'name',
        'sku',
        'unit',
        'current_stock',
        'min_stock_level',
        'cost_per_unit',
        'is_active',
    ];

    protected $casts = [
        'current_stock' => 'float',
        'min_stock_level' => 'float',
        'cost_per_unit' => 'float',
        'is_active' => 'boolean',
    ];

    public function movements()
    {
        return $this->hasMany(InventoryMovement::class)->orderBy('id', 'desc');
    }
}

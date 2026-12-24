<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SupplierPurchase extends Model
{
    protected $fillable = [
        'restaurant_id',
        'supplier_id',
        'ingredient_id',
        'invoice_number',
        'quantity',
        'unit_cost',
        'total_cost',
        'paid_amount',
        'purchased_at',
        'notes',
        'recorded_by',
    ];

    protected $casts = [
        'quantity' => 'float',
        'unit_cost' => 'float',
        'total_cost' => 'float',
        'paid_amount' => 'float',
        'purchased_at' => 'date',
    ];

    public function supplier()
    {
        return $this->belongsTo(Supplier::class);
    }

    public function ingredient()
    {
        return $this->belongsTo(Ingredient::class);
    }
}

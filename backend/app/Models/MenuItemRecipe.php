<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MenuItemRecipe extends Model
{
    protected $fillable = [
        'restaurant_id',
        'menu_item_id',
        'variant_id',
        'ingredient_id',
        'quantity_required',
    ];

    protected $casts = [
        'quantity_required' => 'float',
    ];

    public function menuItem()
    {
        return $this->belongsTo(MenuItem::class);
    }

    public function ingredient()
    {
        return $this->belongsTo(Ingredient::class);
    }
}

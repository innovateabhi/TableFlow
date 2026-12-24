<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class MenuItem extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'restaurant_id',
        'category_id',
        'name',
        'description',
        'base_price',
        'image_url',
        'food_type',
        'is_available',
        'prep_time_minutes',
        'kitchen_station',
        'spice_level',
        'allergen_info',
        'is_featured',
        'sort_order',
    ];

    protected $casts = [
        'base_price' => 'float',
        'is_available' => 'boolean',
        'is_featured' => 'boolean',
        'prep_time_minutes' => 'integer',
        'spice_level' => 'integer',
        'sort_order' => 'integer',
    ];

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function category()
    {
        return $this->belongsTo(MenuCategory::class, 'category_id');
    }

    public function variants()
    {
        return $this->hasMany(MenuVariant::class)->orderBy('sort_order');
    }

    public function addonGroups()
    {
        return $this->belongsToMany(MenuAddonGroup::class, 'menu_item_addon_groups', 'menu_item_id', 'addon_group_id');
    }
}

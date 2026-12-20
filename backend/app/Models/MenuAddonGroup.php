<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MenuAddonGroup extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'name',
        'min_selections',
        'max_selections',
        'is_required',
    ];

    protected $casts = [
        'min_selections' => 'integer',
        'max_selections' => 'integer',
        'is_required' => 'boolean',
    ];

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function addons()
    {
        return $this->hasMany(MenuAddon::class, 'addon_group_id');
    }

    public function menuItems()
    {
        return $this->belongsToMany(MenuItem::class, 'menu_item_addon_groups', 'addon_group_id', 'menu_item_id');
    }
}

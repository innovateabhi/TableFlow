<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MenuAddon extends Model
{
    use HasFactory;

    protected $fillable = [
        'addon_group_id',
        'name',
        'price',
        'is_available',
    ];

    protected $casts = [
        'price' => 'float',
        'is_available' => 'boolean',
    ];

    public function group()
    {
        return $this->belongsTo(MenuAddonGroup::class, 'addon_group_id');
    }
}

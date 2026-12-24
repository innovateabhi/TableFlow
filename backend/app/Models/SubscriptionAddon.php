<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubscriptionAddon extends Model
{
    protected $fillable = ['code', 'name', 'description', 'price', 'is_one_time', 'is_active'];

    protected $casts = [
        'price' => 'float',
        'is_one_time' => 'boolean',
        'is_active' => 'boolean',
    ];
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RestaurantArea extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'name',
        'sort_order',
    ];

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function tables()
    {
        return $this->hasMany(RestaurantTable::class, 'area_id');
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class RestaurantTable extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'restaurant_id',
        'area_id',
        'table_number',
        'seating_capacity',
        'status',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'seating_capacity' => 'integer',
    ];

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function area()
    {
        return $this->belongsTo(RestaurantArea::class, 'area_id');
    }

    public function qrTokens()
    {
        return $this->hasMany(TableQrToken::class, 'table_id');
    }

    public function activeQrToken()
    {
        return $this->hasOne(TableQrToken::class, 'table_id')->where('is_active', true)->latestOfMany();
    }

    public function sessions()
    {
        return $this->hasMany(TableSession::class, 'table_id');
    }

    public function currentSession()
    {
        return $this->hasOne(TableSession::class, 'table_id')->where('status', 'active')->latestOfMany();
    }

    public function orders()
    {
        return $this->hasMany(Order::class, 'table_id');
    }
}

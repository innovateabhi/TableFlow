<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Plan extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'description',
        'annual_price',
        'first_year_package_price',
        'onboarding_fee',
        'gst_rate',
        'features',
        'is_active',
    ];

    protected $casts = [
        'annual_price' => 'float',
        'first_year_package_price' => 'float',
        'onboarding_fee' => 'float',
        'gst_rate' => 'float',
        'features' => 'array',
        'is_active' => 'boolean',
    ];

    public function subscriptions()
    {
        return $this->hasMany(Subscription::class);
    }
}

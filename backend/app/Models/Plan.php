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
        'max_outlets',
        'max_tables',
        'max_staff',
        'max_waiter_kitchen',
        'max_managers',
        'max_cashiers',
        'max_waiters',
        'max_kitchen',
        'features',
        'is_active',
        'is_recommended',
        'sort_order',
    ];

    protected $casts = [
        'annual_price' => 'float',
        'first_year_package_price' => 'float',
        'onboarding_fee' => 'float',
        'gst_rate' => 'float',
        'max_outlets' => 'integer',
        'max_tables' => 'integer',
        'max_staff' => 'integer',
        'max_waiter_kitchen' => 'integer',
        'max_managers' => 'integer',
        'max_cashiers' => 'integer',
        'max_waiters' => 'integer',
        'max_kitchen' => 'integer',
        'features' => 'array',
        'is_active' => 'boolean',
        'is_recommended' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function subscriptions()
    {
        return $this->hasMany(Subscription::class);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Restaurant extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'name',
        'slug',
        'restaurant_type',
        'cuisine_type',
        'description',
        'owner_id',
        'email',
        'phone',
        'address',
        'city',
        'state',
        'pincode',
        'gstin',
        'logo_url',
        'cover_url',
        'brand_color',
        'currency',
        'timezone',
        'opening_hours',
        'tax_percentage',
        'service_charge_percentage',
        'is_order_acceptance_active',
        'assistance_enabled',
        'assistance_config',
        'require_table_pin',
        'status',
        'admin_notes',
        'trial_ends_at',
        'complimentary_until',
        'onboarding_completed_at',
    ];

    protected $casts = [
        'opening_hours' => 'array',
        'assistance_enabled' => 'boolean',
        'assistance_config' => 'array',
        'tax_percentage' => 'float',
        'service_charge_percentage' => 'float',
        'is_order_acceptance_active' => 'boolean',
        'require_table_pin' => 'boolean',
        'trial_ends_at' => 'datetime',
        'onboarding_completed_at' => 'datetime',
    ];

    public function organization()
    {
        return $this->belongsTo(Organization::class);
    }

    public function owner()
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function users()
    {
        return $this->belongsToMany(User::class, 'restaurant_users')
            ->withPivot('role', 'permissions', 'status')
            ->withTimestamps();
    }

    public function areas()
    {
        return $this->hasMany(RestaurantArea::class)->orderBy('sort_order');
    }

    public function tables()
    {
        return $this->hasMany(RestaurantTable::class);
    }

    public function categories()
    {
        return $this->hasMany(MenuCategory::class)->orderBy('sort_order');
    }

    public function menuItems()
    {
        return $this->hasMany(MenuItem::class);
    }

    public function addonGroups()
    {
        return $this->hasMany(MenuAddonGroup::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function subscriptions()
    {
        return $this->hasMany(Subscription::class);
    }

    public function currentSubscription()
    {
        return $this->hasOne(Subscription::class)->latestOfMany();
    }

    public function waiterRequests()
    {
        return $this->hasMany(WaiterRequest::class);
    }

    public function onboardingTasks()
    {
        return $this->hasMany(OnboardingTask::class);
    }
}

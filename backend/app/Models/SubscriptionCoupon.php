<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubscriptionCoupon extends Model
{
    protected $attributes = [
        'discount_scope' => 'both',
    ];

    protected $fillable = [
        'code',
        'campaign_name',
        'description',
        'discount_type',
        'discount_value',
        'max_discount_amount',
        'applicable_plans',
        'discount_scope',
        'usage_limit',
        'max_redemptions_per_restaurant',
        'min_subtotal',
        'first_year_eligible',
        'renewal_eligible',
        'trial_to_paid_eligible',
        'eligible_restaurant_ids',
        'used_count',
        'valid_from',
        'valid_until',
        'is_active',
        'is_archived',
    ];

    protected $casts = [
        'discount_value' => 'float',
        'max_discount_amount' => 'float',
        'min_subtotal' => 'float',
        'applicable_plans' => 'array',
        'eligible_restaurant_ids' => 'array',
        'usage_limit' => 'integer',
        'max_redemptions_per_restaurant' => 'integer',
        'used_count' => 'integer',
        'first_year_eligible' => 'boolean',
        'renewal_eligible' => 'boolean',
        'trial_to_paid_eligible' => 'boolean',
        'valid_from' => 'datetime',
        'valid_until' => 'datetime',
        'is_active' => 'boolean',
        'is_archived' => 'boolean',
    ];

    public function redemptions()
    {
        return $this->hasMany(SubscriptionCouponRedemption::class, 'coupon_id');
    }
}

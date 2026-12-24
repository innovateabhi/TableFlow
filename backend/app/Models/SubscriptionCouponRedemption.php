<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubscriptionCouponRedemption extends Model
{
    protected $fillable = [
        'coupon_id',
        'restaurant_id',
        'subscription_payment_id',
        'discount_amount',
        'status',
    ];

    protected $casts = [
        'discount_amount' => 'float',
    ];

    public function coupon()
    {
        return $this->belongsTo(SubscriptionCoupon::class, 'coupon_id');
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function payment()
    {
        return $this->belongsTo(SubscriptionPayment::class, 'subscription_payment_id');
    }
}

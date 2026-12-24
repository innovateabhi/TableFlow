<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SubscriptionPayment extends Model
{
    use HasFactory;

    protected $fillable = [
        'subscription_id',
        'restaurant_id',
        'order_reference',
        'plan_id',
        'is_first_year',
        'coupon_code',
        'discount_amount',
        'amount',
        'setup_amount',
        'recurring_amount',
        'gst_amount',
        'total_amount',
        'payment_method',
        'merchant_upi_id',
        'merchant_name',
        'upi_uri',
        'expires_at',
        'transaction_reference',
        'paid_at_claimed',
        'screenshot_path',
        'status',
        'notes',
        'billing_address',
        'gstin',
        'verified_by',
        'verified_at',
        'verified_amount',
        'verified_reference',
        'reconciliation_status',
        'verification_notes',
    ];

    protected $casts = [
        'is_first_year' => 'boolean',
        'discount_amount' => 'float',
        'amount' => 'float',
        'setup_amount' => 'float',
        'recurring_amount' => 'float',
        'gst_amount' => 'float',
        'total_amount' => 'float',
        'verified_amount' => 'float',
        'expires_at' => 'datetime',
        'paid_at_claimed' => 'datetime',
        'verified_at' => 'datetime',
    ];

    public function subscription()
    {
        return $this->belongsTo(Subscription::class);
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function plan()
    {
        return $this->belongsTo(Plan::class);
    }

    public function verifier()
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}

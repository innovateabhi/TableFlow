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
        'plan_id',
        'is_first_year',
        'amount',
        'setup_amount',
        'recurring_amount',
        'gst_amount',
        'total_amount',
        'payment_method',
        'transaction_reference',
        'status',
        'notes',
        'verified_by',
        'verified_at',
    ];

    protected $casts = [
        'is_first_year' => 'boolean',
        'amount' => 'float',
        'setup_amount' => 'float',
        'recurring_amount' => 'float',
        'gst_amount' => 'float',
        'total_amount' => 'float',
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

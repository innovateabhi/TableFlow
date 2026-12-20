<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SubscriptionInvoice extends Model
{
    use HasFactory;

    protected $fillable = [
        'invoice_number',
        'subscription_id',
        'restaurant_id',
        'billing_name',
        'billing_address',
        'gst_number',
        'subtotal',
        'gst_rate',
        'gst_amount',
        'total_amount',
        'status',
        'invoice_date',
    ];

    protected $casts = [
        'subtotal' => 'float',
        'gst_rate' => 'float',
        'gst_amount' => 'float',
        'total_amount' => 'float',
        'invoice_date' => 'date',
    ];

    public function subscription()
    {
        return $this->belongsTo(Subscription::class);
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }
}

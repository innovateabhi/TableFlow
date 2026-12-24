<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LeadEnquiry extends Model
{
    protected $fillable = [
        'type',
        'source',
        'name',
        'email',
        'phone',
        'restaurant_name',
        'restaurant_type',
        'city',
        'table_count',
        'preferred_contact_time',
        'message',
        'status',
        'assigned_to',
        'follow_up_at',
        'quoted_plan_code',
        'assigned_coupon_code',
        'quotation_amount',
        'admin_notes',
    ];

    protected $casts = [
        'table_count' => 'integer',
        'quotation_amount' => 'float',
        'follow_up_at' => 'datetime',
    ];

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }
}

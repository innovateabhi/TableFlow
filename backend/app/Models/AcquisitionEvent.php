<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AcquisitionEvent extends Model
{
    protected $fillable = [
        'event_type',
        'restaurant_id',
        'user_id',
        'plan_code',
        'metadata',
    ];

    protected $casts = [
        'metadata' => 'array',
    ];
}

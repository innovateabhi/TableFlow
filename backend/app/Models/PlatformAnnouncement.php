<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlatformAnnouncement extends Model
{
    protected $fillable = [
        'title',
        'body',
        'type',
        'priority',
        'target_audience',
        'target_plan_code',
        'target_restaurant_ids',
        'status',
        'publish_at',
        'expires_at',
        'created_by',
    ];

    protected $casts = [
        'target_restaurant_ids' => 'array',
        'publish_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function reads()
    {
        return $this->hasMany(AnnouncementRead::class, 'announcement_id');
    }
}

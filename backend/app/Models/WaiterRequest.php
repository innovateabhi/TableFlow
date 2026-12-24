<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WaiterRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'outlet_id',
        'table_id',
        'table_session_id',
        'request_type',
        'priority',
        'status',
        'notes',
        'idempotency_key',
        'assigned_to',
        'acknowledged_by',
        'acknowledged_at',
        'resolved_by',
        'completed_at',
    ];

    protected $casts = [
        'acknowledged_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function table()
    {
        return $this->belongsTo(RestaurantTable::class, 'table_id');
    }

    public function session()
    {
        return $this->belongsTo(TableSession::class, 'table_session_id');
    }

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function acknowledger()
    {
        return $this->belongsTo(User::class, 'acknowledged_by');
    }

    public function resolver()
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}

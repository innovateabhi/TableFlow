<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CashierShift extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'user_id',
        'status',
        'opening_cash',
        'cash_received',
        'digital_received',
        'cash_refunds',
        'expected_closing_cash',
        'actual_closing_cash',
        'discrepancy',
        'notes',
        'opened_at',
        'closed_at',
    ];

    protected $casts = [
        'opening_cash' => 'float',
        'cash_received' => 'float',
        'digital_received' => 'float',
        'cash_refunds' => 'float',
        'expected_closing_cash' => 'float',
        'actual_closing_cash' => 'float',
        'discrepancy' => 'float',
        'opened_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function cashier()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}

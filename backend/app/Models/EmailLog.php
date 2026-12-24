<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmailLog extends Model
{
    protected $fillable = [
        'recipient_email',
        'user_id',
        'restaurant_id',
        'mailable_type',
        'subject',
        'idempotency_key',
        'status',
        'error_message',
        'attempts',
        'sent_at',
    ];

    protected $casts = [
        'sent_at' => 'datetime',
    ];
}

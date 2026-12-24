<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LegalPolicy extends Model
{
    protected $fillable = [
        'slug',
        'title',
        'version',
        'status',
        'effective_date',
        'published_at',
        'content_hash',
        'summary',
        'sections',
        'created_by',
        'published_by',
    ];

    protected $casts = [
        'sections' => 'array',
        'effective_date' => 'date',
        'published_at' => 'datetime',
    ];
}
